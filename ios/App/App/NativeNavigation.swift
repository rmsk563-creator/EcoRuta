import AVFoundation
import Capacitor
import CoreLocation
import Network
import UIKit

@objc(EcoNativeNavigationPlugin)
final class EcoNativeNavigationPlugin: CAPPlugin, CAPBridgedPlugin, CLLocationManagerDelegate, AVSpeechSynthesizerDelegate {
    let identifier = "EcoNativeNavigationPlugin"
    let jsName = "EcoNativeNavigation"
    let pluginMethods = ["begin", "read", "acknowledge", "suspend", "setVoice", "activityPhase"].compactMap {
        CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise)
    }

    private struct Fix: Codable {
        let longitude: Double
        let latitude: Double
        let timestamp: Double
        let accuracy: Double
        let heading: Double
        let speed: Double

        var payload: [String: Double] {
            ["longitude": longitude, "latitude": latitude, "timestamp": timestamp,
             "accuracy": accuracy, "heading": heading, "speed": speed]
        }
    }

    private struct Journal: Codable {
        let id: String
        var fixes: [Fix] = []
        var lastTimestamp: Double = 0
        var truncated = false
    }

    private struct Segment {
        let start: CLLocationCoordinate2D
        let end: CLLocationCoordinate2D
        let from: Double
        let length: Double
    }

    private struct Step {
        let index: Int
        let text: String
        let meters: Double
        let maneuver: NavigationActivityState.Maneuver
    }

    private var activityController: Any?
    private var activityStatePhase: NavigationActivityState.Phase = .searching
    private var activitySample: (maneuver: NavigationActivityState.Maneuver?, turn: Double?, remaining: Double, eta: Date)?
    private var networkMonitor: NWPathMonitor?
    private var networkAvailable = true
    private var routeMeters = 0.0
    private var routeSeconds = 0.0
    private let manager = CLLocationManager()
    private let speech = AVSpeechSynthesizer()
    private var journal: Journal?
    private var journalError = false
    private var tracking = false
    private var wantsTracking = false
    private var locationError: String?
    private var activeId: String?
    private var collectSince: Double = 0
    private var segments: [Segment] = []
    private var steps: [Step] = []
    private var routeRevision: Int?
    private var bicycle = false
    private var voiceEnabled = false
    private var interrupted = false
    private var announced = Set<String>()
    private var progress: Double?
    private var latestMatch: Fix?
    private var destination: CLLocationCoordinate2D?
    private var arrivalEvidence: Double?
    private var nearArrival = false
    private var voiceAttempt: AVSpeechUtterance?
    private var audioActive = false
    private lazy var journalURL: URL = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        .appendingPathComponent("ecoruta-native-navigation.json")

    override func load() {
        DispatchQueue.main.async {
            if #available(iOS 16.2, *) {
                let controller = NavigationLiveActivity()
                controller.cleanUp()
                self.activityController = controller
            }
            self.openPendingActivity()
        }
        manager.delegate = self
        speech.delegate = self
        if FileManager.default.fileExists(atPath: journalURL.path) {
            do { journal = try JSONDecoder().decode(Journal.self, from: Data(contentsOf: journalURL)) }
            catch { journalError = true }
        }
        let events = NotificationCenter.default
        events.addObserver(self, selector: #selector(activityBackground), name: UIApplication.didEnterBackgroundNotification, object: nil)
        events.addObserver(self, selector: #selector(openPendingActivity), name: NavigationActivityURLInbox.changed, object: nil)
        events.addObserver(self, selector: #selector(becameActive), name: UIApplication.didBecomeActiveNotification, object: nil)
        events.addObserver(self, selector: #selector(powerChanged), name: .NSProcessInfoPowerStateDidChange, object: nil)
        if #available(iOS 27, *) {
            events.addObserver(self, selector: #selector(audioInactive), name: AVAudioSession.didBecomeInactiveNotification, object: nil)
            events.addObserver(self, selector: #selector(audioResumption), name: AVAudioSession.resumptionRecommendationNotification, object: nil)
        } else {
            events.addObserver(self, selector: #selector(interruption), name: AVAudioSession.interruptionNotification, object: nil)
        }
        events.addObserver(self, selector: #selector(routeChanged), name: AVAudioSession.routeChangeNotification, object: nil)
    }

    private func save(_ value: Journal) throws {
        try FileManager.default.createDirectory(at: journalURL.deletingLastPathComponent(), withIntermediateDirectories: true)
        try JSONEncoder().encode(value).write(to: journalURL, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
        var url = journalURL
        var attributes = URLResourceValues()
        attributes.isExcludedFromBackup = true
        try? url.setResourceValues(attributes)
        journal = value
    }

    @objc func begin(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard UIApplication.shared.applicationState == .active, let id = call.getString("id"),
                  let revision = call.getInt("revision"), let lines = call.getArray("lines") as? [[[Double]]]
            else { call.reject("No se pudo iniciar el GPS en segundo plano."); return }
            if self.journalError { call.reject("No se pudo leer el registro GPS local."); return }
            if let pending = self.journal, pending.id != id, !pending.fixes.isEmpty {
                call.reject("Hay posiciones GPS pendientes de recuperación."); return
            }
            let sameSession = self.activeId == id
            if !sameSession || self.routeRevision != revision {
                self.stopVoice()
                self.progress = call.getDouble("position")
                self.latestMatch = nil
                self.announced = sameSession && self.announced.contains("arrival") ? ["arrival"] : []
                self.arrivalEvidence = nil
                self.nearArrival = false
                self.routeRevision = revision
                self.bicycle = call.getBool("bicycle") == true
                self.destination = self.coordinate(call.getArray("destination") as? [Double] ?? [])
                var length = 0.0
                self.segments = lines.flatMap { line in
                    zip(line, line.dropFirst()).compactMap { first, second in
                        guard let a = self.coordinate(first), let b = self.coordinate(second) else { return nil }
                        let meters = self.distance(a, b)
                        guard meters > 0 else { return nil }
                        defer { length += meters }
                        return Segment(start: a, end: b, from: length, length: meters)
                    }
                }
                let routeMeters = call.getDouble("routeMeters") ?? 0
                self.routeMeters = routeMeters
                self.routeSeconds = call.getDouble("routeSeconds") ?? 0
                self.steps = (call.getArray("maneuvers", JSObject.self) ?? []).enumerated().compactMap { index, item in
                    guard let text = item["text"] as? String, let at = item["atMeters"] as? Double,
                          routeMeters > 0 else { return nil }
                    return Step(index: index, text: String(text.prefix(400)), meters: at * length / routeMeters,
                                maneuver: .init(providerType: item["type"] as? String))
                }
            }
            guard !self.segments.isEmpty else { call.reject("La ruta GPS no contiene un trazado válido."); return }
            do {
                if self.journal?.id != id { try self.save(Journal(id: id)) }
            } catch { call.reject("No se pudo guardar el registro GPS local."); return }
            if !self.wantsTracking { self.collectSince = call.getDouble("since") ?? 0 }
            self.activeId = id
            self.voiceEnabled = call.getBool("voice") == true
            self.wantsTracking = true
            self.locationError = nil
            self.activityStatePhase = .searching
            self.activitySample = nil
            self.startConnectionMonitor()
            self.publishActivity(start: true)
            self.configureLocation()
            if self.manager.authorizationStatus == .notDetermined { self.manager.requestWhenInUseAuthorization() }
            else { self.applyAuthorization() }
            call.resolve()
        }
    }

    @objc func read(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if self.journalError { call.reject("No se pudo leer el registro GPS local."); return }
            let matching = self.journal?.id == call.getString("id")
            let after = call.getDouble("after") ?? 0
            var result: JSObject = [
                "fixes": matching ? (self.journal?.fixes.filter { $0.timestamp > after }.prefix(240).map { $0.payload } ?? []) : [],
                "truncated": matching && self.journal?.truncated == true,
                "tracking": self.tracking && self.activeId == call.getString("id"),
                "arrived": self.nearArrival && self.activeId == call.getString("id") &&
                    Date().timeIntervalSince1970 * 1000 - (self.latestMatch?.timestamp ?? 0) <= 10_000,
            ]
            if self.activeId == call.getString("id"), let error = self.locationError { result["error"] = error }
            call.resolve(result)
        }
    }

    @objc func acknowledge(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard var value = self.journal, value.id == call.getString("id"),
                  let through = call.getDouble("through") else { call.resolve(); return }
            value.fixes.removeAll { $0.timestamp <= through }
            value.truncated = false
            do { try self.save(value); call.resolve() }
            catch { call.reject("No se pudo confirmar el registro GPS local."); }
        }
    }

    @objc func suspend(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if self.activeId == call.getString("id") {
                self.wantsTracking = false
                self.stopLocation()
                self.latestMatch = nil
                self.arrivalEvidence = nil
                self.nearArrival = false
                self.networkMonitor?.cancel()
                self.networkMonitor = nil
                if call.getBool("preserveActivity") != true { self.endActivity() }
            }
            call.resolve()
        }
    }

    @objc func activityPhase(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.activeId == call.getString("id") else { call.resolve(); return }
            switch call.getString("phase") {
            case "paused":
                self.publishPhase(.paused)
            case "finished":
                self.endActivity()
            case "recalculating":
                self.publishPhase(.recalculating)
            case "settled":
                if self.activityStatePhase == .recalculating { self.publishPhase(.searching) }
            default: break
            }
            call.resolve()
        }
    }

    @objc private func openPendingActivity() {
        guard let uuid = NavigationActivityURLInbox.pending,
              let id = activeId ?? journal?.id,
              UUID(uuidString: id) == uuid else { return }
        NavigationActivityURLInbox.pending = nil
        notifyListeners("openNavigation", data: [:], retainUntilConsumed: true)
    }

    @objc private func activityBackground() {
        if activityStatePhase == .recalculating { publishPhase(.offRoute) }
    }

    private func startConnectionMonitor() {
        guard networkMonitor == nil, #available(iOS 16.2, *) else { return }
        let monitor = NWPathMonitor()
        monitor.pathUpdateHandler = { [weak self, weak monitor] path in
            let online = path.status == .satisfied
            DispatchQueue.main.async {
                guard let self, let monitor, self.networkMonitor === monitor,
                      online != self.networkAvailable else { return }
                self.networkAvailable = online
                if !online && self.activityStatePhase == .recalculating { self.publishPhase(.offRoute) }
                else { self.publishActivity() }
            }
        }
        networkMonitor = monitor
        monitor.start(queue: DispatchQueue(label: "EcoRuta.NavigationConnectivity"))
    }

    private func publishPhase(_ phase: NavigationActivityState.Phase) {
        activityStatePhase = phase
        activitySample = nil
        publishActivity()
    }

    private func publishActivity(start: Bool = false) {
        guard #available(iOS 16.2, *), let id = activeId else { return }
        let phase = activityStatePhase
        let sample = activitySample
        let state = NavigationActivityState(phase: phase, offline: !networkAvailable,
            maneuver: sample?.maneuver, turnMeters: sample?.turn, remainingMeters: sample?.remaining, eta: sample?.eta)
        DispatchQueue.main.async {
            guard self.activeId == id, let controller = self.activityController as? NavigationLiveActivity else { return }
            if start { controller.start(id: id, bicycle: self.bicycle, state: state) }
            else { controller.publish(state) }
        }
    }

    private func endActivity() {
        activitySample = nil
        DispatchQueue.main.async {
            if #available(iOS 16.2, *) { (self.activityController as? NavigationLiveActivity)?.end() }
        }
    }

    @objc func setVoice(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if self.activeId == call.getString("id") {
                self.voiceEnabled = call.getBool("enabled") == true
                if !self.voiceEnabled { self.stopVoice() }
            }
            call.resolve()
        }
    }

    @objc private func becameActive() { applyAuthorization() }

    @objc private func powerChanged() { if tracking { configureLocation() } }

    private func configureLocation() {
        let lowPower = ProcessInfo.processInfo.isLowPowerModeEnabled
        manager.activityType = bicycle ? .fitness : .otherNavigation
        manager.desiredAccuracy = lowPower ? kCLLocationAccuracyNearestTenMeters : kCLLocationAccuracyBest
        manager.distanceFilter = bicycle ? (lowPower ? 12 : 7) : (lowPower ? 8 : 4)
        manager.pausesLocationUpdatesAutomatically = false
    }

    private func applyAuthorization() {
        guard wantsTracking else { return }
        switch manager.authorizationStatus {
        case .authorizedAlways, .authorizedWhenInUse:
            if !tracking && UIApplication.shared.applicationState == .active {
                manager.allowsBackgroundLocationUpdates = true
                manager.showsBackgroundLocationIndicator = true
                manager.startUpdatingLocation()
                tracking = true
            }
            locationError = manager.accuracyAuthorization == .reducedAccuracy ? "approximate" : nil
        case .restricted, .denied:
            locationError = "denied"
            stopLocation()
            publishPhase(.searching)
        default: break
        }
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) { applyAuthorization() }

    private func stopLocation() {
        manager.stopUpdatingLocation()
        manager.allowsBackgroundLocationUpdates = false
        tracking = false
        stopVoice()
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        if (error as? CLError)?.code == .denied { locationError = "denied"; stopLocation() }
        else { locationError = "unavailable" }
        publishPhase(.searching)
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard tracking, var value = journal, value.id == activeId else { return }
        var accepted: [Fix] = []
        let now = Date().timeIntervalSince1970 * 1000
        for location in locations.sorted(by: { $0.timestamp < $1.timestamp }) {
            let stamp = (location.timestamp.timeIntervalSince1970 * 1000).rounded(.down)
            guard stamp >= max(collectSince, now - 10_000), stamp <= now, stamp >= value.lastTimestamp + 1700,
                  location.horizontalAccuracy > 0, CLLocationCoordinate2DIsValid(location.coordinate) else { continue }
            let fix = Fix(longitude: location.coordinate.longitude, latitude: location.coordinate.latitude,
                          timestamp: stamp, accuracy: location.horizontalAccuracy, heading: location.course, speed: location.speed)
            value.lastTimestamp = stamp
            value.fixes.append(fix)
            accepted.append(fix)
        }
        guard !accepted.isEmpty else { return }
        if value.fixes.count > 1800 {
            value.fixes.removeFirst(value.fixes.count - 1800)
            value.truncated = true
        }
        do { try save(value) }
        catch { locationError = "storage"; wantsTracking = false; stopLocation(); endActivity(); return }
        locationError = manager.accuracyAuthorization == .reducedAccuracy ? "approximate" : nil
        for fix in accepted { guide(fix) }
        if UIApplication.shared.applicationState == .active {
            notifyListeners("checkpoint", data: ["id": value.id], retainUntilConsumed: false)
        }
    }

    private func coordinate(_ values: [Double]) -> CLLocationCoordinate2D? {
        guard values.count >= 2 else { return nil }
        let point = CLLocationCoordinate2D(latitude: values[1], longitude: values[0])
        return CLLocationCoordinate2DIsValid(point) ? point : nil
    }

    private func distance(_ a: CLLocationCoordinate2D, _ b: CLLocationCoordinate2D) -> Double {
        let x = (b.longitude - a.longitude) * cos((a.latitude + b.latitude) * .pi / 360)
        return hypot(x, b.latitude - a.latitude) * 111_195
    }

    private func guide(_ fix: Fix) {
        guard fix.accuracy <= 20 else {
            arrivalEvidence = nil; nearArrival = false; stopVoice()
            if activityStatePhase != .recalculating { publishPhase(.searching) }
            return
        }
        let point = CLLocationCoordinate2D(latitude: fix.latitude, longitude: fix.longitude)
        let elapsed = latestMatch.map { (fix.timestamp - $0.timestamp) / 1000 }
        if let prior = latestMatch, let elapsed, elapsed <= 20,
           distance(point, CLLocationCoordinate2D(latitude: prior.latitude, longitude: prior.longitude))
            > (bicycle ? 15 : 4) * elapsed + max(prior.accuracy, fix.accuracy) { return }
        let advance = min(180, max(35, (elapsed ?? 1) * (bicycle ? 15 : 4) + 25))
        var best: (score: Double, along: Double)?
        for segment in segments {
            let xFactor = 111_195 * cos(segment.start.latitude * .pi / 180)
            let x = (segment.end.longitude - segment.start.longitude) * xFactor
            let y = (segment.end.latitude - segment.start.latitude) * 111_195
            let px = (point.longitude - segment.start.longitude) * xFactor
            let py = (point.latitude - segment.start.latitude) * 111_195
            let fraction = min(1, max(0, (px * x + py * y) / (x * x + y * y)))
            let along = segment.from + fraction * segment.length
            if let progress, along < progress - 50 || along > progress + advance { continue }
            let deviation = hypot(px - fraction * x, py - fraction * y)
            guard deviation <= 25 else { continue }
            let score = deviation + abs(along - (progress ?? along)) * 0.02
            if best == nil || score < best!.score { best = (score, along) }
        }
        guard let match = best else {
            arrivalEvidence = nil; nearArrival = false; stopVoice()
            if activityStatePhase != .recalculating { publishPhase(.offRoute) }
            return
        }
        latestMatch = fix
        progress = match.along
        if let last = segments.last, let destination,
           last.from + last.length - match.along <= 30, distance(point, destination) <= 25 {
            if let first = arrivalEvidence, fix.timestamp - first >= 1000 {
                nearArrival = true
                publishPhase(.arrived)
                speak("Estás cerca de tu destino. Confirma la llegada cuando estés listo.", key: "arrival")
            } else if arrivalEvidence == nil { arrivalEvidence = fix.timestamp }
            return
        }
        arrivalEvidence = nil
        nearArrival = false
        let step = steps.first(where: { $0.meters >= match.along - 4 })
        if activityStatePhase != .recalculating, let last = segments.last, routeSeconds > 0 {
            let fraction = max(0, 1 - match.along / (last.from + last.length))
            activityStatePhase = .active
            activitySample = (step?.maneuver, step.map { max(0, $0.meters - match.along) },
                              routeMeters * fraction, Date().addingTimeInterval(routeSeconds * fraction))
            publishActivity()
        }
        guard let step else { return }
        let meters = step.meters - match.along
        guard meters <= (bicycle ? 100 : 45) else { return }
        let immediate = meters <= 5
        if speak(step.text, key: "\(step.index):\(immediate ? "now" : "ahead")"), immediate {
            announced.insert("\(step.index):ahead")
        }
    }

    @discardableResult
    private func speak(_ text: String, key: String) -> Bool {
        guard voiceEnabled, !interrupted, !announced.contains(key),
              let voice = AVSpeechSynthesisVoice(language: "es-PE") ?? AVSpeechSynthesisVoice(language: "es-ES") else { return false }
        stopVoice()
        let session = AVAudioSession.sharedInstance()
        do {
            try session.setCategory(.playback, mode: .voicePrompt, options: [.duckOthers, .interruptSpokenAudioAndMixWithOthers])
            try session.setActive(true)
            audioActive = true
        } catch { return false }
        let prompt = AVSpeechUtterance(string: text)
        prompt.voice = voice
        voiceAttempt = prompt
        announced.insert(key)
        speech.speak(prompt)
        return true
    }

    private func stopVoice() {
        voiceAttempt = nil
        speech.stopSpeaking(at: .immediate)
        if audioActive {
            audioActive = false
            try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
        }
    }

    func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        if voiceAttempt === utterance { stopVoice() }
    }

    func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) {
        if voiceAttempt === utterance { stopVoice() }
    }

    @objc private func interruption(_ note: Notification) {
        let type = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt
        DispatchQueue.main.async {
            if type == AVAudioSession.InterruptionType.began.rawValue {
                self.interrupted = true
                self.stopVoice()
            } else if type == AVAudioSession.InterruptionType.ended.rawValue { self.interrupted = false }
        }
    }

    @available(iOS 27, *)
    @objc private func audioInactive(_ note: Notification) {
        guard let context = note.userInfo?[AVAudioSession.deactivationContextKey] as? AVAudioSession.DeactivationContext,
              context.source == .system, context.interruptionContext != nil else { return }
        DispatchQueue.main.async {
            self.interrupted = true
            self.audioActive = false
            self.stopVoice()
        }
    }

    @available(iOS 27, *)
    @objc private func audioResumption() {
        // Never replay a stale prompt. Only a new, valid GPS fix can trigger speech.
        DispatchQueue.main.async { self.interrupted = false }
    }

    @objc private func routeChanged(_ note: Notification) {
        if note.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt == AVAudioSession.RouteChangeReason.oldDeviceUnavailable.rawValue {
            DispatchQueue.main.async { self.stopVoice() }
        }
    }
}
