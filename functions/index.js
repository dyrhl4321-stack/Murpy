// notifications 컬렉션에 새 문서가 생기면, 받는 사람(toUid)의 기기로 FCM 푸시 전송
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");
const { getDatabase } = require("firebase-admin/database");
const { onValueCreated } = require("firebase-functions/v2/database");

initializeApp();
const PT = require("./pushtokens.js");

// ─────────────────────────────────────────────────────────────────────────────
// 알림 문구
//
// ★타입이 여기 없으면 "머피 / 새 알림이 있어요" 라는 밋밋한 기본값으로 떨어진다.
//   실제로 room_visit·poke·squad_invite 가 빠져 있어서 그렇게 떴다(대표 8-14).
//   **앱에 새 알림 타입을 추가하면 여기에도 반드시 한 줄 추가할 것.**
//
// ★푸시 알림은 OS 가 그리는 영역이라 우리 SVG 아이콘을 못 쓴다.
//   그래서 여기서만 이모지를 허용한다(앱 UI 의 이모지 금지 규칙과 별개, 대표 8-14 승인).
//
// 쓸 수 있는 값: n.fromNickname / n.postText / n.text
// ─────────────────────────────────────────────────────────────────────────────
const cut = (s, n) => {
  const t = String(s || "").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n) + "…" : t;
};

function compose(n) {
  const who = n.fromNickname || "누군가";
  const post = cut(n.postText, 18);

  switch (n.type) {
    // ── 매칭 ────────────────────────────────────────────────
    case "match":
      return { title: "🎉 매칭 성공!",
               body: `${who}님과 연결됐어요. 첫 마디를 건네볼까요?` };

    case "bamboo_match_request":
      return { title: "💚 매칭을 원해요",
               body: "대숲에서 만난 그분이 매칭을 신청했어요" };

    case "bamboo_match_accept":
      return { title: "🎉 매칭 성공!",
               body: `${who}님이 수락했어요. 이제 프로필이 보여요` };

    // ── 피드 ────────────────────────────────────────────────
    case "feed_like":
      return { title: `❤️ ${who}님이 좋아해요`,
               body: "오늘의 운동 인증에 마음을 남겼어요" };

    case "feed_comment":
      return { title: `💬 ${who}님의 댓글`,
               body: cut(n.commentText || n.text, 40) || "내 인증글에 댓글이 달렸어요" };

    // ── 대나무숲 ─────────────────────────────────────────────
    case "bamboo_request":
      return { title: "🎋 저에요!",
               body: post ? `"${post}" 글에 신청이 왔어요`
                          : "내 대숲 글에 누군가 손을 들었어요" };

    case "bamboo_comment":
      return { title: "🎋 익명 댓글",
               body: "내 대숲 글에 조용히 답이 달렸어요" };

    // ── 대화 ────────────────────────────────────────────────
    case "chat":
      return { title: who, body: cut(n.text, 50) || "메시지를 보냈어요" };

    // ── 머피월드 ─────────────────────────────────────────────
    case "room_visit":
      return { title: "🏠 손님이 다녀갔어요",
               body: `${who}님이 내 방에 발자국을 남겼어요` };

    case "poke":
      return { title: "👋 콕!",
               body: `${who}님이 나를 콕 찔렀어요` };

    case "room_knock":
      return { title: "🚪 똑똑, 노크가 왔어요",
               body: `${who}님이 내 머피룸 앞에 와 있어요` };

    case "room_invite":
      return { title: "🔑 문이 열렸어요",
               body: `${who}님이 머피룸으로 초대했어요. 지금 들어가볼까요?` };

    // ── 그림 경매 (2026-08-26) ──────────────────────────────
    // ★재입찰은 문서를 덮어쓰므로 onDocumentCreated 가 안 뛴다 = 푸시가 안 간다.
    //   **한 사람의 첫 입찰에만** 알림이 간다. 값 경쟁은 앱 화면에서 본다.
    // ★잠금화면에서는 제목 한 줄만 읽힌다 — **누가·얼마**를 제목에 넣는다.
    //   본문은 '그래서 뭘 하면 되는지' 한 마디로 끝낸다(대표 8-27: 경매 푸시 멘트 커마).
    case "art_bid":
      return { title: `🔨 ${who}님이 ${Number(n.amount || 0).toLocaleString()}머피를 불렀어요`,
               body: "내 그림 경매 · 눌러서 낙찰하거나 더 기다릴 수 있어요" };

    case "art_won":
      return { title: `🖼 ${Number(n.amount || 0).toLocaleString()}머피에 낙찰됐어요`,
               body: `${who}님의 그림이에요 · 앱을 열면 바로 가져갈 수 있어요` };

    case "art_sold":
      // 같이 그린 그림은 **판 사람과 나머지의 몫이 다르다.** 같은 문구를 쓰면
      // "내가 판 적 없는데?" 가 된다 — seller 로 갈라서 말한다.
      return (n.seller && n.toUid && n.seller === n.toUid)
        ? { title: `🪙 그림이 팔렸어요 · ${Number(n.amount || 0).toLocaleString()}머피`,
            body: `${who}님이 가져갔어요 · 머피가 들어왔어요` }
        : { title: `🪙 같이 그린 그림이 팔렸어요 · ${Number(n.amount || 0).toLocaleString()}머피`,
            body: `${who}님이 가져갔어요 · 내 몫이 들어왔어요` };

    // ── 스쿼드 ──────────────────────────────────────────────
    case "squad_invite":
      return { title: "⚡ 같이 하실래요?",
               body: post ? `${who}님이 "${post}"에 초대했어요`
                          : `${who}님이 스쿼드에 초대했어요` };

    case "squad_apply":
    case "crew_apply":
      return { title: "🙋 참가 신청",
               body: post ? `${who}님이 "${post}"에 신청했어요`
                          : `${who}님이 참가를 신청했어요` };

    case "crew_approved":
      return { title: "✅ 승인됐어요",
               body: post ? `"${post}" 참가가 확정됐어요. 이제 만나러 가요`
                          : "참가 신청이 승인됐어요" };

    // ── 머피 지급 ────────────────────────────────────────────
    // ★대표 8-14: "관리자 머피 선물이 아직 기본 문구로 뜬다."
    //   여기에 분기가 없어서 아래 default 로 떨어지고 있었다.
    case "murpy_gift": {
      const amt = Number(n.amount || 0).toLocaleString();
      return { title: "머피가 도착했어요",
               body: `관리자가 ${amt} 머피 선물을 보냈어요` };
    }
    // ── 얼굴 커스터마이징 이용권 지급 (2026-09-06, 지급창 종류 선택) ──
    case "face_done":
      return { title: "내 캐릭터가 도착했어요", body: "얼굴 커스터마이징이 끝났어요 · 캐릭터 목록에서 착용해보세요" };
    case "face_failed":
      return { title: "얼굴 커스터마이징 실패", body: "만들기에 실패했어요 · 만들기 횟수는 돌려드렸어요" };
    case "face_ticket": {
      const k = Math.max(1, Number(n.amount || 1));
      return { title: "얼굴 커스터마이징 이용권을 받았어요",
               body: `내 얼굴로 캐릭터를 만들 수 있어요 · ${k}회` };
    }

    // ── 리텐션 (2026-08-30, functions/retention.js) ─────────────────────
    //   ★쪼아대는 톤은 대표·송정현 형님이 원한 것("제정신이냐" 류). 선은 '친구가 놀리는 말'까지.
    case "friend_workout":
      return { title: `🔥 ${who}님이 방금 운동했어요`,
               body: post ? `"${post}" · 누워 계신 건 아니죠?` : "오늘 몫을 채웠어요 · 누워 계신 건 아니죠?" };

    case "bamboo_nearby":
      return { title: `🎋 ${n.text || "우리 동네"} 대숲에 새 글`,
               body: post ? `"${post}"` : "동네 사람이 뭔가 털어놨어요" };

    case "gym_now":
      return { title: `🏋️ ${n.text || "내 헬스장"}에 ${who}님 도착`,
               body: "지금 가면 아는 얼굴이 있어요" };

    // ── 오픈월드 (9-09) — 아는 사람이 공원에 들어오면 ──
    case "park_friend":
      return { title: `🌳 ${who}님이 ${n.text || "공원"}에 있어요`,
               body: "지금 머피월드에 들어가면 같이 놀 수 있어요" };

    case "squad_again":
      return { title: `⚡ ${who}님이 또 열었어요`,
               body: post ? `"${post}" · 지난번 멤버 소집 중, 빠지면 서운해요` : "지난번 멤버 소집 중 · 빠지면 서운해요" };

    case "squad_nearby":
      return { title: `📍 ${n.text || "내 헬스장"}에서 스쿼드`,
               body: post ? `"${post}" · ${who}님이 열었어요` : `${who}님이 근처에서 스쿼드를 열었어요` };

    case "squad_host_again":
      return { title: `🔁 다음 ${post || "스쿼드"} 열까요?`,
               body: "지난 멤버들에게 알림이 가요 · 누르면 그대로 세팅돼요" };

    // ── 크루 (10-19) ─────────────────────────────────────────
    case "crew_challenge_done":
      return n.admin
        ? { title: `🏁 ${n.text || "크루"} 챌린지 달성`, body: "크루 페이지에서 결과를 확인해 보세요" }   // PT 혜택은 앱에 안 쓴다(대표 10-19: 인스타·DM 에서만)
        : n.solo
          ? { title: `🎯 내 목표 달성! ${n.text || "크루"} 챌린지`, body: `${Number(n.amount || 0)}머피 받았어요` }
          : { title: `🏁 ${n.text || "우리 크루"} 챌린지 달성!`, body: `다 같이 해냈어요 · ${Number(n.amount || 0)}머피 받았어요` };

    case "crew_milestone":
      return { title: `🏅 크루 칭호 "${n.text || "크루"}"`, body: "크루 누적 기록이 새 단계를 넘었어요" };

    // ★10-22 러닝 신고(크루장·운영진에게) · 운영진 임명
    case "crew_run_report":
      return { title: `${n.text || "크루"} 러닝 기록 신고`, body: "크루원이 기록을 신고했어요 · 크루 화면에서 확인하고 뺄 수 있어요" };

    // ★10-22 크루 승인제 — 관리자에게 승인 요청, 만든 사람(크루장)에게 결과
    case "crew_review_req":
      return { title: n.close ? `크루 닫기 신청 · ${n.text || ""}` : `새 크루 승인 요청 · ${n.text || ""}`, body: "관리자 › 크루 관리에서 확인해 주세요" };

    case "crew_reviewed":
      return n.kind === "close"
        ? { title: `${n.text || "크루"} 닫기 ${n.ok ? "승인" : "반려"}`, body: n.ok ? "크루가 닫혔어요 · 기록은 그대로 남아요" : (n.reason || "크루장에게 사유를 알려 드렸어요") }
        : { title: `${n.text || "크루"} ${n.ok ? "승인됐어요" : "반려됐어요"}`, body: n.ok ? "이제 초대 링크로 크루원을 모을 수 있어요" : (n.reason || "다시 신청할 수 있어요") };

    case "crew_staff":
      return { title: `${n.text || "크루"} 운영진`, body: n.amount ? "운영진으로 임명됐어요" : "운영진에서 해제됐어요" };

    case "nag": {
      const d = Number(n.amount || 7);
      return { title: `⏰ 마지막 운동이 ${d}일 전이에요`,
               body: "근손실은 알림을 안 보내요. 그래서 저희가 보냅니다" };
    }

    default:
      return { title: "머피", body: "새 소식이 도착했어요" };
  }
}

