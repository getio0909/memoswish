import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:memoswish/memoswish.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  const native = MethodChannel('com.memoswish.app/edition');
  const secure = MethodChannel('plugins.it_nomads.com/flutter_secure_storage');
  const preferences = MethodChannel('plugins.flutter.io/shared_preferences');
  const directories = MethodChannel('plugins.flutter.io/path_provider');
  final messenger = TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
  late Directory support;

  test('independent host bundles the package-qualified brand mark', () async {
    final bytes = await rootBundle.load('packages/memoswish/assets/brand/icon.png');
    expect(bytes.buffer.asUint8List().take(8), [137, 80, 78, 71, 13, 10, 26, 10]);
  });

  setUp(() async {
    support = await Directory.systemTemp.createTemp('memoswish-host-support-');
    debugDefaultTargetPlatformOverride = TargetPlatform.android;
    messenger.setMockMethodCallHandler(secure, (_) async => null);
    messenger.setMockMethodCallHandler(preferences, (_) async => <String, Object>{});
    messenger.setMockMethodCallHandler(directories, (_) async => support.path);
  });
  tearDown(() async {
    for (final channel in [native, secure, preferences, directories]) {
      messenger.setMockMethodCallHandler(channel, null);
    }
    debugDefaultTargetPlatformOverride = null;
    await support.delete(recursive: true);
  });

  for (final edition in [EditionConfiguration.community, EditionConfiguration.commercial]) {
    testWidgets('independent host renders public root for ${edition.name}', (tester) async {
      messenger.setMockMethodCallHandler(
        native,
        (_) async => {
          'edition': edition.name,
          'applicationId': edition.applicationId,
          'callbackScheme': edition.callbackScheme,
          'namespace': edition.namespace,
        },
      );
      try {
        // 启动准备使用真实 SQLite IO，须在虚拟异步区之外完成。
        final root = await tester.runAsync(() => prepareMemoswish(edition: edition));
        await tester.pumpWidget(root!);
        await tester.pumpAndSettle();
        expect(find.byType(MaterialApp), findsOneWidget);
      } finally {
        debugDefaultTargetPlatformOverride = null;
      }
    });
  }

  test('independent host rejects native identity mismatch', () async {
    messenger.setMockMethodCallHandler(
      native,
      (_) async => {
        'edition': 'community',
        'applicationId': 'other.host',
        'callbackScheme': 'com.memoswish.app',
        'namespace': '',
      },
    );
    await expectLater(prepareMemoswish(edition: EditionConfiguration.community), throwsStateError);
  });
}
