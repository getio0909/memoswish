# Independent daemon host

This independent Cargo workspace depends on the daemon library in the same checkout. From the repository root run `node test/fixtures/daemon-host/verify.mjs`. The test serves a real HTTP extension, checks authentication and drains admitted work during shutdown. A separate compile check verifies that consumers cannot import the private assembly module.
