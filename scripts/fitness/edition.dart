import 'dart:convert';
import 'dart:io';

import 'package:analyzer/dart/analysis/utilities.dart';
import 'package:analyzer/dart/ast/ast.dart';
import 'package:path/path.dart' as p;
import 'package:yaml/yaml.dart';

import 'bin.dart' show pubPackages;

void publicHostDart(String source) {
  final parsed = parseString(content: source);
  void check(String? uri) {
    if (uri == null) throw StateError('Non-literal host directive');
    final parsedUri = Uri.parse(uri);
    if ((parsedUri.scheme == 'package' &&
            parsedUri.pathSegments.firstOrNull == 'learntok') ||
        (parsedUri.scheme == 'package' &&
            parsedUri.path.startsWith('memoswish/') &&
            uri != 'package:memoswish/memoswish.dart') ||
        !['', 'dart', 'package'].contains(parsedUri.scheme) ||
        parsedUri.hasAbsolutePath ||
        p.posix.normalize(parsedUri.path).startsWith('../')) {
      throw StateError('Host must import only the public Memoswish entry');
    }
  }

  for (final directive in parsed.unit.directives) {
    if (directive is UriBasedDirective) check(directive.uri.stringValue);
    if (directive is NamespaceDirective) {
      for (final configuration in directive.configurations) {
        check(configuration.uri.stringValue);
      }
    }
  }
}

Map manifest(String directory) =>
    loadYaml(File(p.join(directory, 'pubspec.yaml')).readAsStringSync()) as Map;

// 依赖来源按描述符检查，不依据包名猜测是否属于商业版。
void publicManifest(
  Map document, {
  bool root = true,
  Map<String, String> publicPaths = const {},
  String? directory,
}) {
  if (root &&
      (document.containsKey('dependency_overrides') ||
          document.containsKey('workspace') ||
          document.containsKey('resolution'))) {
    throw StateError(
      'Pub overrides/workspace resolution are not public policy',
    );
  }
  for (final section in ['dependencies', if (root) 'dev_dependencies']) {
    final entries = document[section];
    if (entries == null) continue;
    if (entries is! Map)
      throw StateError('Invalid Pub dependency declarations');
    for (final entry in entries.entries) {
      final value = entry.value;
      if (value == null || value is String) continue;
      if (value is! Map) throw StateError('Invalid Pub dependency descriptor');
      if (publicPaths.containsKey(entry.key) &&
          value.length == 1 &&
          value['path'] is String &&
          Directory(p.join(directory!, value['path'] as String))
                  .resolveSymbolicLinksSync() ==
              publicPaths[entry.key]) {
        continue;
      }
      if (value.keys.any(
            (key) => !['version', 'hosted', 'sdk'].contains(key),
          ) ||
          (value.containsKey('sdk') && value['sdk'] != 'flutter')) {
        throw StateError('Forbidden Pub dependency source: ${entry.key}');
      }
      if (value.containsKey('hosted')) {
        final hosted = value['hosted'];
        final url = hosted is Map ? hosted['url'] : hosted;
        if (url != 'https://pub.dev') {
          throw StateError('Forbidden Pub hosted source: ${entry.key}');
        }
      }
    }
  }
}

List<Map<String, dynamic>> checkPubEdition(
  String directory, {
  Map? graph,
  String? cache,
  String? core,
  String? flutterSdk,
}) {
  final publicPaths = <String, String>{
    if (core != null) 'memoswish': p.join(core, 'apps/mobile'),
  };
  final document = manifest(directory);
  publicManifest(document, directory: directory, publicPaths: publicPaths);
  if (File(p.join(directory, 'pubspec_overrides.yaml')).existsSync()) {
    throw StateError('Forbidden pubspec_overrides.yaml');
  }
  final packages = pubPackages(directory, 'edition', publicPaths: publicPaths);
  if (packages.isEmpty) throw StateError('Empty Pub lock graph');
  final configFile = File(p.join(directory, '.dart_tool/package_config.json'));
  final config = jsonDecode(configFile.readAsStringSync()) as Map;
  final roots = <String, Uri>{};
  for (final item in config['packages'] as List) {
    final name = item['name'] as String;
    if (roots.containsKey(name)) throw StateError('Duplicate Pub config entry');
    roots[name] = configFile.uri.resolve(item['rootUri'] as String);
  }
  if (roots.length != packages.length + 1 ||
      roots[document['name']] != Directory(directory).absolute.uri) {
    throw StateError('Stale Pub package configuration');
  }
  final cacheRoot = Directory(
    cache ??
        Platform.environment['PUB_CACHE'] ??
        p.join(Platform.environment['HOME']!, '.pub-cache'),
  ).resolveSymbolicLinksSync();
  for (final package in packages) {
    final root = Directory(package['root'] as String);
    final actual = root.resolveSymbolicLinksSync();
    if (package['source'] == 'https://pub.dev') {
      final expected = p.join(
        cacheRoot,
        'hosted/pub.dev',
        '${package['name']}-${package['version']}',
      );
      if (actual != expected) {
        throw StateError('Pub config source mismatch: ${package['name']}');
      }
    } else if (package['source'] != 'public-core') {
      final sdk = Directory(package['sdkRoot'] as String)
          .resolveSymbolicLinksSync();
      final executable = File(Platform.resolvedExecutable)
          .resolveSymbolicLinksSync();
      final expectedSdk =
          flutterSdk ??
          p.normalize(p.join(p.dirname(executable), '../../../..'));
      if (sdk != expectedSdk || !p.isWithin(sdk, actual)) {
        throw StateError('Pub SDK path escape: ${package['name']}');
      }
    }
    if (File(p.join(root.path, 'pubspec_overrides.yaml')).existsSync()) {
      throw StateError('Forbidden transitive Pub overrides');
    }
    publicManifest(manifest(root.path), root: false);
  }
  if (graph == null) {
    final result = Process.runSync(Platform.resolvedExecutable, [
      'pub',
      'deps',
      '--json',
    ], workingDirectory: directory);
    if (result.exitCode != 0) throw StateError('Pub graph resolver failed');
    graph = jsonDecode(result.stdout as String) as Map;
  }
  final nodes = graph['packages'] as List;
  final expected = {
    document['name']: document['version'] ?? '0.0.0',
    for (final package in packages) package['name']: package['version'],
  };
  if (nodes.length != expected.length ||
      nodes.map((node) => node['name']).toSet().length != expected.length) {
    throw StateError('Missing Pub dependency graph');
  }
  for (final node in nodes) {
    if (!expected.containsKey(node['name']) ||
        node['version'] != expected[node['name']] ||
        !(node['dependencies'] as List).every(expected.containsKey)) {
      throw StateError('Stale Pub dependency graph');
    }
  }
  return packages;
}

void main(List<String> args) {
  try {
    if (args.first == '--host') {
      for (final directory in ['lib', 'test']) {
        for (final file
            in Directory(p.join(args[1], directory))
                .listSync(recursive: true)
                .whereType<File>()
                .where((file) => file.path.endsWith('.dart'))) {
          publicHostDart(file.readAsStringSync());
        }
      }
      checkPubEdition(p.absolute(args[1]), core: p.absolute(args[2]));
      stdout.writeln('PASS same-checkout Flutter host dependency boundary');
      return;
    }
    final root = p.absolute(args.single);
    for (final directory in ['apps/mobile', 'scripts/fitness']) {
      checkPubEdition(p.join(root, directory));
    }
    stdout.writeln(
      'PASS public Pub edition declarations, lock/config and graph',
    );
  } catch (error) {
    stderr.writeln('Pub edition check failed: $error');
    exitCode = 1;
  }
}
