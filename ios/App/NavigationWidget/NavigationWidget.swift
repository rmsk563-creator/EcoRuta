import ActivityKit
import SwiftUI
import WidgetKit

@main
struct NavigationWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: NavigationActivityAttributes.self) { context in
            let presentation = Presentation(context)
            VStack(alignment: .leading, spacing: 10) {
                HStack(spacing: 8) {
                    Image("logo-ecoruta", bundle: .main)
                        .resizable().scaledToFit().frame(width: 22, height: 22)
                        .accessibilityHidden(true)
                    Text("EcoRuta").font(.subheadline.weight(.semibold))
                    Spacer()
                    Label(presentation.mode, systemImage: presentation.modeIcon).font(.caption)
                }
                HStack(alignment: .center, spacing: 12) {
                    presentation.symbol.font(.title2.weight(.semibold)).frame(width: 42, height: 42)
                        .foregroundStyle(.white).background(Color(red: 0.03, green: 0.40, blue: 0.31), in: RoundedRectangle(cornerRadius: 12))
                    VStack(alignment: .leading, spacing: 2) {
                        Text(presentation.title).font(.headline).fixedSize(horizontal: false, vertical: true)
                        if let secondary = presentation.secondary { Text(secondary).font(.caption).foregroundStyle(.secondary) }
                    }
                    Spacer(minLength: 4)
                    if let distance = presentation.turn {
                        Text(distance).font(.title3.weight(.semibold)).monospacedDigit()
                            .accessibilityLabel("Próxima maniobra: \(distance)")
                    }
                }
                if presentation.remaining != nil || presentation.eta != nil { tripMetrics(presentation) }
            }
            .padding(14)
            .activitySystemActionForegroundColor(.primary)
            .widgetURL(presentation.url)
            .accessibilityElement(children: .contain)
        } dynamicIsland: { context in
            let presentation = Presentation(context)
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Label(presentation.mode, systemImage: presentation.modeIcon).font(.caption)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    if let distance = presentation.turn {
                        Text(distance).font(.body.weight(.bold)).monospacedDigit()
                            .accessibilityLabel("Próxima maniobra: \(distance)")
                    } else { presentation.symbol }
                }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(alignment: .leading, spacing: 5) {
                        Label { Text(presentation.title) } icon: { presentation.symbol }
                            .font(.headline).lineLimit(2)
                        if let secondary = presentation.secondary { Text(secondary).font(.caption) }
                        if presentation.remaining != nil || presentation.eta != nil { tripMetrics(presentation) }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
            } compactLeading: {
                presentation.symbol.foregroundStyle(Color(red: 0.44, green: 0.85, blue: 0.70))
                    .accessibilityLabel(presentation.title)
            } compactTrailing: {
                Text(presentation.turn ?? presentation.shortStatus)
                    .font(.caption2.weight(.semibold)).monospacedDigit().lineLimit(1)
                    .accessibilityLabel(presentation.turn.map { "Próxima maniobra: \($0)" } ?? presentation.title)
            } minimal: {
                presentation.symbol.foregroundStyle(Color(red: 0.44, green: 0.85, blue: 0.70))
                    .accessibilityLabel(presentation.title)
            }
            .widgetURL(presentation.url)
            .keylineTint(Color(red: 0.44, green: 0.85, blue: 0.70))
        }
    }

    private func tripMetrics(_ presentation: Presentation) -> some View {
        HStack(spacing: 12) {
            if let remaining = presentation.remaining { Label("\(remaining) restantes", systemImage: "point.topleft.down.to.point.bottomright.curvepath") }
            if let eta = presentation.eta {
                Label { Text("Llegada estimada \(eta, style: .time)") } icon: { Image(systemName: "clock") }
            }
        }
        .font(.caption).foregroundStyle(.secondary)
    }
}

private struct Presentation {
    let state: NavigationActivityState
    let stale: Bool
    let url: URL?
    let bicycle: Bool

    init(_ context: ActivityViewContext<NavigationActivityAttributes>) {
        state = context.state
        stale = context.isStale
        url = NavigationActivityLink.url(for: context.attributes.session)
        bicycle = context.attributes.bicycle
    }

    var mode: String { bicycle ? "Bicicleta" : "A pie" }
    var modeIcon: String { bicycle ? "bicycle" : "figure.walk" }

    var title: String {
        if stale { return "Actualización pendiente" }
        switch state.phase {
        case .searching: return "Esperando señal GPS"
        case .paused: return "Recorrido en pausa"
        case .offRoute: return "Fuera de la ruta"
        case .recalculating: return "Recalculando ruta"
        case .arrived: return "Cerca del destino"
        case .active:
            switch state.maneuver {
            case .left: return "Gira a la izquierda"
            case .right: return "Gira a la derecha"
            case .straight: return "Sigue recto"
            case .uTurn: return "Giro en U"
            case .roundabout: return "Próxima rotonda"
            case .arrive: return "Acércate al destino"
            case .other, nil: return "Recorrido en curso"
            }
        }
    }

    var icon: String {
        if stale { return "clock.arrow.circlepath" }
        switch state.phase {
        case .searching: return "location.slash"
        case .paused: return "pause.fill"
        case .offRoute: return state.offline ? "wifi.slash" : "exclamationmark.triangle"
        case .recalculating: return "arrow.clockwise"
        case .arrived: return "flag.checkered"
        case .active:
            switch state.maneuver {
            case .left: return "arrow.turn.up.left"
            case .right: return "arrow.turn.up.right"
            case .straight: return "arrow.up"
            case .uTurn: return "arrow.uturn.left"
            case .roundabout: return "arrow.clockwise"
            case .arrive: return "flag"
            case .other, nil: return modeIcon
            }
        }
    }

    var symbol: Image { Image(systemName: icon) }
    var turn: String? { stale ? nil : state.turnMeters.map { $0 == 0 ? "Ahora" : distance($0) } }
    var remaining: String? { stale ? nil : state.remainingMeters.map(distance) }
    var eta: Date? { stale ? nil : state.eta }

    var secondary: String? {
        if stale { return "Abre EcoRuta para ver el estado actual." }
        if state.offline { return state.phase == .offRoute ? "Sin conexión · Recálculo pendiente" : "Sin conexión" }
        if state.phase == .offRoute { return "Abre EcoRuta para recalcular." }
        return nil
    }

    var shortStatus: String {
        if stale { return "Abre" }
        switch state.phase {
        case .paused: return "Pausa"
        case .recalculating, .offRoute: return "Ruta"
        case .arrived: return "Llegada"
        case .searching: return "GPS"
        case .active: return bicycle ? "Bici" : "A pie"
        }
    }

    private func distance(_ meters: Int) -> String {
        if meters < 1000 { return "\(meters) m" }
        return "\((Double(meters) / 1000).formatted(.number.precision(.fractionLength(0...1)))) km"
    }
}
