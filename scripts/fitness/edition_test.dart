import 'dart:convert';
import 'dart:io';

import 'package:path/path.dart' as p;

import 'edition.dart';

void rejects(void Function() operation, String label) {
  try {
    operation();
  } catch (_) {
    stdout.writeln('PASS Pub negative fixture: $label');
    return;
  }
  throw StateError('Invalid fixture accepted: $label');
}

void main() {
  final temp = Directory.systemTemp.createTempSync('memoswish-edition-pub-');
  void write(String file, String text) {
    File(p.join(temp.path, file))
      ..createSync(recursive: true)
      ..writeAsStringSync(text);
  }

  final package = p.join(temp.path, 'cache/hosted/pub.dev/foo-1.0.0');
  const document = 'name: public_host\nversion: 1.0.0\n';
  const lock =
      'packages:\n  foo:\n    source: hosted\n    version: "1.0.0"\n    description:\n      url: "https://pub.dev"\n      sha256: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"\n';
  final config = {
    'packages': [
      {'name': 'public_host', 'rootUri': temp.uri.toString()},
      {'name': 'foo', 'rootUri': Directory(package).uri.toString()},
    ],
  };
  final graph = {
    'packages': [
      {
        'name': 'public_host',
        'version': '1.0.0',
        'dependencies': ['foo'],
      },
      {'name': 'foo', 'version': '1.0.0', 'dependencies': <String>[]},
    ],
  };
  void reset() {
    write('pubspec.yaml', '${document}dependencies:\n  foo: ^1.0.0\n');
    write(
      'cache/hosted/pub.dev/foo-1.0.0/pubspec.yaml',
      'name: foo\nversion: 1.0.0\n',
    );
    write('pubspec.lock', lock);
    write('.dart_tool/package_config.json', jsonEncode(config));
  }

  void check({Map? value}) => checkPubEdition(
    temp.path,
    cache: p.join(temp.path, 'cache'),
    graph: value ?? graph,
  );

  try {
    publicHostDart("import 'package:memoswish/memoswish.dart';");
    for (final source in [
      "import 'package:memoswish/bootstrap.dart';",
      r"import 'package:\u006demoswish/bootstrap.dart';",
      r"import 'package:\u006cearntok/bootstrap.dart';",
      "import 'package:memoswish/memoswish.dart' if (dart.library.io) 'package:memoswish/app.dart';",
      "import '../../core/apps/mobile/lib/bootstrap.dart';",
      "import '/tmp/private/lib/app.dart';",
      "import 'sub/../../core/apps/mobile/lib/app.dart';",
      "import 'package:memoswish/%62ootstrap.dart';",
    ]) {
      rejects(() => publicHostDart(source), 'Dart host internal source import');
    }
    reset();
    check();
    stdout.writeln('PASS public Pub lock/config/graph fixture');
    for (final section in ['dependencies', 'dev_dependencies']) {
      for (final descriptor in [
        'path: ../commercial',
        'path: ../public-sibling',
        'git: https://example.invalid/public-looking',
        'hosted: https://example.invalid',
        'sdk: private',
      ]) {
        reset();
        write(
          'pubspec.yaml',
          '$document$section:\n  innocent:\n    $descriptor\n',
        );
        rejects(check, '$section $descriptor');
      }
    }
    for (final key in ['dependency_overrides', 'workspace', 'resolution']) {
      reset();
      write('pubspec.yaml', '$document$key: {}\n');
      rejects(check, key);
    }
    reset();
    write('pubspec_overrides.yaml', 'dependency_overrides: {}\n');
    rejects(check, 'override file');
    File(p.join(temp.path, 'pubspec_overrides.yaml')).deleteSync();
    reset();
    write(
      'cache/hosted/pub.dev/foo-1.0.0/pubspec.yaml',
      'name: foo\nversion: 1.0.0\ndependencies:\n  innocent:\n    path: ../../commercial\n',
    );
    rejects(check, 'transitive concealed path');
    reset();
    write('pubspec.lock', lock.replaceFirst('source: hosted', 'source: git'));
    rejects(check, 'locked Git source');
    reset();
    write(
      'pubspec.lock',
      lock.replaceFirst('https://pub.dev', 'https://example.invalid'),
    );
    rejects(check, 'locked private hosted source');
    reset();
    write(
      'cache/hosted/pub.dev/foo-1.0.0/pubspec.yaml',
      'name: foo\nversion: 2.0.0\n',
    );
    rejects(check, 'stale lock/config version');
    reset();
    File(p.join(temp.path, 'pubspec.lock')).deleteSync();
    rejects(check, 'missing lock');
    reset();
    File(p.join(temp.path, '.dart_tool/package_config.json')).deleteSync();
    rejects(check, 'missing config');
    reset();
    rejects(() => check(value: {'packages': []}), 'missing graph');
    rejects(
      () => check(
        value: {
          'packages': [graph['packages']!.first],
        },
      ),
      'incomplete graph',
    );
    reset();
    final target = p.join(temp.path, 'commercial');
    Directory(package).renameSync(target);
    Link(package).createSync(target);
    rejects(check, 'symlink outside public cache identity');
    Link(package).deleteSync();
    Directory(target).renameSync(package);
    reset();
    write('.dart_tool/package_config.json', jsonEncode({'packages': []}));
    rejects(check, 'stale package configuration');
    reset();
    final fakeSdkConfig = {
      ...config,
      'flutterRoot': Directory(p.join(temp.path, 'cache')).uri.toString(),
      'flutterVersion': 'fixture',
    };
    write('.dart_tool/package_config.json', jsonEncode(fakeSdkConfig));
    write('pubspec.lock', lock.replaceFirst('source: hosted', 'source: sdk'));
    rejects(check, 'package configuration cannot redefine Flutter SDK root');
    reset();
    final core = p.join(temp.path, 'core');
    final corePackage = Directory(p.join(core, 'apps/mobile'));
    write(
      'core/apps/mobile/pubspec.yaml',
      'name: memoswish\nversion: 1.0.0\ndependencies:\n  foo: ^1.0.0\n',
    );
    write(
      'pubspec.yaml',
      '${document}dependencies:\n  memoswish:\n    path: core/apps/mobile\n',
    );
    write(
      'pubspec.lock',
      '${lock}  memoswish:\n    source: path\n    version: "1.0.0"\n    description:\n      path: core/apps/mobile\n      relative: true\n',
    );
    write(
      '.dart_tool/package_config.json',
      jsonEncode({
        'packages': [
          ...config['packages']!,
          {'name': 'memoswish', 'rootUri': corePackage.uri.toString()},
        ],
      }),
    );
    final hostGraph = {
      'packages': [
        ...graph['packages']!,
        {
          'name': 'memoswish',
          'version': '1.0.0',
          'dependencies': ['foo'],
        },
      ],
    };
    void checkHost() => checkPubEdition(
      temp.path,
      cache: p.join(temp.path, 'cache'),
      core: core,
      graph: hostGraph,
    );
    checkHost();
    stdout.writeln('PASS exact pinned public-core path in independent host');
    rejects(check, 'public core cannot use downstream path exception');
    write(
      'pubspec.yaml',
      '${document}dependencies:\n  memoswish:\n    path: commercial\n',
    );
    write('commercial/pubspec.yaml', 'name: memoswish\nversion: 1.0.0\n');
    rejects(
      checkHost,
      'same package name cannot replace pinned public-core path',
    );
  } finally {
    temp.deleteSync(recursive: true);
  }
}
