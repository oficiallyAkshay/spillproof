import Foundation

/// The parts of the contract between the app and the engine.
public enum Part: String, CaseIterable, Hashable, Sendable {
    case status, repositories, runs, rules, report, actions, error
}

/// What a screen asks the engine for.
public enum Query: Equatable, Sendable {
    case status(from: String?, to: String?)
    case repositories
    case runs(pageSize: Int, cursor: String?)
    case rules
    case report
    case action(ActionsRequest)
}

/// Where answers come from. The client is the only caller; a screen never sees a source.
public protocol EngineSource: Sendable {
    func answer(for query: Query) async throws -> Data
}

public enum SourceError: Error, Equatable, Sendable {
    case noSample(String)
    case noOutput
    /// The engine program could not be started: it is not there.
    case noEngine
}

/// The contract samples: the answers of the engine, made up, one scenario for each part.
public struct SampleSource: EngineSource {
    public let directory: URL
    public var scenarios: [Part: String]
    /// When set, every answer is the error sample of this code.
    public var failure: String?

    public init(directory: URL, scenarios: [Part: String] = [:], failure: String? = nil) {
        self.directory = directory
        self.scenarios = scenarios
        self.failure = failure
    }

    public func answer(for query: Query) async throws -> Data {
        let file: String
        if let code = failure {
            file = "error/\(code).json"
        } else {
            switch query {
            case .status: file = "status/\(scenarios[.status] ?? "full").json"
            case .repositories: file = "repositories/\(scenarios[.repositories] ?? "full").json"
            case .runs: file = "runs/\(scenarios[.runs] ?? "full").json"
            case .rules: file = "rules/\(scenarios[.rules] ?? "full").json"
            case .report: file = "report/\(scenarios[.report] ?? "full").json"
            case .action(let request):
                // scenario "again" or "empty" picks the repeated or the empty answer of the action.
                let middle = scenarios[.actions].map { "-\($0)" } ?? ""
                file = "actions/\(request.action.rawValue)\(middle)-response.json"
            }
        }
        let url = directory.appendingPathComponent(file)
        guard let data = try? Data(contentsOf: url) else { throw SourceError.noSample(file) }
        return data
    }
}

/// Where the engine program is: SPILLPROOF_COMMAND when set, else the first `spillproof` on PATH, else the usual places an install puts it
/// (npm on an Apple Silicon Mac, the npm prefix of a user, the system folders). Nil when none is there.
public enum EngineLocator {
    public static func find(
        environment: [String: String] = ProcessInfo.processInfo.environment,
        home: String = NSHomeDirectory(),
        isExecutable: (String) -> Bool = { FileManager.default.isExecutableFile(atPath: $0) }
    ) -> URL? {
        if let set = environment["SPILLPROOF_COMMAND"], !set.isEmpty { return URL(fileURLWithPath: set) }
        let onPath = (environment["PATH"] ?? "").split(separator: ":").map(String.init).filter { !$0.isEmpty }
        let usual = ["/opt/homebrew/bin", "/usr/local/bin", "\(home)/.npm-global/bin", "\(home)/.local/bin", "/usr/bin"]
        for folder in onPath + usual {
            let path = "\(folder)/\(EngineCommand.program)"
            if isExecutable(path) { return URL(fileURLWithPath: path) }
        }
        return nil
    }
}

/// The real command of the engine. It prints the answer of the contract on its output. A missing program is `noEngine`.
public struct CommandSource: EngineSource {
    public let executable: URL

    public init(executable: URL) {
        self.executable = executable
    }

    /// The words and flags come from the contract (EngineCommand): the app adds none of its own.
    public func arguments(for query: Query) -> [String] {
        func line(_ part: Part, _ values: [(String, String?)]) -> [String] {
            let flags = EngineCommand.flags[part.rawValue] ?? [:]
            var out = EngineCommand.prefix + [EngineCommand.words[part.rawValue] ?? part.rawValue]
            for (name, value) in values {
                if let value, let flag = flags[name] { out += [flag, value] }
            }
            return out
        }
        switch query {
        case .status(let from, let to):
            return line(.status, [("from", from), ("to", to)])
        case .repositories:
            return line(.repositories, [])
        case .runs(let size, let cursor):
            return line(.runs, [("page_size", String(size)), ("cursor", cursor)])
        case .rules:
            return line(.rules, [])
        case .report:
            return line(.report, [])
        case .action(let request):
            return line(.actions, [("action", request.action.rawValue), ("key", request.key)])
        }
    }

    public func answer(for query: Query) async throws -> Data {
        let executable = self.executable
        let arguments = arguments(for: query)
        return try await Task.detached {
            let process = Process()
            process.executableURL = executable
            process.arguments = arguments
            let output = Pipe()
            process.standardOutput = output
            process.standardError = Pipe()
            do { try process.run() } catch { throw SourceError.noEngine }
            let data = output.fileHandleForReading.readDataToEndOfFile()
            process.waitUntilExit()
            // The engine prints an error answer and exits with a code: the answer is what counts.
            guard !data.isEmpty else { throw SourceError.noOutput }
            return data
        }.value
    }
}
