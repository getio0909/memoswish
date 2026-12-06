import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

export const digest = bytes => createHash('sha256').update(bytes).digest('hex');

export function nonDevClosure(metadata, start) {
  const nodes = new Map(metadata.resolve.nodes.map(n => [n.id, n]));
  const seen = new Set();
  const visit = id => {
    if (seen.has(id)) return;
    seen.add(id);
    assert(nodes.has(id), 'Missing Cargo resolve node');
    for (const dep of nodes.get(id).deps) {
      assert(Array.isArray(dep.dep_kinds) && dep.dep_kinds.length > 0, 'Unknown Cargo dependency kind');
      assert(dep.dep_kinds.every(k => [null, 'normal', 'dev', 'build'].includes(k.kind)), 'Unknown Cargo dependency scope');
      if (dep.dep_kinds.some(k => k.kind !== 'dev')) visit(dep.pkg);
    }
  };
  visit(start);
  return seen;
}

export function validateSbom(bom, metadata, member) {
  assert(bom?.bomFormat === 'CycloneDX' && bom.specVersion === '1.5' && bom.version === 1, 'Unknown SBOM format/version');
  assert.equal(bom.metadata?.component?.['bom-ref'], member, 'SBOM root identity mismatch');
  assert(Array.isArray(bom.components) && bom.components.length > 0 && Array.isArray(bom.dependencies), 'Empty SBOM extraction');
  const expected = nonDevClosure(metadata, member);
  const components = [bom.metadata.component, ...bom.components];
  const actual = new Map();
  for (const component of components) {
    const id = component['bom-ref'];
    const pkg = metadata.packages.find(p => p.id === id);
    assert(pkg && component.name === pkg.name && component.version === pkg.version && typeof component.purl === 'string' && decodeURIComponent(component.purl.split('?')[0]) === `pkg:cargo/${pkg.name}@${pkg.version}`, 'SBOM component identity mismatch');
    assert(!actual.has(id), 'Duplicate/conflicting SBOM identity');
    actual.set(id, component);
  }
  assert.deepEqual([...actual.keys()].sort(), [...expected].sort(), 'SBOM dependency omission or extra component');
  const edges = new Map();
  for (const edge of bom.dependencies) {
    assert(actual.has(edge.ref) && !edges.has(edge.ref) && (edge.dependsOn === undefined || Array.isArray(edge.dependsOn)), 'Unknown/duplicate SBOM dependency');
    edges.set(edge.ref, edge.dependsOn ?? []);
  }
  for (const id of expected) {
    const node = metadata.resolve.nodes.find(n => n.id === id);
    const required = [...new Set(node.deps.filter(d => d.dep_kinds.some(k => k.kind !== 'dev')).map(d => d.pkg))].sort();
    assert.deepEqual([...(edges.get(id) ?? [])].sort(), required, 'SBOM dependency edge mismatch');
  }
  return actual.size;
}
