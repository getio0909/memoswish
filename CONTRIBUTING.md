# Contributing to Memoswish

[`getio0909/memoswish`](https://github.com/getio0909/memoswish) is the canonical public repository for issues, discussions of changes, and product security advisories across the server, Flutter app, protocol contracts, and in-repo documentation. Memoswish is developed continuously as one Apache-2.0 open-source product with no commercial edition. Until the single public-upstream cutover (OPEN7), all code changes land through the single writable upstream and are synced out to the public repositories; do not open direct pull requests here until public pull requests are enabled after cutover. The split repositories (`getio0909/memoswish-server` and `getio0909/memoswish-app`) are read-only component mirrors; do not open issues or pull requests there. Website-only issues and pull requests are welcome on [`getio0909/memoswish-website`](https://github.com/getio0909/memoswish-website).

Follow the [Code of Conduct](CODE_OF_CONDUCT.md) in all issues and reviews. Report security vulnerabilities privately using [SECURITY.md](SECURITY.md)—never in public issues.

## Prerequisites

- **Rust:** `1.100.0` (with `rustfmt` and `clippy`) for CI checks, plus `1.88.0` for MSRV verification
- **Native build tools:** C/C++ toolchain, CMake, and GNU Make
- **Flutter:** `3.47.9` (with Dart `3.13.7`), plus Linux desktop prerequisites (`libsecret` headers) for desktop runs
- **Android builds:** JDK 21 and the Android SDK (see [apps/mobile/docs/ANDROID.md](apps/mobile/docs/ANDROID.md) (zh-CN) or the [website Android guide](https://getio0909.github.io/memoswish-website/docs/android/))
- **Node.js:** `24` (required by `make supply-chain-check` and `make server-integration`)
- **Supply-chain checks:** `cargo-deny` `0.20.2` (for `make supply-chain-check`)

## Reporting bugs and proposing changes

Use [GitHub Issues](https://github.com/getio0909/memoswish/issues) for reproducible bugs or scoped feature requests, and [GitHub Discussions](https://github.com/getio0909/memoswish/discussions) for open-ended questions or design proposals. When reporting a bug, include the affected version, component, deployment profile (SQLite or PostgreSQL), platform, steps to reproduce, and expected vs. actual behavior. Remove real credentials, tokens, personal data, and private hostnames or IP addresses from all examples and logs.

## Proposing changes and local verification

Until the single public-upstream cutover (OPEN7), public code repositories accept issues and discussions while all code changes land through the single writable upstream. Open an [issue](https://github.com/getio0909/memoswish/issues) or start a [discussion](https://github.com/getio0909/memoswish/discussions) in `getio0909/memoswish` to report bugs, request features, or propose design changes; direct pull requests on `getio0909/memoswish` will open after the OPEN7 cutover. Website-only pull requests remain welcome on [`getio0909/memoswish-website`](https://github.com/getio0909/memoswish-website).

To build and verify a local checkout:

1. Create a local branch from `main` and make focused changes following the architecture guidelines below.
2. Run the relevant local checks:
   - `make check` — runs server lint/tests and mobile format, analyze, test, and bundle checks
   - `make contracts-check` — runs Rust and Flutter protocol contract tests (after `make contracts` for wire changes)
   - `make e2e-local` — runs live Flutter tests against this checkout's daemon
   - `cd apps/mobile && flutter build apk --debug --flavor community` — builds the Android debug APK for `com.memoswish.app`
   - `make supply-chain-check` — validates the exception ledger and locked Cargo dependencies
   - `cargo +1.88.0 check --locked --workspace --all-targets` from `server/` — verifies the minimum supported Rust version

Memoswish is maintained by a single maintainer (`@getio0909`) on a best-effort basis for the latest `1.x` release with no guaranteed review turnaround (see [MAINTAINERS.md](MAINTAINERS.md) and [SUPPORT.md](SUPPORT.md)).

## Architecture and code guidelines

- Keep HTTP and MCP transports behind the shared application interfaces. Business crates use the traits in `memoswish-core` for storage and external services.
- Add paired SQLite and PostgreSQL migrations and preserve existing migrations.
- For wire changes, run `make contracts`, review the generated schemas and examples, and update the Dart models and contract tests in the same change.
- Keep platform integrations behind the client interfaces, update both language catalogs (English and Simplified Chinese) for new interface text, and add focused tests for behavior changes.
- The [testing guide (zh-CN)](docs/testing.md) lists the services and tools required for `make server-integration`.
- For changes to locked dependencies, run `make supply-chain-check`. Remove exceptions when fixes land, or renew them before their UTC expiry after reviewing the exact locked version and dependency edges.

## Licensing

Developer Certificate of Origin (DCO) sign-off is voluntary and not required or enforced, and no Contributor License Agreement (CLA) is required. By submitting a contribution, you agree that it is licensed under the [Apache License 2.0](LICENSE) (section 5, inbound equals outbound).
