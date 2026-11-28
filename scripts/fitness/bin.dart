import 'dart:convert';
import 'dart:io';

import 'package:path/path.dart' as p;
import 'package:yaml/yaml.dart';

List<Map<String, dynamic>> pubPackages(
  String directory,
  String ecosystem, {
  Map<String, String> publicPaths = const {},
}) {
  final lock = loadYaml(
    File(p.join(directory, 'pubspec.lock')).readAsStringSync(),
  );
  final configFile = File(p.join(directory, '.dart_tool/package_config.json'));
  final config = jsonDecode(configFile.readAsStringSync()) as Map;
  final roots = {
    for (final package in config['packages'] as List)
      package['name']: configFile.uri.resolve(package['rootUri'] as String),
  };
  final result = <Map<String, dynamic>>[];
  for (final entry in (lock['packages'] as YamlMap).entries) {
    final name = entry.key as String;
    final info = entry.value as YamlMap;
    final source = info['source'];
    if (source != 'hosted' &&
        source != 'sdk' &&
        !(source == 'path' && publicPaths.containsKey(name))) {
      throw StateError('Unsupported pub source for $name: $source');
    }
    final uri = roots[name];
    if (uri == null) throw StateError('Missing package config entry for $name');
    final root = Directory.fromUri(uri);
    if (source == 'path') {
      final expected = publicPaths[name]!;
      final description = info['description'];
      if (description is! YamlMap ||
          root.resolveSymbolicLinksSync() != expected ||
          Directory(p.join(directory, description['path'] as String))
                  .resolveSymbolicLinksSync() !=
              expected) {
        throw StateError('Unpinned public path for $name');
      }
    }
    final manifest = loadYaml(
      File(p.join(root.path, 'pubspec.yaml')).readAsStringSync(),
    );
    if (manifest['name'] != name ||
        (source != 'sdk' &&
            manifest['version'].toString() != info['version'])) {
      throw StateError('Locked/config version mismatch for $name');
    }
    final description = info['description'];
    if (source == 'hosted' &&
        (description is! YamlMap ||
            !RegExp(r'^[a-f0-9]{64}$')
                .hasMatch(description['sha256'].toString()) ||
            description['url'] != 'https://pub.dev')) {
      throw StateError('Invalid hosted source/checksum for $name');
    }
    result.add({
      'ecosystem': ecosystem,
      'name': name,
      'version': info['version'],
      'source': source == 'hosted'
          ? description['url']
          : source == 'path'
          ? 'public-core'
          : 'Flutter SDK',
      'checksum': source == 'hosted' ? description['sha256'] : null,
      'root': root.path,
      if (source == 'sdk')
        'sdkRoot': Directory.fromUri(Uri.parse(config['flutterRoot'] as String))
            .path,
      if (source == 'sdk') 'sdkVersion': config['flutterVersion'],
      'upstream': manifest['repository'] ?? manifest['homepage'],
    });
  }
  return result;
}
