import XCTest
@testable import SpillproofKit

/// The app against the real engine command, for every kind of answer. It runs only when SPILLPROOF_COMMAND names the engine program
/// and SPILLPROOF_HOME holds a record seeded for it (the CI job app-meets-engine); the app-alone job skips it.
final class EngineMeetsEngineTests: XCTestCase {
    func client() throws -> SpillproofClient {
        let env = ProcessInfo.processInfo.environment
        guard env["SPILLPROOF_COMMAND"] != nil, env["SPILLPROOF_HOME"] != nil else {
            throw XCTSkip("no real engine named: this test runs in the job app-meets-engine")
        }
        guard let program = EngineLocator.find() else { throw XCTSkip("no engine program") }
        return SpillproofClient(source: CommandSource(executable: program))
    }

    func testStatus() async throws {
        guard case .ready(.leaking) = try await client().status() else { return XCTFail("status") }
    }

    func testRepositories() async throws {
        guard case .ready(.list(let r)) = try await client().repositories() else { return XCTFail("repositories") }
        XCTAssertFalse(r.repositories.isEmpty)
    }

    func testRunsAndTheNextPage() async throws {
        let c = try client()
        guard case .ready(.list(let first)) = await c.runs(pageSize: 2) else { return XCTFail("runs") }
        XCTAssertEqual(first.runs.count, 2)
        guard let cursor = first.page.nextCursor else { return XCTFail("no next page") }
        guard case .ready(.list(let second)) = await c.runs(pageSize: 2, cursor: cursor) else { return XCTFail("runs page 2") }
        XCTAssertFalse(second.runs.isEmpty)
    }

    func testRules() async throws {
        guard case .ready = try await client().rules() else { return XCTFail("rules") }
    }

    func testReport() async throws {
        guard case .ready = try await client().report() else { return XCTFail("report") }
    }

    func testActions() async throws {
        let c = try client()
        guard case .ready(.alreadyStopped) = await c.stop(key: "00000000000000a1") else { return XCTFail("stop") }
        guard case .ready(.nothingToJoin) = await c.join(key: "00000000000000a2") else { return XCTFail("join") }
    }

    func testError() async throws {
        // The engine cannot start a full check from this command: it answers with the error shape and exit code 1.
        let screen = try await client().start(key: "00000000000000a3")
        guard case .failed(.engineUnavailable) = screen else { return XCTFail("\(screen)") }
    }
}
