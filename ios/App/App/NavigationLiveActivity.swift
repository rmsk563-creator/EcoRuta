import ActivityKit
import Foundation
import UIKit

@available(iOS 16.2, *)
@MainActor
final class NavigationLiveActivity {
    private typealias RouteActivity = Activity<NavigationActivityAttributes>
    private var active: RouteActivity?
    private var published: NavigationActivityState?
    private var sentAt = Date.distantPast
    private var session: String?
    private var closedByUser = false
    private var phaseTask: Task<Void, Never>?

    func cleanUp() {
        end()
    }

    func start(id: String, bicycle: Bool, state: NavigationActivityState) {
        guard ActivityAuthorizationInfo().areActivitiesEnabled, UUID(uuidString: id) != nil else { return }
        if session == id {
            if active?.activityState == .dismissed || active?.activityState == .ended { closedByUser = true }
            if active != nil { publish(state); return }
            if closedByUser { return }
        }
        guard UIApplication.shared.applicationState == .active else { return }
        end()
        session = id
        closedByUser = false
        do {
            active = try RouteActivity.request(attributes: .init(session: id, bicycle: bicycle),
                content: content(state), pushType: nil)
            published = state
            sentAt = Date()
        } catch {
            // The user or system may disable Live Activities. Navigation remains independent.
        }
    }

    func publish(_ state: NavigationActivityState) {
        guard let active, active.activityState == .active || active.activityState == .stale else { return }
        let now = Date()
        let force = active.activityState == .stale && now.timeIntervalSince(sentAt) >= 12
        if let published, !force,
           !NavigationActivityState.shouldPublish(previous: published, next: state, elapsed: now.timeIntervalSince(sentAt)) { return }
        published = state
        sentAt = now
        let next = content(state)
        let prior = phaseTask
        phaseTask = Task {
            await prior?.value
            await active.update(next)
        }
    }

    func end() {
        let activities = RouteActivity.activities
        let prior = phaseTask
        active = nil
        published = nil
        session = nil
        closedByUser = false
        phaseTask = Task {
            await prior?.value
            for activity in activities { await activity.end(nil, dismissalPolicy: .immediate) }
        }
    }

    private func content(_ state: NavigationActivityState) -> ActivityContent<NavigationActivityState> {
        .init(state: state,
              staleDate: state.phase == .paused ? nil : Date().addingTimeInterval(60),
              relevanceScore: state.phase == .paused ? 0 : 50)
    }
}
