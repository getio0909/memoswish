import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:memoswish/bootstrap.dart';
import 'package:memoswish/presentation/l10n/app_localizations.dart';
import 'package:memoswish/presentation/layout/main_navigation.dart';
import 'package:memoswish/presentation/layout/paper.dart';
import 'package:memoswish/presentation/theme.dart';

void main() {
  for (final (width, scale) in [(360.0, 1.0), (392.0, .8), (320.0, 2.0), (800.0, 1.0)]) {
    for (final language in ['en', 'zh']) {
      testWidgets('tabs share one letter size: $language, $width wide, text x$scale', (tester) async {
        tester.view
          ..physicalSize = Size(width, 640)
          ..devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        await tester.pumpWidget(
          MaterialApp(
            locale: Locale(language),
            theme: buildMemoswishTheme(brightness: Brightness.light),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            builder: (context, child) => MediaQuery(
              data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(scale)),
              child: child!,
            ),
            home: Scaffold(
              bottomNavigationBar: MainNavigation(selected: MainDestination.study, onSelected: (_) {}),
            ),
          ),
        );
        final tabs = find.byType(NavigationTab);
        final sizes = <double>{};
        for (final tab in tabs.evaluate()) {
          final label = find.descendant(of: find.byWidget(tab.widget), matching: find.byType(RichText));
          // 画出来的高度与排版高度相同，说明没有再被单独缩小。
          expect(tester.getRect(label).height, closeTo(tester.getSize(label).height, .01));
          expect(
            tester.getRect(find.byWidget(tab.widget)).width - tester.getRect(label).width,
            greaterThanOrEqualTo(17.9),
          );
          sizes.add((tab.widget as NavigationTab).fontSize);
        }
        expect(tabs, findsNWidgets(3));
        expect(sizes, hasLength(1));
      });
    }
  }

  testWidgets('the tabs are closed boxes that stay clear of each other and of the screen edges', (tester) async {
    tester.view
      ..physicalSize = const Size(392, 640)
      ..devicePixelRatio = 1
      ..padding = const FakeViewPadding(bottom: 16);
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      MaterialApp(
        theme: buildMemoswishTheme(brightness: Brightness.light),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: Scaffold(
          bottomNavigationBar: MainNavigation(selected: MainDestination.community, onSelected: (_) {}),
        ),
      ),
    );
    final tabs = [for (final tab in find.byType(NavigationTab).evaluate()) tester.getRect(find.byWidget(tab.widget))];
    expect(tabs.first.left, Paper.deskMargin);
    expect(tabs.last.right, closeTo(392 - Paper.deskMargin, .01));
    expect(tabs[2].width, closeTo(tabs[0].width, .01));
    expect(tabs.map((tab) => tab.top).toSet(), hasLength(1));
    expect(tabs.first.height, greaterThanOrEqualTo(48));
    expect(tabs[1].left - tabs[0].right, closeTo(8, .01));
    // 手势条上方还露着桌面。
    expect(tabs.first.bottom, lessThanOrEqualTo(640 - 16 - 4));
    for (final (index, box)
        in tester
            .widgetList<AnimatedContainer>(
              find.descendant(of: find.byType(MainNavigation), matching: find.byType(AnimatedContainer)),
            )
            .indexed) {
      final edge = (box.foregroundDecoration! as BoxDecoration).border! as Border;
      expect(edge.isUniform && edge.top.width > 0, isTrue, reason: 'tab $index is outlined on all four sides');
    }
  });

  test('the phone adds no white film behind a transparent gesture bar', () {
    for (final brightness in Brightness.values) {
      expect(systemBars(brightness).systemNavigationBarColor, Colors.transparent);
      expect(systemBars(brightness).systemNavigationBarContrastEnforced, isFalse);
    }
  });

  testWidgets('the licence list includes the bundled font', (tester) async {
    registerFontLicence();
    final entries = await tester.runAsync(LicenseRegistry.licenses.toList);
    final font = entries!.singleWhere((entry) => entry.packages.contains(paperFont));
    expect(font.paragraphs.map((p) => p.text).join(' '), contains('SIL OPEN FONT LICENSE'));
  });
}
