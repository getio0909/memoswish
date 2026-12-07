CARGO ?= cargo

.DEFAULT_GOAL := help
.PHONY: help server-fmt server-lint server-test server-integration server-check run-server mcp-stdio contracts contracts-check supply-chain-check

help:
	@printf '%s\n' \
	  'check            Run server and mobile checks' \
	  'mobile-check     Format check, analyze, test and bundle the app' \
	  'mobile-android   Build community debug and profile Android APKs' \
	  'e2e-local        Run Flutter tests against this checkout’s daemon' \
	  'edition-check    Exercise the independent Rust and Flutter hosts' \
	  'server-fmt       Format the Rust workspace' \
	  'server-lint      Check formatting and run Clippy' \
	  'server-test      Run the workspace tests using SQLite' \
	  'server-integration  Run ignored tests with PostgreSQL, Redis and espeak-ng' \
	  'server-check     Run lint and tests' \
	  'run-server       Start the local SQLite server with demo data' \
	  'mcp-stdio        Start the MCP server over standard input and output' \
	  'contracts        Regenerate protocol schemas and fixtures' \
	  'contracts-check  Run Rust and Flutter protocol contract tests' \
	  'supply-chain-check  Validate exception expiry and check locked dependencies'

server-fmt:
	cd server && $(CARGO) fmt --all

server-lint:
	cd server && $(CARGO) fmt --all --check
	cd server && $(CARGO) clippy --locked --workspace --all-targets --all-features -- -D warnings

server-test:
	cd server && $(CARGO) test --locked --workspace

# 主套件串行执行；子进程的测试框架须将夹具就绪消息单独输出一行。
server-integration:
	@: "$${MEMOSWISH_TEST_POSTGRES_URL:?Set MEMOSWISH_TEST_POSTGRES_URL}" "$${MEMOSWISH_TEST_REDIS_URL:?Set MEMOSWISH_TEST_REDIS_URL}"
	@for tool in espeak-ng psql pg_dump pg_restore sqlite3 node strip flock; do \
	  command -v "$$tool" >/dev/null || { echo "Missing integration prerequisite: $$tool" >&2; exit 1; }; \
	done
	cd server && RUST_TEST_THREADS=2 $(CARGO) test --locked --workspace --all-features -- --ignored --test-threads=1

server-check: server-lint server-test

run-server:
	cd server && $(CARGO) run --locked -p memoswishd -- serve

mcp-stdio:
	cd server && $(CARGO) run --locked -q -p memoswishd -- mcp-stdio

contracts:
	cd server && MEMOSWISH_BLESS=1 $(CARGO) test --locked -p memoswish-protocol committed_contracts_are_up_to_date

contracts-check:
	cd server && env -u MEMOSWISH_BLESS $(CARGO) test --locked -p memoswish-protocol
	cd apps/mobile && $(FLUTTER) test test/contract

supply-chain-check:
	node scripts/supply-chain-policy.mjs --ledger-only
	cd server && $(CARGO) deny --all-features --locked --config ../deny.toml check advisories bans licenses sources

.PHONY: check mobile-check mobile-android e2e-local edition-check
FLUTTER ?= flutter
DART ?= dart

check: server-check mobile-check

mobile-check:
	cd apps/mobile && $(FLUTTER) pub get
	cd apps/mobile && $(DART) format --output=none --set-exit-if-changed lib test e2e
	cd apps/mobile && $(FLUTTER) analyze
	cd apps/mobile && $(FLUTTER) test
	cd apps/mobile && $(FLUTTER) build bundle

mobile-android:
	cd apps/mobile && $(FLUTTER) pub get
	cd apps/mobile && $(FLUTTER) build apk --debug --flavor community
	cd apps/mobile && $(FLUTTER) build apk --profile --flavor community

e2e-local:
	cd server && $(CARGO) build --locked -p memoswishd
	cd server && ../apps/mobile/tool/live-e2e "$${CARGO_TARGET_DIR:-target}/debug/memoswishd"

edition-check:
	node test/fixtures/daemon-host/verify.mjs
	node apps/mobile/example/edition_host/tool/verify.mjs
