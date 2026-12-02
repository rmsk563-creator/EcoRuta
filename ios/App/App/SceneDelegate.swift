import UIKit
import Capacitor
import AVFoundation
import Speech

final class EcoBridgeController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(EcoNavigationPlugin())
        bridge?.registerPluginInstance(EcoNativeNavigationPlugin())
    }
}

@objc(EcoNavigationPlugin)
final class EcoNavigationPlugin: CAPPlugin, CAPBridgedPlugin, AVSpeechSynthesizerDelegate {
    let identifier = "EcoNavigationPlugin"
    let jsName = "EcoNavigation"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "speak", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "keepAwake", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "feedback", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "voiceOptions", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "dictate", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "finishDictation", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cancelDictation", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readReply", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "controlReply", returnType: CAPPluginReturnPromise)
    ].compactMap { $0 }
    private let synthesizer = AVSpeechSynthesizer()
    private let reader = AVSpeechSynthesizer()
    private var interrupted = false
    private var engine: AVAudioEngine?
    private var inputTapped = false
    private var recognizer: SFSpeechRecognizer?
    private var currentUtterance: AVSpeechUtterance?
    private var recognition: SFSpeechRecognitionTask?
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var dictationId: String?
    private var transcript = ""
    private var audioConfiguration: (AVAudioSession.Category, AVAudioSession.Mode, AVAudioSession.CategoryOptions)?
    private var replyId: String?


    override func load() {
        reader.delegate = self
        NotificationCenter.default.addObserver(self, selector: #selector(audioRouteChanged),
            name: AVAudioSession.routeChangeNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(audioInterrupted),
            name: AVAudioSession.interruptionNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(background),
            name: UIApplication.didEnterBackgroundNotification, object: nil)
    }

    @objc private func audioInterrupted(_ note: Notification) {
        guard let raw = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,
              let type = AVAudioSession.InterruptionType(rawValue: raw) else { return }
        DispatchQueue.main.async {
            self.interrupted = type == .began
            if self.interrupted {
                self.synthesizer.stopSpeaking(at: .immediate)
                self.cancelAudio()
            }
        }
    }

    @objc private func background() {
        DispatchQueue.main.async {
            self.synthesizer.stopSpeaking(at: .immediate)
            self.cancelAudio()
            UIApplication.shared.isIdleTimerDisabled = false
        }
    }

    @objc func speak(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard !self.interrupted, UIApplication.shared.applicationState == .active,
                  let text = call.getString("text"),
                  let voice = AVSpeechSynthesisVoice(language: "es-PE") ?? AVSpeechSynthesisVoice(language: "es-ES")
            else { call.reject("Voz en español no disponible"); return }
            self.endDictation("cancelled")
            self.stopReply()
            let utterance = AVSpeechUtterance(string: text)
            utterance.voice = voice
            self.synthesizer.speak(utterance)
            call.resolve()
        }
    }

    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async { self.synthesizer.stopSpeaking(at: .immediate); call.resolve() }
    }

    private let locales = ["es-PE", "es-MX", "es-ES", "es-US"]

    @objc func voiceOptions(_ call: CAPPluginCall) {
        let usable = locales.filter {
            SFSpeechRecognizer(locale: Locale(identifier: $0))?.supportsOnDeviceRecognition == true
        }
        let voices = AVSpeechSynthesisVoice.speechVoices().filter { $0.language.hasPrefix("es-") }
        call.resolve(["locales": usable, "voices": voices.map {
            ["id": $0.identifier, "name": $0.name, "language": $0.language]
        }])
    }

    @objc func dictate(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let id = call.getString("id"), let locale = call.getString("locale"),
                  self.locales.contains(locale), self.dictationId == nil, !self.interrupted,
                  !self.synthesizer.isSpeaking, UIApplication.shared.applicationState == .active,
                  let recognizer = SFSpeechRecognizer(locale: Locale(identifier: locale)),
                  recognizer.supportsOnDeviceRecognition, recognizer.isAvailable else {
                call.reject("El dictado local no está disponible."); return
            }
            self.stopReply()
            self.dictationId = id
            SFSpeechRecognizer.requestAuthorization { authorization in
                DispatchQueue.main.async {
                    guard self.dictationId == id else { call.resolve(); return }
                    guard authorization == .authorized else {
                        self.endDictation("denied"); call.resolve(); return
                    }
                    self.requestMicrophone { allowed in
                        DispatchQueue.main.async {
                            guard self.dictationId == id else { call.resolve(); return }
                            guard allowed else { self.endDictation("denied"); call.resolve(); return }
                            guard UIApplication.shared.applicationState == .active else {
                                self.endDictation("cancelled"); call.resolve(); return
                            }
                            do { try self.startRecognition(recognizer, id: id) }
                            catch { self.endDictation("failed") }
                            call.resolve()
                        }
                    }
                }
            }
        }
    }

    private func requestMicrophone(_ callback: @escaping (Bool) -> Void) {
        if #available(iOS 17.0, *) {
            AVAudioApplication.requestRecordPermission(completionHandler: callback)
        } else {
            AVAudioSession.sharedInstance().requestRecordPermission(callback)
        }
    }

    private func startRecognition(_ recognizer: SFSpeechRecognizer, id: String) throws {
        let session = AVAudioSession.sharedInstance()
        audioConfiguration = (session.category, session.mode, session.categoryOptions)
        try session.setCategory(.playAndRecord, mode: .measurement, options: [.defaultToSpeaker])
        try session.setActive(true)
        let engine = AVAudioEngine()
        let request = SFSpeechAudioBufferRecognitionRequest()
        request.requiresOnDeviceRecognition = true
        request.shouldReportPartialResults = true
        self.recognizer = recognizer
        self.engine = engine
        self.request = request
        let input = engine.inputNode
        let format = input.outputFormat(forBus: 0)
        guard format.channelCount > 0, format.sampleRate > 0 else { throw NSError(domain: "EcoVoice", code: 1) }
        var lastLevel = Date.distantPast
        input.installTap(onBus: 0, bufferSize: 1024, format: format) { [weak self] buffer, _ in
            request.append(buffer)
            let now = Date()
            if now.timeIntervalSince(lastLevel) < 0.1 { return }
            lastLevel = now
            guard let samples = buffer.floatChannelData?[0], buffer.frameLength > 0 else { return }
            let count = Int(buffer.frameLength)
            let power = (0..<count).reduce(Float(0)) { $0 + samples[$1] * samples[$1] } / Float(count)
            let level = min(1, max(0, (20 * log10(max(sqrt(power), 0.00001)) + 60) / 60))
            DispatchQueue.main.async {
                guard let self, self.dictationId == id, self.engine?.isRunning == true else { return }
                self.notifyListeners("ecoDictation", data: ["id": id, "state": "level", "level": level])
            }
        }
        inputTapped = true
        recognition = recognizer.recognitionTask(with: request) { [weak self] result, error in
            DispatchQueue.main.async {
                guard let self, self.dictationId == id else { return }
                if let result {
                    self.transcript = result.bestTranscription.formattedString
                    if result.isFinal { self.endDictation("finished"); return }
                    self.notifyListeners("ecoDictation", data: ["id": id, "state": "partial", "text": self.transcript])
                }
                if error != nil { self.endDictation(self.transcript.isEmpty ? "failed" : "finished") }
            }
        }
        engine.prepare()
        try engine.start()
        notifyListeners("ecoDictation", data: ["id": id, "state": "listening"])
        DispatchQueue.main.asyncAfter(deadline: .now() + 45) { [weak self] in
            if self?.dictationId == id { self?.finishCapture(id) }
        }
    }

    private func finishCapture(_ id: String) {
        guard dictationId == id, engine?.isRunning == true else { return }
        engine?.stop()
        request?.endAudio()
        recognition?.finish()
        notifyListeners("ecoDictation", data: ["id": id, "state": "processing"])
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in
            if self?.dictationId == id { self?.endDictation("finished") }
        }
    }

    private func endDictation(_ state: String) {
        guard let id = dictationId else { return }
        dictationId = nil
        engine?.stop()
        if inputTapped { engine?.inputNode.removeTap(onBus: 0) }
        inputTapped = false
        engine = nil
        recognition?.cancel()
        recognition = nil
        recognizer = nil
        request = nil
        if let (category, mode, options) = audioConfiguration {
            let session = AVAudioSession.sharedInstance()
            try? session.setActive(false, options: .notifyOthersOnDeactivation)
            try? session.setCategory(category, mode: mode, options: options)
            audioConfiguration = nil
        }
        let text = state == "finished" ? transcript : ""
        transcript = ""
        notifyListeners("ecoDictation", data: ["id": id, "state": state, "text": text])
    }

    @objc func finishDictation(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let id = call.getString("id") { self.finishCapture(id) }
            call.resolve()
        }
    }

    @objc func cancelDictation(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let id = call.getString("id"), self.dictationId == id { self.endDictation("cancelled") }
            call.resolve()
        }
    }

    @objc private func audioRouteChanged(_ notification: Notification) {
        guard let reason = notification.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt,
              reason == AVAudioSession.RouteChangeReason.oldDeviceUnavailable.rawValue ||
              reason == AVAudioSession.RouteChangeReason.newDeviceAvailable.rawValue else { return }
        cancelAudio()
    }

    private func cancelAudio() {
        DispatchQueue.main.async {
            self.endDictation("cancelled")
            self.stopReply()
        }
    }

    @objc func readReply(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let voices = AVSpeechSynthesisVoice.speechVoices().filter { $0.language.hasPrefix("es-") }
            guard let id = call.getString("id"), let text = call.getString("text"), !text.isEmpty,
                  !self.interrupted, self.dictationId == nil, !self.synthesizer.isSpeaking,
                  UIApplication.shared.applicationState == .active,
                  let voice = voices.first(where: { $0.identifier == call.getString("voice") })
                    ?? voices.first(where: { $0.language == "es-PE" }) ?? voices.first else {
                call.reject("Lectura en español no disponible."); return
            }
            self.stopReply()
            self.replyId = id
            let utterance = AVSpeechUtterance(string: String(text.prefix(8000)))
            utterance.voice = voice
            let speed = Float(call.getDouble("speed") ?? 1)
            utterance.rate = AVSpeechUtteranceDefaultSpeechRate * max(0.75, min(1.25, speed))
            self.currentUtterance = utterance
            self.reader.speak(utterance)
            call.resolve()
        }
    }

    @objc func controlReply(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let id = self.replyId, call.getString("id") == id else { call.resolve(); return }
            switch call.getString("action") {
            case "pause":
                if self.reader.pauseSpeaking(at: .immediate) { self.emitReply(id, state: "paused") }
            case "resume":
                if self.reader.continueSpeaking() { self.emitReply(id, state: "playing") }
            default: self.stopReply()
            }
            call.resolve()
        }
    }

    private func emitReply(_ id: String, state: String) {
        notifyListeners("ecoReading", data: ["id": id, "state": state])
    }

    private func stopReply() {
        guard let id = replyId else { return }
        replyId = nil
        currentUtterance = nil
        reader.stopSpeaking(at: .immediate)
        emitReply(id, state: "stopped")
    }

    func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) {
        finishReply(utterance)
    }

    func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        finishReply(utterance)
    }

    private func finishReply(_ utterance: AVSpeechUtterance) {
        guard let id = replyId, currentUtterance === utterance else { return }
        replyId = nil
        currentUtterance = nil
        emitReply(id, state: "stopped")
    }


    @objc func keepAwake(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            UIApplication.shared.isIdleTimerDisabled = call.getBool("enabled") == true
                && UIApplication.shared.applicationState == .active
            call.resolve()
        }
    }

    @objc func feedback(_ call: CAPPluginCall) {
        DispatchQueue.main.async { UISelectionFeedbackGenerator().selectionChanged(); call.resolve() }
    }
}

enum NavigationActivityURLInbox {
    static let changed = Notification.Name("EcoRutaOpenNavigationActivity")
    static var pending: UUID?

    @discardableResult
    static func receive(_ url: URL) -> Bool {
        guard let id = NavigationActivityLink.session(from: url) else { return false }
        pending = id
        NotificationCenter.default.post(name: changed, object: nil)
        return true
    }
}

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = EcoBridgeController()
        window?.makeKeyAndVisible()
        for context in connectionOptions.urlContexts { NavigationActivityURLInbox.receive(context.url) }

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        let remaining = URLContexts.filter { !NavigationActivityURLInbox.receive($0.url) }
        if !remaining.isEmpty { SceneDelegateProxy.shared.scene(scene, openURLContexts: remaining) }
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}
