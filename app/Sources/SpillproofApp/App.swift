import Foundation
import SpillproofKit

#if canImport(SwiftUI)
import SwiftUI

/// What the plain window lists: lines of typed data, no style.
@MainActor
final class AppModel: ObservableObject {
    @Published var lines: [String] = ["Loading"]
    private let client: SpillproofClient

    init(client: SpillproofClient) {
        self.client = client
    }

    func load() async {
        var out: [String] = []
        out.append("status: \(describe(await client.status()))")
        out.append("repositories: \(describe(await client.repositories()))")
        out.append("runs: \(describe(await client.runs()))")
        out.append("rules: \(describe(await client.rules()))")
        out.append("report: \(describe(await client.report()))")
        lines = out
    }

    private func describe<S>(_ screen: Screen<S>) -> String {
        switch screen {
        case .ready(let state): return String(describing: state).split(separator: "(").first.map(String.init) ?? "ready"
        case .failed(let failure): return "failed: \(failure)"
        }
    }
}

@main
struct SpillproofApp: App {
    @StateObject private var model = AppModel(client: SpillproofApp.makeClient())

    var body: some Scene {
        WindowGroup("Spillproof") {
            List(model.lines, id: \.self) { Text($0) }
                .frame(minWidth: 480, minHeight: 240)
                .task { await model.load() }
        }
    }

    /// SPILLPROOF_SAMPLES names the folder of the contract samples; with none, the real command runs.
    static func makeClient() -> SpillproofClient {
        let env = ProcessInfo.processInfo.environment
        if let samples = env["SPILLPROOF_SAMPLES"] {
            return SpillproofClient(source: SampleSource(directory: URL(fileURLWithPath: samples)))
        }
        // A program that is not found is a path that cannot start, so the screen says the engine needs an update.
        return SpillproofClient(source: CommandSource(executable: EngineLocator.find(environment: env) ?? URL(fileURLWithPath: "/nonexistent/\(EngineCommand.program)")))
    }
}
#else
@main
struct SpillproofApp {
    static func main() {
        print("The Spillproof app needs macOS.")
    }
}
#endif
