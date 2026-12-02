import Foundation

@main
enum NavigationActivityStateTests {
    static func main() throws {
        typealias State = NavigationActivityState
        let id = "94D35837-4186-487E-A65B-B39C1D96CED2"
        let when = Date(timeIntervalSince1970: 1234567)
        let active = State(phase: .active, offline: false, maneuver: .right, turnMeters: 12, remainingMeters: 682, eta: when)
        precondition(active.turnMeters == 15 && active.remainingMeters == 690)
        precondition(active.eta!.timeIntervalSince1970.truncatingRemainder(dividingBy: 60) == 0)
        let wire = try JSONEncoder().encode(active)
        let recovered = try JSONDecoder().decode(State.self, from: wire)
        precondition(recovered == active)
        precondition(State.Maneuver(providerType: "turn_left") == .left)
        precondition(State.Maneuver(providerType: "roundabout_exit_right") == .roundabout)
        precondition(State.Maneuver(providerType: nil) == .other)
        print("PASS: valid metrics, private payload shape and maneuver mapping")

        for phase: State.Phase in [.paused, .offRoute, .recalculating, .arrived, .searching] {
            let next = State(phase: phase, offline: true, maneuver: .left, turnMeters: 5, remainingMeters: 80, eta: when)
            precondition(next.maneuver == nil && next.turnMeters == nil && next.remainingMeters == nil && next.eta == nil)
            precondition(State.shouldPublish(previous: active, next: next, elapsed: 0))
        }
        print("PASS: hidden estimates for pause, departure, recalculation, arrival and missing GPS")

        let offline = State(phase: .active, offline: true)
        precondition(State.shouldPublish(previous: active, next: offline, elapsed: 0))
        precondition(!State.shouldPublish(previous: active, next: active, elapsed: 39))
        precondition(State.shouldPublish(previous: active, next: active, elapsed: 40))
        let turnNow = State(phase: .active, offline: false, maneuver: .right, turnMeters: 3)
        precondition(!State.shouldPublish(previous: active, next: turnNow, elapsed: 2))
        precondition(State.shouldPublish(previous: active, next: turnNow, elapsed: 3))
        print("PASS: local update throttling, urgency and connectivity transitions")

        precondition(NavigationActivityLink.session(from: NavigationActivityLink.url(for: id)!)?.uuidString == id)
        precondition(NavigationActivityLink.url(for: "invalid") == nil)
        precondition(NavigationActivityLink.session(from: URL(string: "ecoruta-navigation://active/\(id)?redirect=other")!) == nil)
        precondition(NavigationActivityLink.session(from: URL(string: "ecoruta-navigation://other/\(id)")!) == nil)
        print("PASS: session link round-trip and rejection of unexpected input")
    }
}
