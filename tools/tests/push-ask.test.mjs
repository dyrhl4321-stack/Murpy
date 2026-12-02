// 알림 허용 = 필요한 순간에 묻기 (12-02 대표 승인) — docs/superpowers/specs/2026-12-02-push-ask-moments-design.md
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import assert from 'assert';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');

const line = (html.match(/^window\._pushAskOk = .*;$/m) || [])[0];
assert(line, '_pushAskOk 한 줄 정의가 없다');
const window = {};
eval(line);
const ok = window._pushAskOk;
const T = Date.parse('2026-12-02T12:00:00Z'), D = 864e5;
assert.equal(ok(null, T, 'default'), true, '처음엔 묻는다');
assert.equal(ok({ n: 1, at: T - 2 * D }, T, 'default'), false, '3일 안엔 다시 안 묻는다');
assert.equal(ok({ n: 1, at: T - 3 * D - 1 }, T, 'default'), true, '3일 지나면 다시 묻는다');
assert.equal(ok({ n: 3, at: 0 }, T, 'default'), false, '3번 물었으면 끝');
assert.equal(ok(null, T, 'granted'), false, '이미 허용');
assert.equal(ok(null, T, 'denied'), false, '이미 거부');
assert.equal(ok({ n: 'x', at: 'y' }, T, 'default'), true, '깨진 기록은 처음처럼');

assert(!/_pushBarMaybe/.test(html), '로그인 직후 카드(_pushBarMaybe)가 남아 있다');
assert(!/getItem\('murpy_push_bar_off'\)/.test(html), '영구 꺼짐 키를 아직 읽는다');
for (const r of ['feed', 'like', 'squad', 'chat'])
  assert(new RegExp("_pushAsk\\('" + r + "'").test(html), r + ' 순간에 묻는 호출이 없다');
assert(/window\._storeNudgeShow = function/.test(html), '스토어 시트 함수가 없다');
console.log('push-ask OK');