// 알림 종류별로 눌렀을 때 열릴 주소. 앱(index.html)이 ?n= 을 읽어 화면을 고른다.
function linkFor(n) {
  const q = new URLSearchParams();
  if (n.type) q.set("n", String(n.type));
  if (n.fromUid) q.set("f", String(n.fromUid));
  if (n.postId) q.set("p", String(n.postId));
  const sid = n.squadId || n.crewId;
  if (sid) q.set("sq", String(sid));
  if (n.centerId) q.set("c", String(n.centerId));
  if (n.field) q.set("go", String(n.field));   // 9-09 오픈월드 맵으로 바로(park/walk/outgym)
  const qs = q.toString();
  return "https://murpy.app/" + (qs ? "?" + qs : "");
}

exports.sendNotifPush = onDocumentCreated("notifications/{id}", async (event) => {
  const n = event.data && event.data.data();
  if (!n || !n.toUid) return;

  // ★11-02 토큰은 users/{uid}/private/push 로 옮겼다(공개 문서에서 빼기). 옮기는 동안 옛 칸 fcmTokens 도 같이 본다 — pushtokens.js
  const { tokens: rawTokens } = await PT.readTokens(n.toUid);
  if (!rawTokens.length) return;

  // ★★같은 기기의 토큰이 여러 개면 **그 폰만 여러 번 울린다** (대표 9-02: "푸시가 두 개씩").
  //   FCM 웹 토큰은 `기기식별자:인증부분` 구조라, ':' 앞이 같으면 **같은 브라우저 설치**다.
  //   앱이 arrayUnion 으로 더하기만 해 온 탓에 이미 쌓인 계정이 있다(진단: 같은 기기 토큰 2개).
  //   앱 쪽도 고쳤지만, **이미 쌓인 사람은 앱을 고쳐도 배열이 저절로 줄지 않는다.**
  //   그래서 보내기 직전에 기기당 하나만 남긴다. 남기는 것은 **가장 나중에 등록된 것**이다
  //   (arrayUnion 은 뒤에 붙이므로 배열 뒤쪽이 최신).
  //   혹시 그게 죽어 있으면 아래 '만료/무효 토큰 정리'가 지우고, 다음 발송 때 남은 것이 쓰인다.
  const byDevice = new Map();
  for (const t of rawTokens) byDevice.set(String(t).split(":")[0], t);
  const tokens = Array.from(byDevice.values());
  if (tokens.length !== rawTokens.length) {
    console.log(`같은 기기 중복 토큰 ${rawTokens.length - tokens.length}개 제외 (uid=${n.toUid})`);
  }

  const { title, body } = compose(n);

  const message = {
    tokens,
    // ★★data-only 로 보냈다가 **알림이 아예 안 떴다**(대표 8-14: "푸시알람 왜 갑자기 안 뜨냐").
    //   표시를 서비스워커에 맡기려 했는데, 폰에 아직 옛 서비스워커가 남아 있거나
    //   data-only 를 안 그려주는 브라우저가 있으면 **하나도 안 뜬다.**
    //   안 뜨는 것은 두 번 뜨는 것보다 훨씬 나쁘다 — 되돌린다.
    //   → notification 을 다시 보내 **브라우저가 확실히 하나 띄우게** 하고,
    //     중복은 서비스워커 쪽 가드(payload.notification 이 있으면 안 띄움)로 막는다.
    // ★★postId·squadId 도 같이 실어 보낸다 — 앱이 켜져 있을 때 쓰고, 이동은 아래 link 가 한다.
    data: {
      type: String(n.type || ""),
      fromNickname: String(n.fromNickname || ""),
      fromUid: String(n.fromUid || ""),
      fromPhoto: String(n.fromPhoto || ""),
      postId: String(n.postId || ""),
      squadId: String(n.squadId || n.crewId || ""),
      // ★10-12 아이폰 앱은 주소로 열리지 않는다 — 껍데기가 누른 알림의 data 를 웹에 넘기고, 웹이 이 link 의 ?n= 으로 길을 찾는다.
      link: linkFor(n),
      title,
      body,
    },
    notification: { title, body },
    // 아이폰 앱(APNs): 소리를 명시하지 않으면 무음으로 온다.
    apns: { payload: { aps: { sound: "default" } } },
    webpush: {
      headers: { Urgency: "high" },
      notification: {
        // ★버전을 붙인다 — 안 붙이면 FCM·브라우저가 **글씨 있던 옛 로고**를 계속 쓴다
        //   (대표 8-14: "푸시 로고도 murpy 글씨 제거된 앱아이콘 버전으로").
        //   icon = 알림에 크게 뜨는 그림 / badge = 상태표시줄의 작은 실루엣. 아이콘 고치면 이 숫자도 올릴 것.
        icon: "https://murpy.app/icon-192.png?v=595",
        badge: "https://murpy.app/badge-72.png?v=595",
        tag: String(n.type || "murpy"),
        renotify: true,
      },
      // ★★푸시를 누르면 **그 알림이 가리키는 곳**으로 (대표 8-14: "탭하면 항상 홈이다").
      //   예전엔 전부 murpy.app/ 였다. 앱이 ?n=<종류> 를 읽어 해당 화면으로 보낸다.
      fcmOptions: { link: linkFor(n) },
    },
  };

  const res = await getMessaging().sendEachForMulticast(message);
  // ★결과를 남긴다 — 8-14에 "알림이 안 뜬다"를 진단할 때 로그가 비어서 추측만 했다.
  console.log(`push type=${n.type} to=${n.toUid} tokens=${tokens.length} ok=${res.successCount} fail=${res.failureCount}`);
  res.responses.forEach((r, i) => {
    if (!r.success) console.warn(`  실패 ${i}: ${r.error && r.error.code} ${r.error && r.error.message}`);
  });

  // 만료/무효 토큰 정리
  const invalid = [];
  res.responses.forEach((r, i) => {
    if (!r.success) {
      const code = r.error && r.error.code;
      if (code === "messaging/registration-token-not-registered" ||
          code === "messaging/invalid-registration-token") {
        invalid.push(tokens[i]);
      }
    }
  });
  if (invalid.length) await PT.removeTokens(n.toUid, invalid);   // 두 곳 다 지우고, 남은 게 없으면 pushOn 끔
});

