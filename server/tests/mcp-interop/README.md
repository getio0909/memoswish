# MCP interoperability tests

Run from this directory after building the real daemon; `npm test` runs the process-lifecycle regressions before live qualification:

```sh
npm ci --ignore-scripts --include=dev
npm test
```

`MEMOSWISH_INTEROP_BIN` optionally selects the exact candidate binary. The fixture owns temporary SQLite/asset/config directories and daemon processes and removes them at exit. It excludes inherited Memoswish/provider/database configuration. It forces each supported revision separately over stdio and HTTP using the official independent TypeScript client 2.4.0, asserting negotiated revisions, truthful capabilities, schemas, structured results, domain failures and resource/prompt access. Its HTTP OAuth witness performs discovery, registration, browser S256 login/consent, code redemption, refresh, scope challenge, wrong resource and revocation before/after actual SDK calls. Synthetic HTTPS metadata is mapped explicitly to the loopback daemon as a test reverse proxy; production TLS/native callbacks are separate qualification.

On each revision the SDK reauthorizes an existing seven-scope registration with no scope override, checks the consent and token scopes, and connects. A narrower read-only grant checks scope challenges. A separately registered client explicitly requests community:publish and submits a proposal on each supported revision. The fixture approves it with a first-party session, polls the original grant and reads the public snapshot.

Explicitly spawned HTTP/OAuth daemons and Inspector are tracked in the same ownership set. Inspector completion has a 20-second fixture budget; cleanup sends SIGTERM to each owned process group, then SIGKILL after a 2-second grace, with the same bounded grace for close confirmation. Forced termination or failed confirmation fails qualification. Captured output is capped at 64 KiB per process; errors identify the fixture role without dumping raw child output. The process regression includes a deliberately nonterminating child and descendant that ignore SIGTERM. These are test-only budgets, with no new application timer or lease.

Inspector 2.17.0 is pinned for host smoke, using its CLI with the same candidate daemon and isolated data directory. It requires Node `^22.23.4 || ^24.22.1 || >=26.12.1`. It shares the TS SDK and does not count as an additional independent protocol implementation. Use `node node_modules/@modelcontextprotocol/inspector/clients/cli/build/index.js --help` for its pinned CLI entry.
