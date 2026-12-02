import Foundation
#if os(iOS)
import ActivityKit
#endif

struct NavigationActivityState: Codable, Hashable {
    enum Phase: String, Codable {
        case searching, active, paused, offRoute, recalculating, arrived
    }

    enum Maneuver: String, Codable {
        case left, right, straight, uTurn, roundabout, arrive, other

        init(providerType: String?) {
            let type = providerType?.lowercased() ?? ""
            if type.contains("uturn") || type.contains("u_turn") { self = .uTurn }
            else if type.contains("roundabout") || type.contains("rotary") { self = .roundabout }
            else if type.contains("arriv") || type.contains("destination") { self = .arrive }
            else if type.contains("left") { self = .left }
            else if type.contains("right") { self = .right }
            else if type.contains("straight") || type.contains("continue") { self = .straight }
            else { self = .other }
        }
    }

    let phase: Phase
    let offline: Bool
    let maneuver: Maneuver?
    let turnMeters: Int?
    let remainingMeters: Int?
    let eta: Date?

    init(phase: Phase, offline: Bool, maneuver: Maneuver? = nil, turnMeters: Double? = nil,
         remainingMeters: Double? = nil, eta: Date? = nil) {
        self.phase = phase
        self.offline = offline
        self.maneuver = phase == .active ? maneuver : nil
        self.turnMeters = phase == .active ? Self.rounded(turnMeters, by: 5) : nil
        self.remainingMeters = phase == .active ? Self.rounded(remainingMeters, by: 10) : nil
        self.eta = phase == .active ? eta.map { Date(timeIntervalSince1970: ($0.timeIntervalSince1970 / 60).rounded(.up) * 60) } : nil
    }

    private static func rounded(_ value: Double?, by magnitude: Double) -> Int? {
        guard let value, value.isFinite, value >= 0, value < 10_000_000 else { return nil }
        return value <= 5 ? 0 : Int((value / magnitude).rounded(.up) * magnitude)
    }

    static func shouldPublish(previous: Self, next: Self, elapsed: TimeInterval) -> Bool {
        if previous.phase != next.phase || previous.offline != next.offline { return true }
        if previous.maneuver != next.maneuver || (next.turnMeters == 0 && previous.turnMeters != 0) { return elapsed >= 3 }
        return elapsed >= (previous == next ? 40 : 12)
    }
}

enum NavigationActivityLink {
    static let scheme = "ecoruta-navigation"
    static let host = "active"

    static func url(for id: String) -> URL? {
        guard let uuid = UUID(uuidString: id) else { return nil }
        return URL(string: "\(scheme)://\(host)/\(uuid.uuidString)")
    }

    static func session(from url: URL) -> UUID? {
        guard url.scheme == scheme, url.host == host, url.query == nil, url.fragment == nil,
              url.user == nil, url.password == nil, url.port == nil else { return nil }
        return UUID(uuidString: String(url.path.dropFirst()))
    }
}

#if os(iOS)
@available(iOS 16.2, *)
struct NavigationActivityAttributes: ActivityAttributes {
    typealias ContentState = NavigationActivityState
    let session: String
    let bicycle: Bool
}
#endif
