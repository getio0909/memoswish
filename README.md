# Memoswish (忆刷)

[简体中文](README.zh-CN.md)

[![Server CI](https://github.com/getio0909/memoswish/actions/workflows/server.yml/badge.svg)](https://github.com/getio0909/memoswish/actions/workflows/server.yml) [![App CI](https://github.com/getio0909/memoswish/actions/workflows/mobile.yml/badge.svg)](https://github.com/getio0909/memoswish/actions/workflows/mobile.yml) [![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

Memoswish is a flashcard app with a swipeable review feed. You can create a deck or import one from Anki, then read or listen to each card. The server schedules reviews based on your feedback. The Flutter app can keep pending feedback on the device until it reconnects. The Rust daemon also exposes an HTTP API and an MCP interface for other clients.

This repository builds both editions. The community app connects to your own server. The commercial flavor adds a hosted connection option and uses its own application ID, callback scheme and local storage. The server runs locally with SQLite and file storage, and you can also configure PostgreSQL, S3-compatible storage and multi-tenant authentication. [Edition guide](docs/design/editions.md)

## Try it locally

Install Rust with Cargo, a C/C++ toolchain, CMake and GNU Make. From the repository root, start the server and leave it running.

```sh
make run-server
```

In another terminal, run `curl --fail http://127.0.0.1:8787/v1/server-info` to check the connection. By default, the single-user installation listens on loopback and needs no login. To expose it to other users, follow the [self-hosting guide](docs/operations/self-hosted.md).

For the app, install Flutter 3.47.9 and the build tools for your target. On a Linux desktop with libsecret development headers and a graphical session, run these commands.

```sh
cd apps/mobile
flutter pub get
flutter run -d linux
```

When both programs run on the same machine, enter `http://127.0.0.1:8787` on the connection screen. For Android, see the [build and installation guide](apps/mobile/docs/ANDROID.md).

## Find your way around

| Path | Contents |
| --- | --- |
| [server/](server/) | Rust workspace, daemon, configuration and database migrations |
| [apps/mobile/](apps/mobile/) | Flutter client, native shells and edition host example |
| [protocol/](protocol/) and [compatibility/](compatibility/) | Wire schemas, examples and frozen regression fixtures |
| [deploy/](deploy/) | Service, reverse proxy and monitoring configuration |
| [test/](test/), [scripts/](scripts/) and [brand/](brand/) | Independent daemon host, development utilities and shared brand metadata |
| [docs/](docs/) | Operator guides, privacy templates and contributor references |

Run `make help` to see development commands. For changes that span the app, server or protocol, start with the [contributor guide](CONTRIBUTING.md).

## Mirrors and releases

The [project website](https://getio0909.github.io/memoswish-website/) introduces Memoswish. The [server mirror](https://github.com/getio0909/memoswish-server) publishes [server releases](https://github.com/getio0909/memoswish-server/releases) and the container image. The [app mirror](https://github.com/getio0909/memoswish-app) tracks the Flutter client.

Both editions use the [Apache License 2.0](LICENSE). Bundled dependencies have their own [third-party notices](THIRD_PARTY_NOTICES.txt).
