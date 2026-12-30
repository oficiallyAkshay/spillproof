import Foundation

/// Why a screen has no data. An error of the engine keeps its fixed sentence and next step.
public enum Failure: Equatable, Sendable {
    case engineUnavailable(sentence: String, nextStep: String)
    case badRequest(sentence: String, nextStep: String)
    case rangeInvalid(sentence: String, nextStep: String)
    case unknownRun(sentence: String, nextStep: String)
    case versionUnsupported(sentence: String, nextStep: String)
    case internalFault(sentence: String, nextStep: String)
    /// The answer is not one the contract allows, for example a state this app does not know. A screen shows it as unknown, never as clean.
    case unreadableAnswer
    /// The source gave no answer at all.
    case sourceFailed
    /// The engine speaks a newer major version of the contract than this app reads.
    case appNeedsUpdate
    /// The engine is missing, or speaks an older major version than this app reads.
    case engineNeedsUpdate

    /// One plain sentence for the screen. An error of the engine keeps its own fixed sentence.
    public var sentence: String {
        switch self {
        case .engineUnavailable(let s, _), .badRequest(let s, _), .rangeInvalid(let s, _), .unknownRun(let s, _),
             .versionUnsupported(let s, _), .internalFault(let s, _): return s
        case .unreadableAnswer: return "The engine sent a state this app does not know, so it is shown as unknown."
        case .sourceFailed: return "The engine gave no answer."
        case .appNeedsUpdate: return "The engine is newer than this app: update the Spillproof app."
        case .engineNeedsUpdate: return "The Spillproof engine is missing or too old: update or install the Spillproof command line tool."
        }
    }

    init(_ error: ErrorAnswerError) {
        switch error {
        case .engineUnavailable(let e): self = .engineUnavailable(sentence: e.sentence, nextStep: e.nextStep)
        case .badRequest(let e): self = .badRequest(sentence: e.sentence, nextStep: e.nextStep)
        case .rangeInvalid(let e): self = .rangeInvalid(sentence: e.sentence, nextStep: e.nextStep)
        case .unknownRun(let e): self = .unknownRun(sentence: e.sentence, nextStep: e.nextStep)
        case .versionUnsupported(let e): self = .versionUnsupported(sentence: e.sentence, nextStep: e.nextStep)
        case .internalFault(let e): self = .internalFault(sentence: e.sentence, nextStep: e.nextStep)
        }
    }
}

/// What a screen gets: a typed state, or the reason it has none.
public enum Screen<State: Equatable & Sendable>: Equatable, Sendable {
    case ready(State)
    case failed(Failure)
}

public enum StatusScreen: Equatable, Sendable {
    /// The engine has no record yet: totals are unknown.
    case noRecord(UnknownReason, Status)
    /// A record exists and holds no check in the range.
    case noChecksYet(Status)
    case leaking(Status)
    case leakingUnknown(UnknownReason, Status)
    case allClear(Status)
}

public enum RepositoriesScreen: Equatable, Sendable {
    case empty(Repositories)
    /// No repository has a check yet.
    case noRecord(Repositories)
    case list(Repositories)
}

public enum RunsScreen: Equatable, Sendable {
    case empty(Runs)
    case list(Runs)
}

public enum ReportScreen: Equatable, Sendable {
    /// No full check has run yet.
    case noReportYet(Report)
    case running(Report)
    case failed(Report)
    case stopped(Report)
    /// The check finished and there was no repository to check.
    case nothingToCheck(Report)
    case finished(Report)
}

public enum RulesScreen: Equatable, Sendable {
    case privateListInUse(Rules)
    case privateListNotInUse(Rules)
    case privateListUnknown(UnknownReason, Rules)
}

public enum ActionOutcome: Equatable, Sendable {
    case started(runId: String)
    case alreadyRunning(runId: String)
    case stopped(runId: String?)
    case alreadyStopped(runId: String?)
    case joined(runId: String?)
    case nothingToJoin
}

/// The one place that talks to the engine. A screen gets typed states from it, and never starts a process,
/// opens a file of the engine or counts anything.
public struct SpillproofClient: Sendable {
    private let source: EngineSource
    private static let version = Version(major: 1, minor: 1)
    /// The major version of the contract this app reads.
    private static let major = 1

    public init(source: EngineSource) {
        self.source = source
    }

