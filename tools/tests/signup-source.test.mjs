// 가입 경로·가입 시각 (12-02) — 앱스토어를 거치면 링크 코드가 사라져서 본인에게 묻는다
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import assert from 'assert';
const html = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'index.html'), 'utf8');
for (const v of ['인스타그램', '지인·크루', '당근', '앱스토어 검색', '기타'])
  assert(html.includes(`data-ob="heardFrom" data-val="${v}"`), v + ' 선택지가 없다');
assert(/id="ob-heard" style="display:none/.test(html), '질문은 기본 숨김이어야 한다(처음 가입 때만 보임)');
assert(/heardFrom \|\| userData\.onboardingComplete\) \? 'none' : 'block'/.test(html), '이미 가입한 사람에게도 묻는다');
assert(/_obHeard \? \{ heardFrom: _obHeard \}/.test(html), 'heardFrom 저장이 없다');
assert(/\(_obFirst && !_cp0\.createdAt\) \? \{ createdAt: serverTimestamp\(\) \}/.test(html), '정식 가입 시각 저장이 없다');
console.log('signup-source OK');
