# Memoswish (忆刷)

[简体中文](README.zh-CN.md)

[![Server CI](https://github.com/getio0909/memoswish/actions/workflows/server.yml/badge.svg)](https://github.com/getio0909/memoswish/actions/workflows/server.yml) [![App CI](https://github.com/getio0909/memoswish/actions/workflows/mobile.yml/badge.svg)](https://github.com/getio0909/memoswish/actions/workflows/mobile.yml) [![Hosts CI](https://github.com/getio0909/memoswish/actions/workflows/hosts.yml/badge.svg)](https://github.com/getio0909/memoswish/actions/workflows/hosts.yml) [![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

Website and docs: <https://getio0909.github.io/memoswish-website/>

Memoswish is a single Apache-2.0 open-source flashcard app with a swipeable review feed, currently in its 1.0 release candidate phase and under continuous public development. You can create a deck or import one from Anki, then read or listen to each card. The server schedules reviews based on your feedback. The Flutter app can keep pending feedback on the device until it reconnects. The Rust daemon also exposes an HTTP API and an MCP interface for other clients.

This is the **canonical public repository** for Memoswish published source code, issues, discussions of changes, and product security reports. Until the single public-upstream cutover (OPEN7), all code changes land through the single writable upstream and are synced out to the public repositories—please use [Issues](https://github.com/getio0909/memoswish/issues) or [Discussions](https://github.com/getio0909/memoswish/discussions) here rather than direct pull requests. The split repositories [`getio0909/memoswish-server`](https://github.com/getio0909/memoswish-server) and [`getio0909/memoswish-app`](https://github.com/getio0909/memoswish-app) are read-only component mirrors, while their GitHub Releases are the download locations for prebuilt server and Android packages (currently server `v1.0.0-rc.1` only; the app release list is empty, and final `1.0.0` binaries and the signed Android APK will be published after qualification and promotion).

Memoswish is maintained as one Apache-2.0 open-source product. The Flutter app connects to your self-hosted server and can offer a public server when [configured at build time](apps/mobile/docs/ANDROID.md#连接与诊断构建策略). The server runs locally with SQLite and file storage, and you can also configure PostgreSQL, S3-compatible storage, and multi-tenant authentication. See the [website documentation](https://getio0909.github.io/memoswish-website/docs/).

## Downloads and mirrors

The current public server download is `v1.0.0-rc.1`, and the app release list is currently empty. Final `1.0.0` binaries and the signed Android APK will be published only through GitHub Releases and GHCR after qualification and promotion (no Google Play, F-Droid, App Store, or other app-store distribution):

- [Website download guide](https://getio0909.github.io/memoswish-website/download/) — verified release links, current RC status, and attestation commands
- [Server releases](https://github.com/getio0909/memoswish-server/releases) — currently `v1.0.0-rc.1`; final `1.0.0` Linux tarballs (`x86_64` Tier 1, qualification pending; `aarch64` Tier 2, best effort), CycloneDX SBOM, checksums, and GHCR multi-platform container image documentation (Tier 2, best effort) will be published after qualification and promotion (read-only mirror: [`getio0909/memoswish-server`](https://github.com/getio0909/memoswish-server))
- [App releases](https://github.com/getio0909/memoswish-app/releases) — no public release yet; the final `1.0.0` single signed Android APK (`com.memoswish.app`, Tier 1, qualification pending) will be published after qualification and promotion (read-only mirror: [`getio0909/memoswish-app`](https://github.com/getio0909/memoswish-app))

## Try it locally

Install Rust with Cargo, a C/C++ toolchain, CMake and GNU Make. From the repository root, start the server and leave it running.

```sh
make run-server
```

In another terminal, run `curl --fail http://127.0.0.1:8787/v1/server-info` to check the connection. By default, the single-user installation listens on loopback and needs no login. To expose it to other users, follow the [server installation guide](https://getio0909.github.io/memoswish-website/docs/install-server/) and [HTTPS setup guide](https://getio0909.github.io/memoswish-website/docs/https/) (or the in-repo [self-hosting guide (zh-CN)](docs/operations/self-hosted.md)).

For the app, install Flutter 3.47.9 and the build tools for your target. On a Linux desktop with libsecret development headers and a graphical session, run these commands.

```sh
cd apps/mobile
flutter pub get
flutter run -d linux
```

When both programs run on the same machine, enter `http://127.0.0.1:8787` on the connection screen. For Android, see the [website Android guide](https://getio0909.github.io/memoswish-website/docs/android/) or the in-repo [Android build guide (zh-CN)](apps/mobile/docs/ANDROID.md).

## Find your way around

| Path | Contents |
| --- | --- |
| [server/](server/) | Rust workspace, daemon, configuration and database migrations |
| [apps/mobile/](apps/mobile/) | Flutter client and native platform shells |
| [protocol/](protocol/) and [compatibility/](compatibility/) | Wire schemas, examples and frozen regression fixtures |
| [deploy/](deploy/) | Service, reverse proxy and monitoring configuration |
| [test/](test/), [scripts/](scripts/) and [brand/](brand/) | Independent daemon host, development utilities and shared brand metadata |
| [docs/](docs/) | Operator guides, privacy templates and contributor references (mostly zh-CN) |

Run `make help` to see development commands.

## Contributing, support, and security

- Open product [Issues](https://github.com/getio0909/memoswish/issues) or [Discussions](https://github.com/getio0909/memoswish/discussions) in this repository after reading [CONTRIBUTING.md](CONTRIBUTING.md). Until the single public-upstream cutover (OPEN7), code changes land through the single writable upstream rather than direct pull requests here (website-only pull requests are welcome on [`getio0909/memoswish-website`](https://github.com/getio0909/memoswish-website)). Contributions are accepted under Apache-2.0 with voluntary DCO sign-off and no CLA.
- Read [SUPPORT.md](SUPPORT.md) for where to get help and [MAINTAINERS.md](MAINTAINERS.md) for maintenance scope (single-maintainer best-effort support for the latest `1.x` release).
- Participate under the [Code of Conduct](CODE_OF_CONDUCT.md).
- Report security vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## License

Memoswish is licensed under the [Apache License 2.0](LICENSE). Bundled dependencies have their own [third-party notices](THIRD_PARTY_NOTICES.txt). Brand artwork in this repository is under the same license. The license does not grant permission to use the Memoswish name or logo as a trademark (section 6).
