"""1.2.0 数据升级、回退与新旧协议验证。用法：upgrade.py <旧程序> <新程序> <sqlite|postgres url>"""
import datetime, json, os, pathlib, re, shutil, sqlite3, subprocess, sys, tempfile, time, urllib.error, urllib.request, uuid
old, new, db = sys.argv[1:4]
root = pathlib.Path(tempfile.mkdtemp())
sqlite = db == 'sqlite'
def env(): return {k: v for k, v in os.environ.items() if not k.startswith('MEMOSWISH_') and k != 'DATABASE_URL'} | {'NO_COLOR': '1', 'RUST_LOG': 'info,sqlx=warn'}
class Server:
    def __init__(self, binary, data, url=None, ok=True):
        url = url or (f'sqlite://{data}/memoswish.db?mode=rwc' if sqlite else db)
        cfg = data.parent / (data.name + '.toml')
        cfg.write_text(f'database_url = "{url}"\n[tts]\ndefault_engine = "placeholder"\nauto_detect_espeak = false\n[community]\nenabled = true\nseed_starters = true\n')
        self.log = data.parent / f'{data.name}-{uuid.uuid4().hex[:6]}.log'
        self.p = subprocess.Popen([binary, '--config', str(cfg), '--data-dir', str(data), '--bind', '127.0.0.1:0', 'serve'], stdout=self.log.open('w'), stderr=subprocess.STDOUT, env=env())
        for _ in range(600):
            m = re.search(r'listening.*addr=(127\.0\.0\.1:\d+)', self.log.read_text())
            if self.p.poll() is not None:
                if ok: print(self.log.read_text()); raise SystemExit('server exited')
                self.refused = True; return
            if m:
                self.base = 'http://' + m[1]
                try: urllib.request.urlopen(self.base + '/readyz', timeout=1); break
                except Exception: pass
            time.sleep(.2)
        else: print(self.log.read_text()); raise SystemExit('not ready')
        self.refused = False
    def call(self, method, path, body=None):
        r = urllib.request.Request(self.base + path, method=method, data=None if body is None else json.dumps(body).encode(), headers={'content-type': 'application/json'})
        try:
            with urllib.request.urlopen(r, timeout=20) as f: t = f.read(); return f.status, json.loads(t) if t else None
        except urllib.error.HTTPError as e: return e.code, e.read().decode()
    def get(self, path):
        s, b = self.call('GET', path); assert s == 200, (path, s, b); return b
    def post(self, path, body):
        s, b = self.call('POST', path, body); assert 200 <= s < 300, (path, s, b); return b
    def stop(self): self.p.terminate(); self.p.wait(30)
def now(): return datetime.datetime.now(datetime.timezone.utc).isoformat().replace('+00:00', 'Z')
def answer(s, page, item, forgot=False, delivery=True):
    e = dict(event_id=str(uuid.uuid4()), card_id=item['card']['id'], slot=item['slot'], shown_at=now(), dwell_time_ms=4000, loop_count=1, swipe_velocity=1.0, swipe_direction='next', flipped=True, double_tapped=False, long_pressed=False, muted=False, recall_failed=forgot)
    if delivery: e['delivery_id'] = item['delivery_id']
    ack = s.post('/v1/feedback', dict(session_id=page['session_id'], client_id='c', sent_at=now(), events=[e])); assert ack['accepted'] == 1, ack
data = root / 'data'; data.mkdir()
s = Server(old, data)
print('old', s.get('/v1/server-info')['version'], s.get('/v1/server-info')['protocol_version'])
decks = s.get('/v1/decks'); print('decks', len(decks))
own = [s.post('/v1/content/decks', dict(title=f'Upgrade {i}', description='', language='en')) for i in range(2)]
cards = []
for d in own:
    for n in range(4):
        cards.append(s.post('/v1/content/cards', dict(card=dict(deck_id=d['id'], front=dict(title=f'q{n}'), back=dict(title=f'a{n}')), publish=True)))
