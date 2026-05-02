import AppIntents
import Foundation

@available(iOS 26.0, *)
struct FajrStopIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "Stop Fajr Alarm"
    static var openAppWhenRun: Bool = true

    func perform() async throws -> some IntentResult {
        UserDefaults.standard.set(true, forKey: "fajr_alarm_stopped")
        return .result()
    }
}
