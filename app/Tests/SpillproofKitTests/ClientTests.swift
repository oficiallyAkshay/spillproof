import XCTest
@testable import SpillproofKit

// The app stands alone: every test reads the contract samples and nothing of the engine.
final class ClientTests: XCTestCase {
    static let samples: URL = URL(fileURLWithPath: #filePath)
        .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
        .appendingPathComponent("contract/samples")

    func client(_ part: Part, _ scenario: String) -> SpillproofClient {
        SpillproofClient(source: SampleSource(directory: Self.samples, scenarios: [part: scenario]))
    }

    func sampleNames(_ folder: String) throws -> [String] {
        try FileManager.default.contentsOfDirectory(atPath: Self.samples.appendingPathComponent(folder).path)
            .filter { $0.hasSuffix(".json") }.map { String($0.dropLast(5)) }.sorted()
    }

    // Every sample file reads into its type and writes back to the same value.
    func testEverySampleDecodesAndRoundTrips() throws {
        func check<T: Codable & Equatable>(_ type: T.Type, _ folder: String, only: (String) -> Bool = { _ in true }) throws {
            let names = try sampleNames(folder).filter(only)
            XCTAssertFalse(names.isEmpty, folder)
            for name in names {
                let data = try Data(contentsOf: Self.samples.appendingPathComponent("\(folder)/\(name).json"))
                let value = try JSONDecoder().decode(T.self, from: data)
                XCTAssertEqual(try JSONDecoder().decode(T.self, from: JSONEncoder().encode(value)), value, "\(folder)/\(name)")
            }
        }
        try check(Status.self, "status")
        try check(Repositories.self, "repositories")
        try check(Runs.self, "runs")
        try check(Rules.self, "rules")
        try check(Report.self, "report")
        try check(ActionsRequest.self, "actions", only: { $0.hasSuffix("-request") })
        try check(ActionsResponse.self, "actions", only: { $0.hasSuffix("-response") })
        try check(ErrorAnswer.self, "error")
    }

    func testStatusStates() async throws {
        let want: [String: String] = [
            "all-clear": "allClear", "thin": "allClear", "empty": "noChecksYet",
            "full": "leaking", "leak-open": "leaking", "no-record": "noRecord",
        ]
        XCTAssertEqual(Set(try sampleNames("status")), Set(want.keys))
        for (name, state) in want {
            guard case .ready(let screen) = await client(.status, name).status() else { return XCTFail(name) }
            switch (screen, state) {
            case (.allClear, "allClear"), (.noChecksYet, "noChecksYet"), (.leaking, "leaking"): break
            case (.noRecord(let reason, _), "noRecord"): XCTAssertEqual(reason, .noRecord)
            default: XCTFail("\(name): \(screen)")
            }
        }
    }

    func testStatusLeakingUnknownIsItsOwnState() async throws {
        let data = try Data(contentsOf: Self.samples.appendingPathComponent("status/full.json"))
        var json = try JSONSerialization.jsonObject(with: data) as! [String: Any]
        json["leaking_now"] = ["state": "unknown", "unknown_reason": "not_checked"]
        let changed = try JSONSerialization.data(withJSONObject: json)
        let screen = await SpillproofClient(source: StubSource(data: changed)).status()
        guard case .ready(.leakingUnknown(let reason, _)) = screen else { return XCTFail("\(screen)") }
        XCTAssertEqual(reason, .notChecked)
    }

    func testRepositoriesStates() async throws {
        XCTAssertEqual(Set(try sampleNames("repositories")), ["all-clear", "empty", "full", "leak-open", "no-record", "thin", "unreadable-repo"])
        for name in try sampleNames("repositories") {
            guard case .ready(let screen) = await client(.repositories, name).repositories() else { return XCTFail(name) }
            switch (name, screen) {
            case ("empty", .empty): break
            case ("no-record", .noRecord): break
            case (_, .list(let r)) where !["empty", "no-record"].contains(name):
                let states = Set(r.repositories.map(\.state))
                if name == "full" { XCTAssertEqual(states, [.clear, .leakOpen, .notChecked, .unreadable]) }
                if name == "unreadable-repo" { XCTAssertTrue(states.contains(.unreadable)) }
                if name == "leak-open" { XCTAssertTrue(states.contains(.leakOpen)) }
                if name == "all-clear" || name == "thin" { XCTAssertEqual(states, [.clear]) }
            default: XCTFail("\(name): \(screen)")
            }
        }
    }

    func testRunsStates() async throws {
        for name in try sampleNames("runs") {
            guard case .ready(let screen) = await client(.runs, name).runs() else { return XCTFail(name) }
            switch (name, screen) {
            case ("empty", .empty): break
            case (_, .list(let r)) where name != "empty":
                if name == "full" { XCTAssertEqual(Set(r.runs.map(\.outcome)), [.running, .leaksFound, .clear, .failed, .stopped]) }
            default: XCTFail("\(name): \(screen)")
            }
        }
    }

    func testReportStates() async throws {
        let want: [String: String] = [
            "all-clear": "finished", "thin": "finished", "full": "finished", "leak-open": "finished", "unreadable-repo": "finished",
            "empty": "nothingToCheck", "failed": "failed", "no-record": "noReportYet",
        ]
        XCTAssertEqual(Set(try sampleNames("report")), Set(want.keys))
        for (name, state) in want {
            guard case .ready(let screen) = await client(.report, name).report() else { return XCTFail(name) }
            switch (screen, state) {
            case (.finished, "finished"), (.nothingToCheck, "nothingToCheck"), (.failed, "failed"), (.noReportYet, "noReportYet"): break
            default: XCTFail("\(name): \(screen)")
            }
        }
    }

    func testNoReportYetHasNoRunId() async throws {
        guard case .ready(.noReportYet(let r)) = await client(.report, "no-record").report() else { return XCTFail("no-record") }
        XCTAssertNil(r.runId)
    }

    func testStoppedReportIsItsOwnState() async throws {
        let data = try Data(contentsOf: Self.samples.appendingPathComponent("report/failed.json"))
        var json = try JSONSerialization.jsonObject(with: data) as! [String: Any]
        json["state"] = "stopped"
        let screen = await SpillproofClient(source: StubSource(data: try JSONSerialization.data(withJSONObject: json))).report()
        guard case .ready(.stopped) = screen else { return XCTFail("\(screen)") }
    }

    func testRulesStates() async throws {
        for (name, want) in [("full", "inUse"), ("no-list", "notInUse"), ("thin", "unknown")] {
            guard case .ready(let screen) = await client(.rules, name).rules() else { return XCTFail(name) }
            switch (screen, want) {
            case (.privateListInUse, "inUse"), (.privateListNotInUse, "notInUse"): break
            case (.privateListUnknown(let reason, _), "unknown"): XCTAssertEqual(reason, .noRecord)
            default: XCTFail("\(name): \(screen)")
            }
        }
    }

    func testActionOutcomes() async throws {
        func run(_ scenario: String?, _ act: (SpillproofClient) async -> Screen<ActionOutcome>) async -> Screen<ActionOutcome> {
            var scenarios: [Part: String] = [:]
            if let scenario { scenarios[.actions] = scenario }
            return await act(SpillproofClient(source: SampleSource(directory: Self.samples, scenarios: scenarios)))
        }
        let started = await run(nil) { await $0.start(key: "00000000000000a1") }
        XCTAssertEqual(started, .ready(.started(runId: "run-00000006")))
        guard case .ready(.alreadyRunning) = await run("again", { await $0.start(key: "00000000000000a1") }) else { return XCTFail("start again") }
        guard case .ready(.stopped) = await run(nil, { await $0.stop(key: "00000000000000a1") }) else { return XCTFail("stop") }
        guard case .ready(.alreadyStopped) = await run("again", { await $0.stop(key: "00000000000000a1") }) else { return XCTFail("stop again") }
        guard case .ready(.joined) = await run(nil, { await $0.join(key: "00000000000000a1") }) else { return XCTFail("join") }
        let got1 = await run("empty", { await $0.join(key: "00000000000000a1") })
        XCTAssertEqual(got1, .ready(.nothingToJoin))
    }

    // Each error of the contract is its own typed failure, with its fixed sentence and step.
    func testEveryErrorIsItsOwnState() async throws {
        let codes = try sampleNames("error")
        XCTAssertEqual(Set(codes), ["engine_unavailable", "bad_request", "range_invalid", "unknown_run", "version_unsupported", "internal_fault"])
        for code in codes {
            let c = SpillproofClient(source: SampleSource(directory: Self.samples, failure: code))
            let screen = await c.status()
            guard case .failed(let failure) = screen else { return XCTFail(code) }
            switch (code, failure) {
            case ("engine_unavailable", .engineUnavailable(let s, let n)): XCTAssertEqual(s, "The check engine does not answer."); XCTAssertEqual(n, "Try again in a minute.")
            case ("bad_request", .badRequest): break
            case ("range_invalid", .rangeInvalid): break
            case ("unknown_run", .unknownRun): break
            case ("version_unsupported", .versionUnsupported): break
            case ("internal_fault", .internalFault): break
            default: XCTFail("\(code): \(failure)")
            }
            // The same error reaches every part, not only the status.
            let got2 = await c.repositories().failure
            XCTAssertEqual(got2, failure)
            let got3 = await c.start(key: "00000000000000a1").failure
            XCTAssertEqual(got3, failure)
        }
    }

    func testAnAnswerOutsideTheContractAndASourceThatFails() async throws {
        let garbage = SpillproofClient(source: StubSource(data: Data("{\"nothing\":1}".utf8)))
        let got4 = await garbage.status()
        XCTAssertEqual(got4, .failed(.unreadableAnswer))
        let got5 = await garbage.rules()
        XCTAssertEqual(got5, .failed(.unreadableAnswer))
        let missing = SpillproofClient(source: SampleSource(directory: Self.samples, scenarios: [.status: "no-such-sample"]))
        let got6 = await missing.status()
        XCTAssertEqual(got6, .failed(.sourceFailed))
        // A major version the app does not know is refused, not read.
        let data = try Data(contentsOf: Self.samples.appendingPathComponent("rules/full.json"))
        let text = String(decoding: data, as: UTF8.self).replacingOccurrences(of: "\"major\": 1", with: "\"major\": 2")
        XCTAssertNotEqual(text, String(decoding: data, as: UTF8.self))
        let got7 = await SpillproofClient(source: StubSource(data: Data(text.utf8))).rules()
        XCTAssertEqual(got7, .failed(.appNeedsUpdate))
    }

    // The real command: a stand-in program prints a sample, as the engine does.
    func testCommandSourceReadsTheAnswerOfAProgram() async throws {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("spillproof-app-\(UUID().uuidString)")
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: dir) }
        let script = dir.appendingPathComponent("engine")
        let sample = Self.samples.appendingPathComponent("rules/full.json").path
        let log = dir.appendingPathComponent("args").path
        try "#!/bin/sh\necho \"$@\" > '\(log)'\ncat '\(sample)'\n".write(to: script, atomically: true, encoding: .utf8)
        try FileManager.default.setAttributes([.posixPermissions: 0o755], ofItemAtPath: script.path)
        let screen = await SpillproofClient(source: CommandSource(executable: script)).rules()
        guard case .ready(.privateListInUse) = screen else { return XCTFail("\(screen)") }
        XCTAssertEqual(try String(contentsOfFile: log).trimmingCharacters(in: .whitespacesAndNewlines), "--engine rules")
        let none = await SpillproofClient(source: CommandSource(executable: dir.appendingPathComponent("missing"))).rules()
        XCTAssertEqual(none, .failed(.engineNeedsUpdate))
    }

    // old-app-new-field: a field added in a later minor version of the contract is ignored, at the top and inside a list.
    func testOldAppNewField() async throws {
        let data = try Data(contentsOf: Self.samples.appendingPathComponent("status/full.json"))
        var json = try JSONSerialization.jsonObject(with: data) as! [String: Any]
        json["added_later"] = ["anything": 1]
        var totals = json["totals"] as! [String: Any]
        totals["added_later"] = "x"
        json["totals"] = totals
        var open = json["open_leaks"] as! [[String: Any]]
        open[0]["added_later"] = true
        json["open_leaks"] = open
        let screen = await SpillproofClient(source: StubSource(data: try JSONSerialization.data(withJSONObject: json))).status()
        guard case .ready(.leaking) = screen else { return XCTFail("\(screen)") }
    }

    // old-app-new-state: a state the app does not know is shown as unknown, never as clean.
    func testOldAppNewState() async throws {
        let data = try Data(contentsOf: Self.samples.appendingPathComponent("repositories/all-clear.json"))
        var json = try JSONSerialization.jsonObject(with: data) as! [String: Any]
        var list = json["repositories"] as! [[String: Any]]
        list[0]["state"] = "quarantined"
        json["repositories"] = list
        let screen = await SpillproofClient(source: StubSource(data: try JSONSerialization.data(withJSONObject: json))).repositories()
        XCTAssertEqual(screen, .failed(.unreadableAnswer))
        XCTAssertTrue(Failure.unreadableAnswer.sentence.contains("unknown"))
        XCTAssertFalse(Failure.unreadableAnswer.sentence.lowercased().contains("clean"))
    }

    // old-app-new-major: a newer major version says in one sentence what to update; an older one asks for the engine.
    func testOldAppNewMajor() async throws {
        let data = try Data(contentsOf: Self.samples.appendingPathComponent("status/full.json"))
        let same = String(decoding: data, as: UTF8.self)
        let newer = same.replacingOccurrences(of: "\"major\": 1", with: "\"major\": 2")
        XCTAssertNotEqual(newer, same)
        let got = await SpillproofClient(source: StubSource(data: Data(newer.utf8))).status()
        XCTAssertEqual(got, .failed(.appNeedsUpdate))
        XCTAssertEqual(Failure.appNeedsUpdate.sentence, "The engine is newer than this app: update the Spillproof app.")
        let older = same.replacingOccurrences(of: "\"major\": 1", with: "\"major\": 0")
        let got2 = await SpillproofClient(source: StubSource(data: Data(older.utf8))).status()
        XCTAssertEqual(got2, .failed(.engineNeedsUpdate))
    }

    // old-app-no-engine: no engine program, or one that prints nothing, says what to update.
    func testOldAppNoEngine() async throws {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("spillproof-app-\(UUID().uuidString)")
        let none = await SpillproofClient(source: CommandSource(executable: dir.appendingPathComponent("missing"))).status()
        XCTAssertEqual(none, .failed(.engineNeedsUpdate))
        XCTAssertEqual(Failure.engineNeedsUpdate.sentence, "The Spillproof engine is missing or too old: update or install the Spillproof command line tool.")
    }

    func testNewKeyHasTheContractShape() {
        let key = SpillproofClient.newKey()
        XCTAssertEqual(key.count, 16)
        XCTAssertTrue(key.allSatisfy { "0123456789abcdef".contains($0) })
    }
}

struct StubSource: EngineSource {
    let data: Data
    func answer(for query: Query) async throws -> Data { data }
}

extension Screen {
    var failure: Failure? {
        if case .failed(let f) = self { return f }
        return nil
    }
}