    public func status(from: String? = nil, to: String? = nil) async -> Screen<StatusScreen> {
        await read(Status.self, .status(from: from, to: to)) { s in
            let totals: StatusTotalsKnown
            switch s.totals {
            case .unknown(let u): return .noRecord(u.unknownReason, s)
            case .known(let k): totals = k
            }
            switch s.leakingNow {
            case .unknown(let u): return .leakingUnknown(u.unknownReason, s)
            case .known(let k):
                if k.state == .yes { return .leaking(s) }
                return totals.runs == 0 ? .noChecksYet(s) : .allClear(s)
            }
        }
    }

    public func repositories() async -> Screen<RepositoriesScreen> {
        await read(Repositories.self, .repositories) { r in
            if r.repositories.isEmpty { return .empty(r) }
            let none = r.repositories.allSatisfy { item in
                if case .unknown(let u) = item.lastCheck { return u.unknownReason == .noRecord }
                return false
            }
            return none ? .noRecord(r) : .list(r)
        }
    }

    public func runs(pageSize: Int = 20, cursor: String? = nil) async -> Screen<RunsScreen> {
        await read(Runs.self, .runs(pageSize: pageSize, cursor: cursor)) { r in
            r.runs.isEmpty ? .empty(r) : .list(r)
        }
    }

    public func report() async -> Screen<ReportScreen> {
        await read(Report.self, .report) { r in
            switch r.state {
            case .none: return .noReportYet(r)
            case .running: return .running(r)
            case .failed: return .failed(r)
            case .stopped: return .stopped(r)
            case .finished: return r.repositoriesTotal == 0 ? .nothingToCheck(r) : .finished(r)
            }
        }
    }

    public func rules() async -> Screen<RulesScreen> {
        await read(Rules.self, .rules) { r in
            switch r.privateList {
            case .known(let k): return k.state == .inUse ? .privateListInUse(r) : .privateListNotInUse(r)
            case .unknown(let u): return .privateListUnknown(u.unknownReason, r)
            }
        }
    }

    public func start(key: String = SpillproofClient.newKey()) async -> Screen<ActionOutcome> { await act(.start, key) }
    public func stop(key: String = SpillproofClient.newKey()) async -> Screen<ActionOutcome> { await act(.stop, key) }
    public func join(key: String = SpillproofClient.newKey()) async -> Screen<ActionOutcome> { await act(.join, key) }

    /// A new key for an action: 16 lower case hexadecimal digits.
    public static func newKey() -> String {
        String(format: "%016llx", UInt64.random(in: 0...UInt64.max))
    }

    private func act(_ action: ActionsRequestAction, _ key: String) async -> Screen<ActionOutcome> {
        let request = ActionsRequest(contractVersion: Self.version, action: action, key: key)
        return await read(ActionsResponse.self, .action(request)) { response in
            switch response {
            case .start(let r): return r.result == .started ? .started(runId: r.runId) : .alreadyRunning(runId: r.runId)
            case .stop(let r): return r.result == .stopped ? .stopped(runId: r.runId) : .alreadyStopped(runId: r.runId)
            case .join(let r): return r.result == .joined ? .joined(runId: r.runId) : .nothingToJoin
            }
        }
    }

    private func read<Answer: Decodable, State: Equatable & Sendable>(
        _ type: Answer.Type, _ query: Query, _ state: (Answer) -> State
    ) async -> Screen<State> {
        let data: Data
        do { data = try await source.answer(for: query) }
        catch SourceError.noOutput { return .failed(.engineNeedsUpdate) }
        catch SourceError.noEngine { return .failed(.engineNeedsUpdate) }
        catch { return .failed(.sourceFailed) }
        let decoder = JSONDecoder()
        // The major version comes first: a newer or older major is never read as if it were this one.
        if let stamp = try? decoder.decode(Stamp.self, from: data) {
            if stamp.contractVersion.major > Self.major { return .failed(.appNeedsUpdate) }
            if stamp.contractVersion.major < Self.major { return .failed(.engineNeedsUpdate) }
        }
        if let answer = try? decoder.decode(type, from: data) { return .ready(state(answer)) }
        if let error = try? decoder.decode(ErrorAnswer.self, from: data) { return .failed(Failure(error.error)) }
        return .failed(.unreadableAnswer)
    }
}

/// Only the version of an answer, read before the rest, so a field or a state the app does not know cannot hide it.
private struct Stamp: Decodable {
    struct Number: Decodable { let major: Int }
    let contractVersion: Number
    enum CodingKeys: String, CodingKey { case contractVersion = "contract_version" }
}
