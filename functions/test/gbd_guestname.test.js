// 12-08 근방단 임시계정 실명 → 명부 연결·중복 합치기 판정 — `cd functions && node --test test/gbd_guestname.test.js`
const test = require("node:test");
const assert = require("node:assert/strict");
const { guestNamePlan } = require("../gbdsync_logic.js");

const LIST = [
  { name: "성우", birth: 1995, status: "active", murpyUid: "g1", murpyAlts: [] },
  { name: "황우진", birth: 1993, status: "active", murpyUid: "m1", murpyAlts: [] },
  { name: "김민수", birth: 1990, status: "active" },
  { name: "김민수_2", nickname: "", birth: 1998, status: "active" },
  { name: "박기웅", birth: 1994, status: "removed" },
  { name: "이지은", status: "active" },   // 출생년도 모름
];

test("명부에 있고 옛 임시계정이 걸려 있으면 → 지금 계정으로 잇고 옛 계정은 합친다", () => {
  const accts = [{ uid: "g1", guest: true, realName: "성우", birth: "1995" }, { uid: "g2", guest: true, realName: "성우", birth: "1995" }];
  const p = guestNamePlan(LIST, "성우", 1995, "g3", accts);
  assert.equal(p.act, "link");
  assert.equal(p.gm.name, "성우");
  assert.deepEqual(p.merge.sort(), ["g1", "g2"]);
});

test("명부에 정식 회원 계정이 걸려 있으면 → 로그인 유도, 아무것도 안 합친다", () => {
  const p = guestNamePlan(LIST, "황우진", 1993, "g9", [{ uid: "m1", guest: false }]);
  assert.equal(p.act, "member");
  assert.deepEqual(p.merge, []);
});

test("명부에 없는 신입 → 병아리로 새로 · 같은 실명+출생년도 임시계정만 합친다", () => {
  const accts = [{ uid: "x1", guest: true, realName: "주우진", birth: "1997" }, { uid: "x2", guest: true, realName: "주우진", birth: "1999" },
    { uid: "x3", guest: false, realName: "주우진", birth: "1997" }];
  const p = guestNamePlan(LIST, "주우진", 1997, "me", accts);
  assert.equal(p.act, "create");
  assert.deepEqual(p.merge, ["x1"]);   // 출생년도 다른 x2·정식계정 x3 는 안 합친다
});

test("출생년도가 다르면 같은 사람 아님 · 나간 사람·동명이인은 운영진 손", () => {
  assert.equal(guestNamePlan(LIST, "성우", 1999, "g3", []).act, "ambiguous");   // 명부 성우는 95 — 새로 만들면 문서 이름이 겹친다
  assert.equal(guestNamePlan(LIST, "박기웅", 1994, "g3", []).act, "ambiguous");
  assert.equal(guestNamePlan(LIST, "이지은", 1996, "g3", []).act, "link");      // 명부 쪽 년도 모르면 이름으로
  assert.equal(guestNamePlan(LIST, " 이 지은 ", 1996, "g3", []).gm.name, "이지은");
});

test("이미 지금 계정이 걸려 있으면 합칠 것 없음", () => {
  const p = guestNamePlan(LIST, "성우", 1995, "g1", [{ uid: "g1", guest: true, realName: "성우", birth: "1995" }]);
  assert.equal(p.act, "link");
  assert.deepEqual(p.merge, []);
});
