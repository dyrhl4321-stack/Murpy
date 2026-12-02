// 12-02 기존회원 칩 규칙 검사. 실행: firebase emulators:exec --only firestore --project demo-murpyface "node tools/tests/squad-regular-1202.emulator.mjs"
// 11-24 보안 점검(바이브코딩 해킹 14가지) 규칙 검사. Local demo emulator only — 운영 서버·키를 받지 않는다.
// 실행: firebase emulators:exec --only firestore --project demo-murpyface "node tools/tests/security-1124-rules.emulator.mjs"
//       (firestore 에뮬레이터 포트 8793 — 다른 *.emulator.mjs 와 같다)
import assert from 'node:assert/strict';
const project = 'demo-murpyface', prefix = `projects/${project}/databases/(default)/documents`, root = `http://127.0.0.1:8793/v1/${prefix}`;
const ADMIN = 'dyrhl4321@gmail.com';
const enc = v => v === null ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : Number.isInteger(v) ? { integerValue: String(v) }
  : typeof v === 'number' ? { doubleValue: v } : typeof v === 'string' ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } }
  : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } };
function jwt(uid, extra) {
  const now = Math.floor(Date.now() / 1000), part = v => Buffer.from(JSON.stringify(v)).toString('base64url');
  return part({ alg: 'none', typ: 'JWT' }) + '.' + part(Object.assign({ sub: uid, user_id: uid, aud: project, iss: `https://securetoken.google.com/${project}`,
    iat: now, exp: now + 3600, firebase: { sign_in_provider: 'custom' } }, extra || {})) + '.';
}
const tok = u => u === 'owner' ? 'owner' : u === 'admin' ? jwt('adminUid', { email: ADMIN, email_verified: true })
  : u === 'fakeadmin' ? jwt('fakeUid', { email: ADMIN, email_verified: false }) : jwt(u);
const H = u => ({ 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok(u) });
let checks = 0;
async function put(path, data, user = 'owner', code = 200) {
  const r = await fetch(root + ':commit', { method: 'POST', headers: H(user), body: JSON.stringify({ writes: [{ update: { name: `${prefix}/${path}`, fields: enc(data).mapValue.fields } }] }) });
  assert.equal(r.status, code, `put ${path} as ${user}: ` + await r.text()); checks++;
}
async function patch(path, data, user, code) {
  const r = await fetch(root + ':commit', { method: 'POST', headers: H(user), body: JSON.stringify({ writes: [{ update: { name: `${prefix}/${path}`, fields: enc(data).mapValue.fields },
    updateMask: { fieldPaths: Object.keys(data) }, currentDocument: { exists: true } }] }) });
  assert.equal(r.status, code, `patch ${path} as ${user}: ` + await r.text()); checks++;
}
async function create(path, data, user, code) {
  const r = await fetch(root + ':commit', { method: 'POST', headers: H(user), body: JSON.stringify({ writes: [{ update: { name: `${prefix}/${path}`, fields: enc(data).mapValue.fields },
    currentDocument: { exists: false } }] }) });
  assert.equal(r.status, code, `create ${path} as ${user}: ` + await r.text()); checks++;
}
async function get(path, user, code) {
  const r = await fetch(root + '/' + path, { headers: H(user) });
  assert.equal(r.status, code, `get ${path} as ${user}: ` + await r.text()); checks++;
}
async function q(coll, filters, user, code) {
  const where = !filters.length ? undefined : filters.length === 1 ? filters[0] : { compositeFilter: { op: 'AND', filters } };
  const r = await fetch(root + ':runQuery', { method: 'POST', headers: H(user), body: JSON.stringify({ structuredQuery: Object.assign({ from: [{ collectionId: coll }] }, where ? { where } : {}) }) });
  assert.equal(r.status, code, `query ${coll} ${JSON.stringify(filters)} as ${user}: ` + await r.text()); checks++;
}

// 12-02 기존회원(regular) — 본인은 못 켜고, 스쿼드장·운영진만 켠다
const S='squads/rg1';
await put(S,{hostUid:'host',title:'t',memberUids:['host','me','stf'],capacity:5});
await put(S+'/members/stf',{status:'accepted',staff:true,paid:false});
await put(S+'/members/me',{status:'accepted',paid:false});
await patch(S+'/members/me',{regular:true},'me',403);          // 본인 셀프 기존회원 금지
await patch(S+'/members/me',{regular:true},'host',200);        // 스쿼드장
await patch(S+'/members/me',{regular:false,paid:true},'stf',200); // 운영진
await patch(S+'/members/me',{regular:'x'},'stf',403);          // 불리언만
await create(S+'/members/new',{status:'accepted',regular:true},'new',403);  // 참가하며 셀프 기존회원 금지
await create(S+'/members/new2',{status:'accepted',paid:false,regular:false},'new2',200);
console.log('regular rules OK', checks);
