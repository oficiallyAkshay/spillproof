import XCTest
@testable import SpillproofKit

/// The command line is part of the contract: contract/commands.json names the words and flags of each part,
/// and the app sends exactly those. A change on one side only fails here.
final class CommandLineTests: XCTestCase {
    struct Commands: Decodable {
        struct Part: Decodable { let word: String; let flags: [String: String] }
        let program: String
        let prefix: [String]
        let parts: [String: Part]
    }

    static let contract: URL = ClientTests.samples.deletingLastPathComponent()

    func commands() throws -> Commands {
        try JSONDecoder().decode(Commands.self, from: Data(contentsOf: Self.contract.appendingPathComponent("commands.json")))
    }

    func testTheAppSendsTheCommandLineOfTheContract() throws {
        let c = try commands()
        let source = CommandSource(executable: URL(fileURLWithPath: "/unused"))
        func expect(_ part: String, _ values: [(String, String)]) -> [String] {
            let p = c.parts[part]!
            return c.prefix + [p.word] + values.flatMap { [p.flags[$0.0]!, $0.1] }
        }
        XCTAssertEqual(source.arguments(for: .status(from: nil, to: nil)), expect("status", []))
        XCTAssertEqual(source.arguments(for: .status(from: "a", to: "b")), expect("status", [("from", "a"), ("to", "b")]))
        XCTAssertEqual(source.arguments(for: .repositories), expect("repositories", []))
        XCTAssertEqual(source.arguments(for: .runs(pageSize: 5, cursor: nil)), expect("runs", [("page_size", "5")]))
        XCTAssertEqual(source.arguments(for: .runs(pageSize: 5, cursor: "c1")), expect("runs", [("page_size", "5"), ("cursor", "c1")]))
        XCTAssertEqual(source.arguments(for: .rules), expect("rules", []))
        XCTAssertEqual(source.arguments(for: .report), expect("report", []))
        let request = ActionsRequest(contractVersion: Version(major: 1, minor: 1), action: .stop, key: "00000000000000a1")
        XCTAssertEqual(source.arguments(for: .action(request)), expect("actions", [("action", "stop"), ("key", "00000000000000a1")]))
        XCTAssertEqual(c.program, EngineCommand.program)
        // The report asks about the newest check only: no flag names a run.
        XCTAssertTrue(c.parts["report"]!.flags.isEmpty)
    }

    func testTheProgramIsFoundWhereAnInstallPutsIt() {
        let program = EngineCommand.program
        func find(_ env: [String: String], present: Set<String>) -> String? {
            EngineLocator.find(environment: env, home: "/tmp/h", isExecutable: { present.contains($0) })?.path
        }
        XCTAssertEqual(find(["SPILLPROOF_COMMAND": "/x/own"], present: []), "/x/own")
        XCTAssertEqual(find(["PATH": "/a:/b"], present: ["/b/\(program)", "/opt/homebrew/bin/\(program)"]), "/b/\(program)")
        XCTAssertEqual(find(["PATH": "/a"], present: ["/opt/homebrew/bin/\(program)"]), "/opt/homebrew/bin/\(program)")
        XCTAssertEqual(find([:], present: ["/tmp/h/.npm-global/bin/\(program)"]), "/tmp/h/.npm-global/bin/\(program)")
        XCTAssertEqual(find([:], present: ["/usr/local/bin/\(program)"]), "/usr/local/bin/\(program)")
        XCTAssertNil(find(["PATH": "/a"], present: []))
    }
}