pref = s.get('/v1/learning/preferences'); s.post('/v1/learning/preferences', dict(expected_revision=pref['revision'], desired_retention=0.85, new_cards_per_day=50, utc_offset_minutes=0))
page = s.get('/v1/feed?limit=6&request_id=before-upgrade&deck_id=' + own[0]['id'])
for i, item in enumerate(page['items']): answer(s, page, item, forgot=i == 0)
held = s.get('/v1/feed?limit=4&request_id=offline&deck_id=' + own[1]['id'])
s.call('POST', f"/v1/learning/cards/{held['items'][0]['card']['id']}/control", dict(expected_revision=0, action='suspend'))
queue = {i['card']['id'] for i in s.get('/v1/feed?limit=50&request_id=all')['items']}
TABLES = ['decks', 'cards', 'memory_states', 'feedback_events', 'learner_preferences', 'learner_card_controls', 'personal_favorites', 'feed_sessions', 'feed_deliveries']
def state(folder=data, url=db):
    """直接读数据库里的原始行，不经过任何一版服务器。"""
    if sqlite:
        c = sqlite3.connect(folder / 'memoswish.db'); c.row_factory = sqlite3.Row
        return {t: sorted(json.dumps(dict(r), sort_keys=True, default=repr) for r in c.execute(f'SELECT * FROM {t}')) for t in TABLES}
    q = lambda t: subprocess.run(['psql', url, '-qAtc', f'SELECT row_to_json(t) FROM {t} t'], check=True, capture_output=True, text=True).stdout
    return {t: sorted(q(t).splitlines()) for t in TABLES}
def same(now, then):
    for k in then:
        gone, new = [r for r in then[k] if r not in now[k]], [r for r in now[k] if r not in then[k]]
        if gone or new: print('CHANGED', k, len(gone), len(new)); print(' before', gone[0][:900] if gone else None); print(' after ', new[0][:900] if new else None)
    assert now == then, 'stored learning data changed'
before = state(); print({t: len(r) for t, r in before.items()}); assert before['memory_states'] and before['feedback_events']; stats = s.get('/v1/stats'); streak = s.get('/v1/stats/activity')
s.stop()
backup = root / 'backup'
if sqlite: shutil.copytree(data, backup)
else: subprocess.run(['pg_dump', '-Fc', '-f', str(root / 'backup.dump'), db], check=True)
s = Server(new, data)
info = s.get('/v1/server-info'); print('new', info['version'], info['protocol_version'])
same(state(), before)
assert s.get('/v1/stats')['seen_cards'] == stats['seen_cards'] and s.get('/v1/stats')['total_cards'] == stats['total_cards']
assert s.get('/v1/stats/activity')['streak_days'] == streak['streak_days'] == 1
listed = s.get('/v1/learning/decks')['decks']; assert len(listed) == len(decks) + 2 and all(d['in_study_list'] for d in listed), listed
# 旧 App：发出后离线的答案、原回执重放、旧式无 mode 与混排请求
answer(s, held, held['items'][1])
assert s.get('/v1/feed?limit=6&request_id=before-upgrade&deck_id=' + own[0]['id']) == page
s.get(f"/v1/feed?limit=6&session_id={page['session_id']}&cursor={page['next_cursor']}&deck_id={own[0]['id']}")
legacy = s.get('/v1/feed?limit=10&request_id=legacy'); assert legacy['items'] and 'progress' not in legacy
mixed = s.get('/v1/feed?limit=10&include_community=true&request_id=mixed'); assert mixed['items'] and 'progress' not in mixed
# 新 App：升级后队列既不清空也不涌入，忘记的卡片先回来，学完即止
study = s.get('/v1/feed?mode=study&limit=50&request_id=study&deck_id=' + own[0]['id'])
print('study after upgrade', [(i['reason'], i['card']['front']['title']) for i in study['items']], study['progress'])
assert [i['card']['id'] for i in study['items']] == [page['items'][0]['card']['id']]
answer(s, study, study['items'][0])
end = s.get('/v1/feed?mode=study&limit=50&request_id=end&deck_id=' + own[0]['id']); assert not end['items'] and end['progress']['practice'] == 4, end
d = next(d for d in listed if d['deck_id'] == own[1]['id'])
s.post(f"/v1/learning/decks/{d['deck_id']}/control", dict(expected_revision=0, in_study_list=False))
ids = {i['card']['deck_id'] for i in s.get('/v1/feed?mode=study&limit=50&request_id=without')['items']}; assert own[1]['id'] not in ids
s.stop()
# 回退：旧程序拒绝打开升级后的数据，恢复备份后可用
r = Server(old, data, ok=False); print('1.2.0 refuses the upgraded database:', r.refused); assert r.refused
if sqlite: s = Server(old, backup)
else:
    subprocess.run(['psql', db, '-qc', 'CREATE DATABASE restored'], check=True)
    target = db.rsplit('/', 1)[0] + '/restored'
    subprocess.run(['pg_restore', '-d', target, str(root / 'backup.dump')], check=True)
    s = Server(old, data, url=target)
same(state(backup) if sqlite else state(url=target), before); s.stop(); print('restored backup works on 1.2.0'); print('PASS', 'sqlite' if sqlite else 'postgres')
