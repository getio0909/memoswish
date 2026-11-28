# Independent Flutter host

This standalone Flutter app imports the public `package:memoswish/memoswish.dart` API using a path dependency on the client two directories above. Run `node apps/mobile/example/edition_host/tool/verify.mjs` from the repository root to analyze, test and build the host. Its widget tests start both editions, load the packaged icon and exercise native identity mismatch.
