import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export function api(base, token) {
  return async (endpoint, body, options = {}) => {
    const response = await fetch(`${base.replace(/\/+$/, '')}${endpoint}`, {
      method: body === undefined ? 'GET' : 'POST',
      ...options,
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...options.headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    assert.equal(response.status, options.status ?? 200, `Unexpected status for ${endpoint}`);
    return response.json();
  };
}

export async function firstDeck(base, token) {
  const request = api(base, token);
  const deck = await request('/v1/content/decks', { title: '我的第一组卡', language: 'en' });
  const draft = { deck_id: deck.id, front: { title: 'Hello' }, back: { title: '你好' }, language: 'en' };
  let card = await request('/v1/content/cards', { card: draft });
  assert.equal(card.content.publication, 'draft');
  const before = await request(`/v1/feed?deck_id=${deck.id}`);
  assert(!before.items.some(item => item.card.id === card.id), 'Draft entered learning');
  card = await request(`/v1/content/cards/${card.id}/publication`, { expected_revision: card.revision, publish: true });
  const page = await request(`/v1/feed?deck_id=${deck.id}`);
  const item = page.items.find(item => item.card.id === card.id);
  assert.ok(item, 'Published card missing from delivery');
  const feedback = { session_id: page.session_id, client_id: 'self-hosted-recipe', sent_at: new Date().toISOString(),
    events: [{ event_id: `recipe-${card.id}`, card_id: card.id, slot: item.slot, shown_at: new Date().toISOString(),
      dwell_time_ms: 3000, loop_count: 1, swipe_velocity: 1.2, swipe_direction: 'next', flipped: true,
      double_tapped: false, long_pressed: false, muted: false }] };
  assert.equal((await request('/v1/feedback', feedback)).accepted, 1);
  assert.equal((await request('/v1/feedback', feedback)).duplicates, 1);
  const edit = { ...draft, id: card.id, expected_revision: card.revision, back: { title: '你好，世界' } };
  const edited = await request('/v1/content/cards', { card: edit, publish: true });
  assert.equal(edited.revision, card.revision + 1);
  await request('/v1/content/cards', { card: edit, publish: true }, { status: 409 });
  const pack = await request(`/v1/decks/${deck.id}/export/portable`);
  assert.equal(pack.content.cards.length, 1);
  return { deck, card: edited, pack };
}

export async function mcpClient(base, token, revision) {
  // 复用 P3.12 的锁定依赖图，不建立第二套 npm manifest。
  const { Client, StreamableHTTPClientTransport } = await import('../server/tests/mcp-interop/node_modules/@modelcontextprotocol/client/dist/index.mjs');
  const client = new Client({ name: 'memoswish-self-hosted', version: '1' }, {
    supportedProtocolVersions: [revision], versionNegotiation: { mode: 'legacy' },
  });
  await client.connect(new StreamableHTTPClientTransport(new URL(`${base.replace(/\/+$/, '')}/mcp`), {
    requestInit: { headers: token ? { Authorization: `Bearer ${token}` } : {} },
  }));
  assert.equal(client.getNegotiatedProtocolVersion(), revision);
  return client;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  assert(process.argv.length === 3 || process.argv.length === 4, 'Usage: node scripts/self-hosted-client.mjs BASE_URL [PRIVATE_TOKEN_FILE]');
  const token = process.argv[3] ? fs.readFileSync(process.argv[3], 'utf8').trim() : undefined;
  await firstDeck(process.argv[2], token);
  console.log('PASS first deck: draft, publish, delivery, feedback deduplication, CAS edit, portable export');
}
