# -*- coding: utf-8 -*-
"""비회원 홈 피드 모자이크(feedTeaser) 채우기 — 12-04 이전 인증글은 미리보기가 없다.

    python tools/feed_teaser_backfill.py           # 미리보기만(쓰지 않음): 몇 개를 만들지 센다
    python tools/feed_teaser_backfill.py --write --redo   # 이미 있는 것도 다시 만든다(크기 바꿨을 때)
    python tools/feed_teaser_backfill.py --write   # 최근 인증 사진을 40×50 로 줄여 feedTeaser/{같은 id} 에 쓴다

앱(index.html _feedTeaserData)과 같은 방식: 가운데를 4:5 로 잘라 40×50 JPEG(품질 70) data URL.
'나만 보기'(vis=me)·사진 없는 글·신고 누적으로 가려진 글은 건너뛴다. 이미 있으면 건드리지 않는다.
"""
import io, sys, json, base64, urllib.request
from PIL import Image, ImageOps, ImageFilter
sys.path.insert(0, __import__('os').path.dirname(__file__))
from gcloud_oauth import get_token

DB = 'https://firestore.googleapis.com/v1/projects/murpyprototype/databases/(default)/documents'
REPORT_HIDE_AT = 3   # index.html window.REPORT_HIDE_AT 와 같이
TAKE = 60            # 홈에 18칸만 쓰니 최근 것만 넉넉히
WRITE = '--write' in sys.argv
REDO = '--redo' in sys.argv
TOK = get_token()

def api(url, body=None, method=None):
    req = urllib.request.Request(url, json.dumps(body).encode() if body is not None else None,
                                 {'Authorization': 'Bearer ' + TOK, 'Content-Type': 'application/json'}, method=method)
    return json.loads(urllib.request.urlopen(req, timeout=30).read().decode() or '{}')

def teaser(photo_url):
    raw = urllib.request.urlopen(urllib.request.Request(photo_url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=30).read()
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert('RGB')
    im = ImageOps.fit(im, (64, 80), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.8))   # 12-05 대표 "모자이크 말고 흐림" — 가우시안 흐림(운동 장면은 보이고 얼굴은 안 보이는 정도)
    for qv in (55, 45, 35, 25):
        b = io.BytesIO(); im.save(b, 'JPEG', quality=qv)
        t = 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
        if len(t) < 3000: break
    assert len(t) < 3000, len(t)   # 규칙 상한과 같이
    return t

q = {'structuredQuery': {'from': [{'collectionId': 'feed'}], 'orderBy': [{'field': {'fieldPath': 'createdAt'}, 'direction': 'DESCENDING'}], 'limit': TAKE * 2}}
rows = [r['document'] for r in api(DB + ':runQuery', q) if 'document' in r]
made = skipped = 0
PREVIEW = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else ''
tiles = []
for d in rows:
    if made >= TAKE: break
    f = d['fields']; pid = d['name'].rsplit('/', 1)[1]
    sv = lambda k: f.get(k, {}).get('stringValue', '')
    rep = len(f.get('reportedBy', {}).get('arrayValue', {}).get('values', []))
    if sv('vis') == 'me' or not sv('photoURL') or rep >= REPORT_HIDE_AT:
        skipped += 1; continue
    exists = True
    try: api(DB + '/feedTeaser/' + pid)
    except urllib.error.HTTPError as e:
        if e.code != 404: raise
        exists = False
    if exists and not REDO: continue
    try: t = teaser(sv('photoURL'))
    except Exception as e: print('사진 못 받음', pid, e); skipped += 1; continue
    made += 1; tiles.append(t)
    if WRITE:
        body = {'fields': {
            'userId': {'stringValue': sv('userId')}, 't': {'stringValue': t},
            'type': {'stringValue': sv('type') or 'workout'}, 'createdAt': f['createdAt']}}
        if exists: api(DB + '/feedTeaser/' + pid, body, 'PATCH')
        else: api(DB + '/feedTeaser?documentId=' + pid, body, 'POST')
if PREVIEW:   # 모자이크가 실제로 어떻게 보이는지 확인용 HTML(쓰지 않음)
    io.open(PREVIEW, 'w', encoding='utf-8').write('<body style="margin:0;background:#0a0a0a;width:375px"><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:2px">' + ''.join('<div style="aspect-ratio:4/5;background:#111 url(%s) center/cover;image-rendering:pixelated"></div>' % t for t in tiles[:18]) + '</div></body>')
print(('썼음' if WRITE else '만들 예정'), made, '/ 건너뜀', skipped)
