// swift-tools-version:5.9
import PackageDescription

// The Spillproof Mac app. It stands alone: it reads the contract (../contract) and nothing of the engine.
let package = Package(
    name: "Spillproof",
    platforms: [.macOS(.v13)],
    products: [
        .library(name: "SpillproofKit", targets: ["SpillproofKit"]),
        .executable(name: "SpillproofApp", targets: ["SpillproofApp"]),
    ],
    targets: [
        .target(name: "SpillproofKit"),
        .executableTarget(name: "SpillproofApp", dependencies: ["SpillproofKit"]),
        .testTarget(name: "SpillproofKitTests", dependencies: ["SpillproofKit"]),
    ]
)
