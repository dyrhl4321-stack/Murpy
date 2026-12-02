# 알림 허용 = 필요한 순간에 묻기 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 로그인 직후 알림 카드를 없애고, 오운완·매칭 신청·스쿼드·채팅 직후에 사유별 문구로 묻는다(3일 간격·최대 3번).

**Architecture:** index.html 단일 파일. 판정은 순수 함수 `window._pushAskOk`, 표시는 기존 `_pushBarMaybe` 를 `_pushAsk(reason)` 로 바꿔 문구만 갈아 끼운다. 알림 기능 없는 브라우저 탭은 스토어 시트(`_storeNudgeShow`)로 넘긴다.

**Tech Stack:** 바닐라 JS, localStorage, node 정적 테스트(`tools/tests/*.test.mjs`).

**Spec:** docs/superpowers/specs/2026-12-02-push-ask-moments-design.md

## Global Constraints
- 카드 골격·색 그대로(새 모양 금지, 큰 파란 버튼 금지).
- 권한 요청(`enablePush`)은 카드 버튼 탭 안에서만(iOS 제스처 규칙).
- localStorage 키 `murpy_push_ask` = `{n, at}`, 간격 3일(3*864e5), 최대 3번. 옛 `murpy_push_bar_off` 무시.
- 커밋·버전·배포는 대표 "올려" 뒤.

## Review Focus
- localStorage 가 막힌 환경(인앱 브라우저·사생활 모드) → 예외 없이 안 띄우거나 띄우기만, 앱 흐름은 그대로.
- 같은 순간 두 번 호출(스쿼드 만들기+자동 참가) → 카드 1장만.
- 아이폰 앱 1.0 껍데기(다리는 있는데 push-ready 없음) → 카드도 스토어 시트도 안 띄움.
- 이미 허용/거부 → 아무것도 안 띄움.
- 로그아웃 상태 → 안 띄움.

---

### Task 1: 판정 함수 + 순간 호출 + 로그인 호출 제거

**Files:**
- Modify: `index.html` (`_pushBarMaybe` ~26735, 로그인 호출 ~17323, 오운완 성공 ~33405, `sendLike` 미성사 분기 ~25985, `joinSquad` 성공 ~43350, 스쿼드 생성 성공 ~42554, 채팅 전송 ~35360, 스토어 시트 ~22318)
- Test: `tools/tests/push-ask.test.mjs`

**Interfaces:**
- Produces: `window._pushAskOk(rec: {n,at}|null, now: number, perm: 'default'|'granted'|'denied') -> boolean` (순수, 한 줄 정의로 소스에서 뽑아 eval 가능하게)
- Produces: `window._pushAsk(reason: 'feed'|'like'|'squad'|'chat', delayMs?: number) -> void`
- Produces: `window._storeNudgeShow(title?: string, sub?: string, force?: boolean) -> void` (기존 snTry 본문을 함수로; 3.5초 자동 호출은 그대로 유지)

- [ ] **Step 1: Write the failing test** `tools/tests/push-ask.test.mjs`
  - 소스에서 `window._pushAskOk = ...;` 줄을 정규식으로 뽑아 eval.
  - `ok(null, T, 'default') === true`; `ok({n:1,at:T-2*864e5}, T, 'default') === false`; `ok({n:1,at:T-3*864e5-1}, T, 'default') === true`; `ok({n:3,at:0}, T, 'default') === false`; `ok(null, T, 'granted') === false`; `ok(null, T, 'denied') === false`.
  - 정적: 로그인 흐름에 `_pushBarMaybe` 호출이 없다; `_pushAsk('feed'`·`'like'`·`'squad'`·`'chat'` 호출이 각각 있다; `murpy_push_bar_off` 를 읽는 곳이 없다.
- [ ] **Step 2: Run** `node tools/tests/push-ask.test.mjs` → FAIL(`_pushAskOk` 없음)
- [ ] **Step 3: Implement** — 위 Interfaces 대로. `_pushAsk`: 로그인·능력 확인 → 능력 없음+브라우저 탭(standalone 아님, 껍데기 아님)이면 `_storeNudgeShow('앱에서는 알림이 와요', 사유문구)` → 능력 있으면 `_pushAskOk` 통과 시 기록 후 카드. 카드가 이미 있으면 무시. 오운완은 `murpyFirstGuide` 회차면 건너뛰고 아니면 3200ms.
- [ ] **Step 4: Run** `node tools/tests/push-ask.test.mjs` + `node tools/all-scripts-syntax-check.mjs` + 기존 `tools/tests/*.test.mjs` → 전부 PASS
- [ ] **Step 5: 미리보기 확인** 로컬 서버에서 카드 문구·닫기·3일 쉼 동작(localStorage 조작) 스크린샷. 커밋은 "올려" 뒤.
