import Foundation
import ExpoModulesCore

#if canImport(AlarmKit)
import AlarmKit
import SwiftUI
#endif

public class AlarmKitModule: Module {
  public func definition() -> ModuleDefinition {
    Name("AlarmKitModule")

    AsyncFunction("isAvailable") { () -> Bool in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        return true
      }
      #endif
      return false
    }

    AsyncFunction("checkAuthorizationStatus") { () -> String in
      return "unknown_no_status_api"
    }

    AsyncFunction("getAndClearAlarmStopped") { () -> Bool in
      let value = UserDefaults.standard.bool(forKey: "fajr_alarm_stopped")
      UserDefaults.standard.set(false, forKey: "fajr_alarm_stopped")
      return value
    }

    AsyncFunction("cancelAlarm") { () -> Bool in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        do {
          let mainId = UUID(uuidString: "11111111-1111-1111-1111-111111111111")!
          let snoozeId = UUID(uuidString: "22222222-2222-2222-2222-222222222222")!

          try? await AlarmManager.shared.cancel(id: mainId)
          try? await AlarmManager.shared.cancel(id: snoozeId)

          return true
        } catch {
          return false
        }
      }
      #endif
      return false
    }

    AsyncFunction("requestAuthorization") { () -> String in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        do {
          let state = try await AlarmManager.shared.requestAuthorization()
          switch state {
          case .authorized:
            return "authorized"
          case .denied:
            return "denied"
          case .notDetermined:
            return "not_determined"
          @unknown default:
            return "unknown: \(state)"
          }
        } catch {
          return "error: \(error.localizedDescription)"
        }
      }
      return "unsupported_ios_version"
      #else
      return "alarmkit_not_importable"
      #endif
    }

    AsyncFunction("scheduleTestAlarm") { (secondsFromNow: Double) -> String in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        do {
          struct TestMetadata: AlarmMetadata {}
          let stopButton = AlarmButton(
            text: LocalizedStringResource(stringLiteral: "Stop"),
            textColor: .white,
            systemImageName: "stop.fill"
          )
          let alert = AlarmPresentation.Alert(
            title: LocalizedStringResource(stringLiteral: "Testalarm"),
            stopButton: stopButton
          )
          let presentation = AlarmPresentation(alert: alert)
          let attributes = AlarmAttributes<TestMetadata>(
            presentation: presentation,
            tintColor: Color(red: 0.78, green: 0.66, blue: 0.43)
          )
          let countdown = Alarm.CountdownDuration(
            preAlert: secondsFromNow,
            postAlert: 60
          )
          let configuration = AlarmManager.AlarmConfiguration(
            countdownDuration: countdown,
            attributes: attributes
          )
          let alarmId = UUID(uuidString: "33333333-3333-3333-3333-333333333333")!
          try? await AlarmManager.shared.cancel(id: alarmId)
          try await AlarmManager.shared.schedule(id: alarmId, configuration: configuration)
          return "scheduled"
        } catch {
          return "error: \(error.localizedDescription)"
        }
      }
      return "unsupported_ios_version"
      #else
      return "alarmkit_not_importable"
      #endif
    }

    AsyncFunction("scheduleAlarm") { (timestamp: Double, title: String) -> Bool in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        do {
          let alarmDate = Date(timeIntervalSince1970: timestamp)
          let duration = alarmDate.timeIntervalSinceNow
          guard duration > 0 else { return false }
          struct FajrMetadata: AlarmMetadata {}
          let stopButton = AlarmButton(
            text: LocalizedStringResource(stringLiteral: "Stop"),
            textColor: .white,
            systemImageName: "stop.fill"
          )
          let alert = AlarmPresentation.Alert(
            title: LocalizedStringResource(stringLiteral: title),
            stopButton: stopButton
          )
          let presentation = AlarmPresentation(alert: alert)
          let attributes = AlarmAttributes<FajrMetadata>(
            presentation: presentation,
            tintColor: Color(red: 0.78, green: 0.66, blue: 0.43)
          )
          let countdown = Alarm.CountdownDuration(
            preAlert: duration,
            postAlert: 5 * 60
          )
          let configuration = AlarmManager.AlarmConfiguration(
            countdownDuration: countdown,
            attributes: attributes,
            stopIntent: FajrStopIntent()
          )
          let alarmId = duration <= 15
            ? UUID(uuidString: "22222222-2222-2222-2222-222222222222")!
            : UUID(uuidString: "11111111-1111-1111-1111-111111111111")!

          try? await AlarmManager.shared.cancel(id: alarmId)
          try await AlarmManager.shared.schedule(id: alarmId, configuration: configuration)
          return true
        } catch {
          return false
        }
      }
      #endif
      return false
    }
  }
}
