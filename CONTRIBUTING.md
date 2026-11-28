# Contributing to Memoswish

Use an issue for a reproducible bug or a proposed change. Describe the affected version, platform, configuration and expected behavior. Remove credentials and private data from examples. Report vulnerabilities privately using [SECURITY.md](SECURITY.md). Follow the [code of conduct](CODE_OF_CONDUCT.md) in issues and reviews.

Keep HTTP and MCP transports behind the shared application interfaces. Business crates use the traits in `memoswish-core` for storage and external services. Add paired SQLite and PostgreSQL migrations and preserve existing migrations. For wire changes, run `make contracts`, review the generated schemas and examples, and update the Dart models and contract tests in the same change.

Keep platform integrations behind the client interfaces, update both language catalogs for new interface text, and add focused tests for behavior changes. Run `make check` before opening a pull request. Use `make edition-check` for public host APIs, `make e2e-local` for client/server behavior and `make mobile-android` to compile both flavors. CI uses Rust 1.100.0, Flutter 3.47.9 and JDK 21. Run `cargo +1.88.0 check --locked --workspace --all-targets` from `server/` to verify the minimum Rust version.

The [testing guide](docs/testing.md) lists the services and tools for `make server-integration`. Run `make supply-chain-check` for changes to locked dependencies. Remove exceptions when fixes land or renew them before their UTC expiry after reviewing the exact locked version and dependency edges.