// ─────────────────────────────────────────────────────────────────────────────
// ★8-29 경매 대금 정산 (보안 C3). 예전엔 산 사람 폰이 자기 잔액을 빼고, 판 사람 폰이 art_sold 알림을 읽어
//   자기 잔액을 더했다 → 아무나 자기 앞으로 art_sold 알림을 만들면 머피가 생겼다.
//   이제 서버가 한 트랜잭션에서 산 사람(fromUid) 에게서 gross 를 빼고 받는 사람(toUid) 에게 amount 를 준다.
//   한 구매는 참여자 수만큼 알림이 생기므로(각자 몫), **빼는 것은 seller 가 적힌 문서 하나에서만** 한다.
//   앱 쪽 스위치 = index.html `window.SERVER_SETTLE` (true 로 켜야 앱이 자기 잔액을 안 뺀다).
// ─────────────────────────────────────────────────────────────────────────────
exports.settleArtSold = onDocumentCreated("notifications/{id}", async (event) => {
  const snap = event.data; if (!snap) return;
  const n = snap.data() || {};
  if (n.type !== "art_sold" || n.paid === true) return;
  const buyer = n.fromUid, to = n.toUid;
  const amount = Number(n.amount) | 0, gross = Number(n.gross) | 0;
  if (!buyer || !to || amount <= 0 || amount > 1000 || gross < amount) {
    await snap.ref.set({ paid: false, failed: "bad_fields" }, { merge: true }); return;
  }
  const db = getFirestore();
  const chargeBuyer = !!n.seller;   // seller 가 적힌 문서 = 판 사람 몫 = 이 구매의 대표 문서
  try {
    await db.runTransaction(async (tx) => {
      const bRef = db.collection("users").doc(buyer), tRef = db.collection("users").doc(to);
      const bSnap = await tx.get(bRef);
      const bal = (bSnap.exists && typeof bSnap.data().credits === "number") ? bSnap.data().credits : 0;
      if (chargeBuyer) {
        if (bal < gross) throw new Error("insufficient");
        tx.update(bRef, { credits: bal - gross });
      }
      // 자기한테 보낸 문서(가짜 정산)라도 빼고 더하는 구조라 이득이 없다(수수료만큼 손해)
      tx.set(tRef, { credits: FieldValue.increment(amount) }, { merge: true });
      tx.set(snap.ref, { paid: true, settledAt: FieldValue.serverTimestamp(), settledBy: "server" }, { merge: true });
    });
  } catch (e) {
    await snap.ref.set({ paid: false, failed: String(e.message || e) }, { merge: true });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// ★8-29 머피 적립 서버 판정 — **그림자 모드** (보안 C2 준비).
//   지금은 각자 폰이 자기 잔액을 올린다(규칙은 1회 +1000 만 막음 → 반복하면 뚫림).
//   1단계(지금): 앱이 적립할 때마다 여기로 {reason, amount, key} 를 보내고, 서버는 **기록만** 하면서
//     자기 기준(사유별 하루 상한)으로 "허용했을 값"을 같이 적는다 → ledger/{자동id}.
//     며칠 뒤 claimed 와 allowed 가 맞으면 2단계로: 규칙에서 클라이언트 credits 증가를 막고 여기서 직접 올린다.
//   ★상한표는 index.html 의 CREDIT_* 와 같은 뜻이어야 한다. 값을 바꾸면 양쪽을 같이.
// ─────────────────────────────────────────────────────────────────────────────
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const EARN_LIVE = true;   // 8-31 C2: false 로 내리면 그림자(기록만)로 돌아간다
const EARN_CAPS = {
  daily:        { max: 10,   perDay: 1 },     // 하루 첫 인증 5 + 7일 연속 5
  birthday:     { max: 55,   perDay: 1 },
  welcome:      { max: 30,   perDay: 1 },
  first_post:   { max: 500,  perDay: 1 },     // 창립 선물 500 / 출시 후 100
  visit:        { max: 2,    perDay: 2 },   // 8-30 방 구경 1→2
  like:         { max: 1,    perDay: 2 },
  checkin:      { max: 5,    perDay: 3 },     // 체크인 2 + 처음 센터 3
  dogam:        { max: 400,  perDay: 1 },     // 도장 랠리 50+100+250 (9-02 인상 — 앱 DOGAM_TIERS 와 함께 움직인다)
  squad_host:   { max: 10,   perDay: 3 },
  squad_attend: { max: 2,    perDay: 3 },
  bump_attend:  { max: 5,    perDay: 3 },
  bump:         { max: 10,   perDay: 3 },     // 첫 만남 10 / 이후 3, 하루 3명
  season:       { max: 10,   perDay: 2 },
  streak7:      { max: 5,    perDay: 1 },
  admin:        { max: 2000, perDay: 50 },
  gift:         { max: 2000, perDay: 50 },
  refund:       { max: 100,  perDay: 5 },   // 실패 환불 전용(매칭 100·대숲 1·저에요 10) — C2 잠금 뒤 클라가 못 올리므로 서버로 받는다

  other:        { max: 20,   perDay: 5 },
};
exports.earn = onCall({ region: "asia-northeast3" }, async (req) => {
  const uid = req.auth && req.auth.uid;
  if (!uid) throw new HttpsError("unauthenticated", "login");
  const d = req.data || {};
  const reason = String(d.reason || "other").slice(0, 32);
  const claimed = Number(d.amount) | 0;
  const key = String(d.key || "").slice(0, 120);
  const cap = EARN_CAPS[reason] || EARN_CAPS.other;
  const db = getFirestore();
  const dayKey = new Date(Date.now() + 9 * 3600e3 - 5 * 3600e3).toISOString().slice(0, 10); // KST, 새벽 5시 경계(앱과 같음)
  // 오늘 같은 사유로 몇 번 인정했나
  const prev = await db.collection("ledger").where("uid", "==", uid).where("reason", "==", reason).where("day", "==", dayKey).get();
  let n = 0, dupKey = false;
  prev.forEach((s) => { const x = s.data() || {}; if (x.allowed > 0) n++; if (key && x.key === key && x.allowed > 0) dupKey = true; });
  let allowed = Math.min(Math.max(0, claimed), cap.max);
  let why = "";
  if (dupKey) { allowed = 0; why = "dup_key"; }
  else if (n >= cap.perDay) { allowed = 0; why = "day_cap"; }
  else if (claimed > cap.max) { why = "over_max"; }

  // ★2단계 승격 (8-31, C2): 기록만 하던 그림자에서 **서버가 직접 지급**으로.
  //   key 가 있으면 장부 문서 id 를 결정적으로 만들어(l_uid_reason_key) 트랜잭션 create 로
  //   중복을 원자적으로 막는다 — 같은 key 두 번째 요청은 create 가 실패한다.
  if (!EARN_LIVE) {
    await db.collection("ledger").add({ uid, reason, key, day: dayKey, claimed, allowed, why, mode: "shadow",
                                        at: FieldValue.serverTimestamp() });
    return { ok: true, allowed, claimed, why, mode: "shadow" };
  }
  const ledRef = key
    ? db.collection("ledger").doc(("l_" + uid + "_" + reason + "_" + key).replace(/[^\w-]/g, "_").slice(0, 900))
    : db.collection("ledger").doc();
  let balance = null;
  try {
    await db.runTransaction(async (tx) => {
      const uRef = db.collection("users").doc(uid);
      const uSnap = await tx.get(uRef);
      const bal = (uSnap.exists && typeof uSnap.data().credits === "number") ? uSnap.data().credits : 0;
      if (allowed > 0) { balance = bal + allowed; tx.update(uRef, { credits: balance }); }
      else balance = bal;
      tx.create(ledRef, { uid, reason, key, day: dayKey, claimed, allowed, why, mode: "live",
                          at: FieldValue.serverTimestamp() });
    });
  } catch (e) {
    // create 충돌 = 이미 준 key. 지급 없이 현재 잔액만 알려준다.
    const uSnap = await db.collection("users").doc(uid).get();
    balance = (uSnap.exists && typeof uSnap.data().credits === "number") ? uSnap.data().credits : 0;
    return { ok: true, allowed: 0, granted: 0, claimed, why: why || "dup_key", mode: "live", balance };
  }
  console.log(`earn live uid=${uid} reason=${reason} claimed=${claimed} granted=${allowed} why=${why}`);
  return { ok: true, allowed, granted: allowed, claimed, why, mode: "live", balance };
});

// ── 크루 기록 (2026-10-19) — 가입·러닝 인증샷·체크인 출석·챌린지. 별도 파일.
Object.assign(exports, require("./crew.js"));

// ── 홈 "오늘 n명 운동" 하루 집계 (2026-10-20 렉 수정) — feed 글 생김/지움 + 매시 정각. 별도 파일.
Object.assign(exports, require("./homestats.js"));

// ── 홈 "지금 인기" 매시 집계 (2026-10-21 렉 수정) — stats/home_trending 1개. 계산식 = hometrending_logic.js.
exports.homeTrendingHourly = require("./hometrending.js").homeTrendingHourly;

// ── 명예의 전당 매시 집계 (2026-10-28 속도) — stats/hof 1개(홈 한 줄·월요일 1위 팝업). 계산식 = hof_logic.js.
exports.hofHourly = require("./hof.js").hofHourly;

// ── 리텐션 알림 (2026-08-30) — 별도 파일. notifications 문서만 만들고 발송은 위 sendNotifPush 가 한다.
Object.assign(exports, require("./retention.js"));

// ────────────────────────────────────────────────────
// 9-09 아는 사람이 오픈월드(공원·산책로·야외 헬스장)에 들어오면 알린다 — 사람이 모이는 시간을 만든다(대표: "광장에서 마음껏 뛰어놀게").
//   트리거 = RTDB plaza/players/{field}/{uid} 생성(앱 _mwOpenJoin 이 set). 같은 맵 안에서 걷는 건 update 라 다시 안 뛴다.
//   대상 = 들어온 사람과 같은 헬스장(gyms 교집합) 또는 그 사람과 범프한 사람(bumpers).
//   절제: 대상 1명당 3시간에 1번(plaza/alerted/{uid}), 07~23시 KST 만, 이미 오픈월드에 있는 사람은 제외, 한 번에 최대 20명.
//   알림은 notifications 문서로 만들고 발송은 위 sendNotifPush 가 맡는다(문구 compose 'park_friend').
// ────────────────────────────────────────────────────
const FIELD_KO = { park: "공원", walk: "산책로", outgym: "야외 헬스장" };
exports.parkFriendAlert = onValueCreated(
  { ref: "/plaza/players/{field}/{uid}", instance: "murpyprototype-default-rtdb", region: "asia-southeast1" },
  async (event) => {
    const field = event.params.field, uid = event.params.uid, v = event.data && event.data.val();
    if (!v || !FIELD_KO[field] || !uid || uid.startsWith("murpy_")) return;   // murpy_* = 테스트봇
    const hourKST = new Date(Date.now() + 9 * 3600e3).getUTCHours();
    if (hourKST < 7 || hourKST >= 23) return;
    const db = getFirestore(), rt = getDatabase();
    const meSnap = await db.doc("users/" + uid).get(); if (!meSnap.exists) return;
    const me = meSnap.data() || {};
    const gyms = [...(me.gyms || []), me.gym].filter(Boolean).slice(0, 3);
    const targets = new Set(Object.keys(me.bumpers || {}));
    for (const g of gyms) {
      const qs = await db.collection("users").where("gyms", "array-contains", g).limit(60).get();
      qs.forEach((d) => { if (d.id !== uid) targets.add(d.id); });
    }
    targets.delete(uid);
    if (!targets.size) return;
    const [alertedSnap, presentSnap] = await Promise.all([rt.ref("plaza/alerted").get(), rt.ref("plaza/players").get()]);
    const alerted = alertedSnap.val() || {}, present = presentSnap.val() || {}, online = new Set();
    Object.values(present).forEach((m) => Object.keys(m || {}).forEach((u) => online.add(u)));
    const now = Date.now(), batch = db.batch(), upd = {}; let n = 0;
    for (const t of targets) {
      if (online.has(t) || now - (alerted[t] || 0) < 3 * 3600e3) continue;
      if (n >= 20) break;
      batch.set(db.collection("notifications").doc(), {
        type: "park_friend", toUid: t, fromUid: uid, fromNickname: String(v.nick || me.nickname || "머피").slice(0, 24),
        text: FIELD_KO[field], field, read: false, createdAt: FieldValue.serverTimestamp(),
      });
      upd[t] = now; n++;
    }
    if (!n) return;
    await batch.commit(); await rt.ref("plaza/alerted").update(upd);
    console.log(`park_friend field=${field} from=${uid} targets=${targets.size} sent=${n}`);
  });

// ─────────────────────────────────────────────────────────────────────────────
// ★10-06 임시계정 → 본계정 스쿼드 기록 합치기 (대표: "계정이 2개씩 생성되어 스쿼드에 들어가 있는 경우가 많았음")
//   초대 링크로 임시계정(익명)으로 들어왔다가, 나중에 **이미 있던 본계정**(카카오·구글)으로 로그인하면
//   uid 가 갈라져 같은 사람이 스쿼드에 두 줄로 남았다. 카카오는 커스텀 토큰이라 익명 계정에 이어붙일 수 없다.
//   → 그 폰에 남아 있던 **임시계정의 로그인 증표(ID 토큰)** 를 서버가 확인하고, 스쿼드 멤버 문서를 본계정으로 옮긴다.
//   증표가 없으면 남의 임시계정 기록을 가져갈 수 없다. 이미 생긴 중복은 관리자가 adminMergeGuest 로 고른다.
// ─────────────────────────────────────────────────────────────────────────────
const { getAuth } = require("firebase-admin/auth");
const MURPY_ADMIN_EMAILS = ["dyrhl4321@gmail.com"];   // index.html ADMIN_EMAILS 와 같게
const _isAdminReq = (req) => !!(req.auth && req.auth.token && req.auth.token.email_verified !== false
  && MURPY_ADMIN_EMAILS.includes(String(req.auth.token.email || "")));

// 두 멤버 문서를 하나로. 몸이 온 기록·돈 낸 기록이 이긴다(지워지면 안 되는 쪽).
const _CHECK_RANK = { present: 4, late: 3, cancel: 2, absent: 1, "": 0 };
const _STATUS_RANK = { checkedIn: 4, accepted: 3, invited: 2, left: 1 };
function _mergeMember(g, r, realNick) {
  if (!r) return Object.assign({}, g, { nickname: realNick || g.nickname, mergedFrom: g._uid });
  const out = Object.assign({}, g, r);
  out.status = ((_STATUS_RANK[g.status] || 0) > (_STATUS_RANK[r.status] || 0)) ? g.status : r.status;
  out.checkedIn = !!(g.checkedIn || r.checkedIn);
  const gt = g.checkinType || "", rt = r.checkinType || "";
  out.checkinType = (_CHECK_RANK[gt] || 0) > (_CHECK_RANK[rt] || 0) ? gt : rt;
  if (!r.checkinTime && g.checkinTime) out.checkinTime = g.checkinTime;
  out.paid = !!(g.paid || r.paid);
  out.staff = !!(g.staff || r.staff);
  ["alias", "part", "slot"].forEach((k) => { if (!r[k] && g[k]) out[k] = g[k]; });
  out.after = !!(g.after || r.after);
  out.mergedFrom = g._uid;
  delete out._uid;
  return out;
}
async function _mergeGuestInto(guestUid, realUid) {
  const db = getFirestore();
  const realSnap = await db.collection("users").doc(realUid).get();
  const realNick = (realSnap.exists && realSnap.data().nickname) || "";
  const realChar = (realSnap.exists && realSnap.data().character) || null;
  const sq = await db.collection("squads").where("memberUids", "array-contains", guestUid).get();
  let moved = 0;
  for (const s of sq.docs) {
    await db.runTransaction(async (tx) => {
      const gRef = s.ref.collection("members").doc(guestUid);
      const rRef = s.ref.collection("members").doc(realUid);
      const [gSnap, rSnap, sSnap] = await Promise.all([tx.get(gRef), tx.get(rRef), tx.get(s.ref)]);
      const sd = sSnap.data() || {};
      const uids = (sd.memberUids || []).filter((u) => u !== guestUid);
      if (!uids.includes(realUid)) uids.push(realUid);
      const upd = { memberUids: uids };
      if (gSnap.exists) {
        const merged = _mergeMember(Object.assign({ _uid: guestUid }, gSnap.data()), rSnap.exists ? rSnap.data() : null, realNick);
        delete merged._uid;
        if (realChar) merged.character = realChar;   // 남이 볼 캐릭터는 본계정 것
        tx.set(rRef, merged);
        tx.delete(gRef);
      }
      if (sd.hostUid === guestUid) upd.hostUid = realUid;
      tx.update(s.ref, upd);
    });
    moved++;
  }
  await db.collection("users").doc(guestUid).set({ mergedInto: realUid, mergedAt: FieldValue.serverTimestamp() }, { merge: true });
  return moved;
}

// ★11-02 users 공개 문서에서 비공개 자리로 한 번 옮기기(관리자만) — 푸시 토큰(fcmTokens → private/push)·범프 진단(bumpDiag → private/bumpDiag).
//   옛 칸은 지우지 않고 빈 배열로. 여러 번 눌러도 같다(두 번째부터 0명). 배포 순서: 함수 → 웹 → 이것 한 번(pushtokens.js).
exports.privateMoveOnce = onCall({ region: "asia-northeast3" }, async (req) => {
  if (!_isAdminReq(req)) throw new HttpsError("permission-denied", "admin");
  const push = await PT.migrateAll();
  const bumpDiag = await PT.migrateBumpDiag();
  console.log(`privateMoveOnce push scanned=${push.scanned} moved=${push.moved} tokens=${push.tokens} · bumpDiag scanned=${bumpDiag.scanned} moved=${bumpDiag.moved}`);
  return { push, bumpDiag };
});

exports.guestMerge = onCall({ region: "asia-northeast3" }, async (req) => {
  const uid = req.auth && req.auth.uid;
  if (!uid) throw new HttpsError("unauthenticated", "login");
  if (req.auth.token.firebase && req.auth.token.firebase.sign_in_provider === "anonymous")
    throw new HttpsError("failed-precondition", "real account only");
  let dec;
  try { dec = await getAuth().verifyIdToken(String((req.data || {}).guestToken || "")); }
  catch (e) { throw new HttpsError("permission-denied", "bad guest token"); }
  if (!dec.firebase || dec.firebase.sign_in_provider !== "anonymous") throw new HttpsError("permission-denied", "not a guest");
  if (dec.uid === uid) return { moved: 0 };
  const moved = await _mergeGuestInto(dec.uid, uid);
  return { moved };
});

// 이미 생긴 중복 정리 — 관리자가 임시계정 줄과 본계정 줄을 골라 합친다(그 임시계정의 모든 스쿼드).
exports.adminMergeGuest = onCall({ region: "asia-northeast3" }, async (req) => {
  if (!_isAdminReq(req)) throw new HttpsError("permission-denied", "admin only");
  const d = req.data || {};
  const guestUid = String(d.guestUid || ""), realUid = String(d.realUid || "");
  if (!guestUid || !realUid || guestUid === realUid) throw new HttpsError("invalid-argument", "uids");
  const gUser = await getAuth().getUser(guestUid).catch(() => null);
  if (!gUser) throw new HttpsError("not-found", "guest");
  if ((gUser.providerData || []).length) throw new HttpsError("failed-precondition", "not a guest");
  const rUser = await getAuth().getUser(realUid).catch(() => null);
  if (!rUser || !(rUser.providerData || []).length) {
    // 카카오 커스텀 토큰 계정은 providerData 가 비어 있다 → users 문서로 정식 가입자인지 본다
    const rd = await getFirestore().collection("users").doc(realUid).get();
    if (!rd.exists || rd.data().guest === true) throw new HttpsError("failed-precondition", "real must be a member");
  }
  const moved = await _mergeGuestInto(guestUid, realUid);
  return { moved };
});

// ─────────────────────────────────────────────────────────────────────────────
// ★10-06 근방단 출첵앱(gbdcrew) 연동 창구 — 앱이 근방단 DB 에 직접 붙지 않게 서버를 거친다.
//   관리자 확인을 여기서 한다(폰에서 하는 확인은 우회된다). 근방단 DB 는 규칙이 열려 있어 REST 로 닿는다.
//   ★열어 주는 범위를 좁힌다: 읽기 = 근방단 세 컬렉션, 쓰기 = 멤버의 짝 칸 3개 + 모임 문서.
// ─────────────────────────────────────────────────────────────────────────────
const GBD_API = process.env.GBD_API_OVERRIDE   // 에뮬레이터 테스트 때만 바꾼다(.env.local)
  || "https://firestore.googleapis.com/v1/projects/gbdcrewcheck-2af48/databases/(default)/documents";
const GBD_COLLS = ["gbd_members", "gbd_meetings", "gbd_archive"];
const _gbdPathOk = (p, needDoc) => {
  const parts = String(p || "").split("/");
  return GBD_COLLS.includes(parts[0]) && (needDoc ? parts.length === 2 && parts[1] : parts.length === 1)
    && !parts.some((x) => x === "" || x === "." || x === "..");
};
const _gbdUrl = (p, qs) => GBD_API + "/" + p.split("/").map(encodeURIComponent).join("/") + (qs ? "?" + qs : "");
// ★스쿼드 → 근방단 모임 자동 연동(10-06) — 트리거 둘은 gbdsync.js
const gbdsync = require("./gbdsync.js");
exports.gbdSyncSquad = gbdsync.gbdSyncSquad;
exports.gbdSyncMember = gbdsync.gbdSyncMember;
exports.gbdSyncHourly = gbdsync.gbdSyncHourly;
// ★근방단 실명 짝 — 확실한 건 서버가, 애매한 건 본인이(10-07) — gbdlink.js
const gbdlink = require("./gbdlink.js");
exports.gbdLinkHourly = gbdlink.gbdLinkHourly;
exports.gbdAsk = gbdlink.gbdAsk;
exports.gbdClaim = gbdlink.gbdClaim;
// ★12-08 근방단 벙 링크로 들어온 임시계정 — 실명+출생년도로 명부에 잇고, 같은 사람의 옛 임시계정을 합친다
//   대표: "같은 놈이 임시계정 만들어서 같은 이름으로 계속 쳐 · 같은 사람이 3개" · 신입은 명부에 병아리(type new)로 넣어 출석이 출첵앱에 넘어가게.
//   위험(대표에게 알림): 남의 실명+출생년도를 알면 그 사람의 옛 **임시계정** 기록을 가져온다. 정식 회원 계정은 안 건드린다(member → 로그인 유도).
exports.gbdGuestName = onCall({ region: "asia-northeast3" }, async (req) => {
  const uid = req.auth && req.auth.uid;
  if (!uid) throw new HttpsError("unauthenticated", "login");
  if (((req.auth.token || {}).firebase || {}).sign_in_provider !== "anonymous") throw new HttpsError("failed-precondition", "guest only");
  const d = req.data || {};
  const name = String(d.name || "").replace(/\s+/g, ""), yy = String(d.yy || "");
  if (!/^[가-힣]{2,5}$/.test(name) || !/^\d{2}$/.test(yy)) throw new HttpsError("invalid-argument", "name");
  const db = getFirestore();
  // ★12-08 reg = 병아리반 등록 링크(murpy.app/gbd) — 스쿼드 없이 명부에 등록. 그 외엔 근방단 벙 링크에서만.
  if (d.reg !== true) {
    const sSnap = await db.collection("squads").doc(String(d.sid || "x")).get();
    if (!sSnap.exists || sSnap.data().gbd !== true) throw new HttpsError("permission-denied", "not gbd");
  }
  const meSnap = await db.collection("users").doc(uid).get();
  if (!meSnap.exists || meSnap.data().guest !== true) throw new HttpsError("failed-precondition", "guest only");
  const year = Number(yy) > 30 ? 1900 + Number(yy) : 2000 + Number(yy);
  const nick = String(meSnap.data().nickname || "");
  // 실명·출생년도는 users(다른 회원이 읽는 공개 문서)에 두지 않는다 — 서버만 읽는 gbdGuestNames(규칙상 앱은 못 읽음)
  await db.collection("gbdGuestNames").doc(uid).set({ realName: name, birth: year, at: FieldValue.serverTimestamp() });

  const L = require("./gbdsync_logic.js");
  const list = await gbdsync.gbdMembers();
  const want = new Set();
  list.filter((m) => L.core(m.name) === L.core(name)).forEach((m) => [m.murpyUid].concat(m.murpyAlts || []).forEach((u) => u && want.add(u)));
  const gn = {};
  (await db.collection("gbdGuestNames").where("realName", "==", name).get()).forEach((x) => { gn[x.id] = x.data(); want.add(x.id); });
  const live = [];
  for (const u of want) {
    const x = await db.collection("users").doc(u).get();
    if (!x.exists || x.data().mergedInto || x.data().deleted) continue;
    live.push({ uid: u, guest: x.data().guest === true, realName: (gn[u] || {}).realName, birth: (gn[u] || {}).birth });
  }
  const plan = L.guestNamePlan(list, name, year, uid, live);
  if (plan.act === "member" || plan.act === "ambiguous") { console.log("gbdGuestName", uid, name, plan.act); return { ok: true, [plan.act]: true }; }

  let merged = 0;
  for (const g of plan.merge) {   // 진짜 익명 계정만 — 정식 계정(카카오 커스텀 토큰 포함)은 users.guest 가 false 라 위에서 빠진다
    const au = await getAuth().getUser(g).catch(() => null);
    if (!au || (au.providerData || []).length) continue;
    merged += await _mergeGuestInto(g, uid);
  }
  const stamp = new Date().toISOString();
  try {
    if (plan.act === "link") await gbdsync.linkMember(plan.gm, uid, nick, "murpyGuestName", []);
    else await gbdsync.createMember({ name, nickname: "", birth: year, region: "", type: "new", joinDate: L.kstDate(Date.now()), bungDate: null,
      status: "active", memo: d.reg === true ? "병아리반 등록 링크로 자동 추가(병아리)" : "머피 실명 입력으로 자동 추가(병아리)", createdAt: new Date(), murpyUid: uid, murpyNick: nick, murpyNone: false, murpyAlts: [], murpyGuestName: stamp });
  } catch (e) {
    if (!(e instanceof gbdsync.Conflict)) throw e;
    console.warn("gbdGuestName conflict", name, e.message);   // 그 사이 누가 고쳤다 — 짝은 매시 연결(gbdLinkHourly)이 다시 본다
    return { ok: true, merged, retry: true };
  }
  try { await gbdsync.resyncUid([uid]); } catch (e) { console.warn("gbdGuestName resync", e.message); }
  console.log("gbdGuestName", uid, name, plan.act, "merged", merged);
  return { ok: true, merged, linked: plan.act === "link", created: plan.act === "create" };
});
// ★소모임 캡처 → 근방단 스쿼드(10-27) — gbdcapture.js
exports.gbdCapture = require("./gbdcapture.js").gbdCapture;
exports.gbd = onCall({ region: "asia-northeast3" }, async (req) => {
  // ★12-10 관리자 + 근방단 크루장·운영진(소모임 캡처와 같은 기준) — 스쿼드 '근방단 앱으로' 보내기
  if (!_isAdminReq(req) && !(req.auth && await require("./gbdcapture.js").canUse(req))) throw new HttpsError("permission-denied", "gbd staff only");
  const d = req.data || {};
  const op = String(d.op || "");
  if (op === "list") {
    if (!_gbdPathOk(d.path, false)) throw new HttpsError("invalid-argument", "path");
    const docs = []; let tok = "";
    for (let i = 0; i < 20; i++) {
      const r = await fetch(_gbdUrl(d.path, "pageSize=300" + (tok ? "&pageToken=" + encodeURIComponent(tok) : "")));
      if (!r.ok) throw new HttpsError("unavailable", "gbd list " + r.status);
      const j = await r.json();
      (j.documents || []).forEach((x) => docs.push({ name: x.name, fields: x.fields || {} }));
      if (!j.nextPageToken) break; tok = j.nextPageToken;
    }
    return { documents: docs };
  }
  if (op === "get") {
    if (!_gbdPathOk(d.path, true)) throw new HttpsError("invalid-argument", "path");
    const r = await fetch(_gbdUrl(d.path));
    if (r.status === 404) return { missing: true };
    if (!r.ok) throw new HttpsError("unavailable", "gbd get " + r.status);
    const j = await r.json();
    return { fields: j.fields || {} };
  }
  if (op === "patch") {
    if (!_gbdPathOk(d.path, true)) throw new HttpsError("invalid-argument", "path");
    const fields = d.fields || {};
    let mask = Array.isArray(d.mask) ? d.mask.map(String) : [];
    if (d.path.indexOf("gbd_members/") === 0) {
      // 멤버 문서는 짝 칸만 — 이름·생년 등 근방단 원본은 머피가 못 고친다
      const allowed = ["murpyUid", "murpyNick", "murpyNone"];
      mask = mask.filter((k) => allowed.includes(k));
      if (!mask.length || Object.keys(fields).some((k) => !allowed.includes(k))) throw new HttpsError("invalid-argument", "member fields");
    }
    // 짝이 바뀌면(새로 맞음·풀림) 그 사람이 든 스쿼드를 근방단 모임에 다시 보낸다 — 이전 짝도 알아야 한다
    let prevUid = "";
    const isLink = d.path.indexOf("gbd_members/") === 0 && mask.includes("murpyUid");
    if (isLink) {
      const g = await fetch(_gbdUrl(d.path));
      if (g.ok) prevUid = ((((await g.json()).fields || {}).murpyUid || {}).stringValue) || "";
    }
    const qs = mask.map((f) => "updateMask.fieldPaths=" + encodeURIComponent(f)).join("&");
    const r = await fetch(_gbdUrl(d.path, qs), { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fields }) });
    if (!r.ok) throw new HttpsError("unavailable", "gbd patch " + r.status);
    if (isLink) {
      const nextUid = ((fields.murpyUid || {}).stringValue) || "";
      if (nextUid !== prevUid) {
        try { await gbdsync.resyncUid([prevUid, nextUid]); } catch (e) { console.warn("gbd resync", e.message); }
      }
    }
    return { ok: true };
  }
  throw new HttpsError("invalid-argument", "op");
});

// ─────────────────────────────────────────────────────────────────────────────
// ★10-06 본인이 직접 합치기 (대표: "내가 일일이 대조해서 어케 하냐 — 실사용자 계정에서 뜨게 해줘")
//   증표(guestMerge)가 없는 **이미 생긴 중복**을 본인에게 묻는다. 남의 기록을 가져가지 못하게
//   두 조건을 **서버에서** 다 본다:
//     ① 그 임시계정과 나(본계정)가 **같은 스쿼드에 함께** 들어가 있다 — 중복 가입의 전형
//     ② 이름이 맞는다 — 임시계정 이름(닉네임·실명 메모)이 내 닉네임 또는 스쿼드장이 적은 내 실명 메모와 같다
//   이름이 완전히 다른 경우는 묻지 않는다(관리자 '같은 사람 합치기'로).
// ─────────────────────────────────────────────────────────────────────────────
const _nm = (s) => String(s || "").replace(/\s+/g, "").toLowerCase();
async function _guestCandidatesFor(uid) {
  const db = getFirestore();
  const me = await db.collection("users").doc(uid).get();
  const myNames = new Set();
  if (me.exists && me.data().nickname) myNames.add(_nm(me.data().nickname));
  const sq = await db.collection("squads").where("memberUids", "array-contains", uid).get();
  const found = {};   // guestUid → { names:Set, squads:Set }
  for (const s of sq.docs) {
    const mem = await s.ref.collection("members").get();
    const mine = mem.docs.find((d) => d.id === uid);
    if (mine && mine.data().alias) myNames.add(_nm(mine.data().alias));
    mem.docs.forEach((d) => {
      if (d.id === uid || d.data().status === "left") return;
      const f = found[d.id] || (found[d.id] = { names: new Set(), squads: new Set() });
      [d.data().nickname, d.data().alias].forEach((n) => { if (_nm(n)) f.names.add(_nm(n)); });
      f.squads.add(s.id);
    });
  }
  myNames.delete("");
  const out = [];
  for (const g of Object.keys(found)) {
    const f = found[g];
    if (![...f.names].some((n) => myNames.has(n))) continue;          // ② 이름
    const u = await db.collection("users").doc(g).get();
    const ud = u.exists ? u.data() : {};
    if (ud.guest !== true || ud.mergedInto) continue;                  // 임시계정만, 이미 합친 건 빼고
    const au = await getAuth().getUser(g).catch(() => null);
    if (!au || (au.providerData || []).length) continue;               // 진짜 익명 계정만
    out.push({ guestUid: g, nickname: ud.nickname || "", shared: f.squads.size });
  }
  return out;
}
exports.guestSuggest = onCall({ region: "asia-northeast3" }, async (req) => {
  const uid = req.auth && req.auth.uid;
  if (!uid) throw new HttpsError("unauthenticated", "login");
  if (req.auth.token.firebase && req.auth.token.firebase.sign_in_provider === "anonymous") return { list: [] };
  return { list: await _guestCandidatesFor(uid) };
});
exports.claimGuest = onCall({ region: "asia-northeast3" }, async (req) => {
  const uid = req.auth && req.auth.uid;
  if (!uid) throw new HttpsError("unauthenticated", "login");
  if (req.auth.token.firebase && req.auth.token.firebase.sign_in_provider === "anonymous")
    throw new HttpsError("failed-precondition", "real account only");
  const g = String((req.data || {}).guestUid || "");
  const ok = (await _guestCandidatesFor(uid)).some((c) => c.guestUid === g);   // 조건을 다시 본다 — 클라가 보낸 값을 믿지 않는다
  if (!ok) throw new HttpsError("permission-denied", "not claimable");
  const moved = await _mergeGuestInto(g, uid);
  return { moved };
});
