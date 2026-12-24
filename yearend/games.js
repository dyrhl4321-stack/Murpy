// 테이블끼리 폰 하나로 돌려 가며 하는 술게임. 서버를 안 쓴다(전부 이 폰 안에서). 게임 탭을 열 때만 불러온다
const css = `
#game{position:fixed;inset:0;z-index:28;background:var(--bg);display:flex;flex-direction:column;padding:calc(12px + env(safe-area-inset-top)) 18px calc(20px + env(safe-area-inset-bottom));overflow-y:auto;-webkit-user-select:none;user-select:none}
#game>*{width:100%;max-width:440px;margin-left:auto;margin-right:auto}
.gm-hd{display:flex;align-items:center;justify-content:space-between;min-height:44px}
.gm-hd b{font-size:21px;font-weight:800;letter-spacing:-.03em}
.gm-hd button{font-size:15px;color:var(--dim);padding:11px;margin-right:-11px}
.gm-hd span{display:flex;gap:2px}
.gm-how{flex:1;display:flex;flex-direction:column;justify-content:center;padding:18px 0;min-height:300px}
.gm-how h2{font-size:32px;font-weight:900;letter-spacing:-.045em;line-height:1.2} .gm-how>p{font-size:16px;color:var(--acc);font-weight:700;margin-top:8px}
.gm-how ol{list-style:none;margin:26px 0 0;padding:0;display:grid;gap:18px}
.gm-how li{display:grid;grid-template-columns:32px 1fr;gap:13px;font-size:18px;line-height:1.5;word-break:keep-all}
.gm-how li b{width:32px;height:32px;border-radius:50%;background:var(--s3);color:var(--acc);font-size:16px;display:flex;align-items:center;justify-content:center;margin-top:-2px}
.gm-q{font-size:clamp(27px,8vw,34px)!important;line-height:1.3!important}
.gm-rule{font-size:14.5px;color:var(--dim);word-break:keep-all;margin-bottom:12px}
.gm-th{display:flex;gap:6px;flex-wrap:wrap}
.gm-st{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:26px 0 14px;min-height:260px}
.gm-ft{display:grid;gap:8px}
.gm-ft .cta{max-width:none}
.gm-w{position:relative;width:min(86vw,44dvh,350px);min-width:240px}
.gm-w svg{display:block;width:100%;overflow:visible}
.gm-w .ptr{position:absolute;left:50%;top:-7px;margin-left:-13px;width:26px;height:24px;background:var(--acc);clip-path:polygon(0 0,100% 0,50% 100%);z-index:1}
.gm-w text{font-size:13.5px;font-weight:700;fill:var(--tx);letter-spacing:-.03em}
.gm-w .hit{fill:var(--acc)} .gm-w .hit+text{fill:var(--acc-ink)}
.gm-r{min-height:66px;margin-top:20px;font-size:26px;font-weight:900;letter-spacing:-.04em;line-height:1.25;color:var(--acc);word-break:keep-all;display:flex;align-items:center;justify-content:center}
.gm-big{font-size:clamp(32px,10vw,44px);font-weight:900;letter-spacing:-.045em;line-height:1.2;word-break:keep-all;text-wrap:balance}
.gm-s{font-size:15px;color:var(--dim);margin-top:12px;word-break:keep-all}
.gm-fuse{width:132px;height:132px;border-radius:50%;margin:0 auto 26px;display:flex;align-items:center;justify-content:center;background:var(--s2);box-shadow:inset 0 0 0 2px rgba(226,184,102,.5)}
.gm-fuse i{font-size:62px;color:var(--acc)}
@media (prefers-reduced-motion:no-preference){.gm-fuse.t{animation:gmT .22s ease-out} .gm-boom .gm-st{animation:gmB .4s cubic-bezier(.3,1.6,.5,1)}}
@keyframes gmT{0%{transform:scale(1.12)}100%{transform:none}}
@keyframes gmB{0%{transform:scale(.6)}100%{transform:none}}
#game.gm-boom{background:var(--acc);color:var(--acc-ink)}
#game.gm-boom .gm-hd button,#game.gm-boom .gm-rule,#game.gm-boom .gm-s{color:var(--acc-ink)}
#game.gm-boom .gm-th{visibility:hidden}
#game.gm-boom .gm-fuse{background:none;box-shadow:none;margin-bottom:0} #game.gm-boom .gm-fuse i{color:var(--acc-ink)}
#game.gm-boom .cta{background:var(--acc-ink);color:var(--acc)} #game.gm-boom .cta.ghost{background:none;box-shadow:inset 0 0 0 1.5px var(--acc-ink);color:var(--acc-ink)}
.gm-cups{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;width:100%}
.gm-cups button{aspect-ratio:.86;border-radius:14px;background:var(--s2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:13px;font-weight:700;color:var(--mute);opacity:1}
.gm-cups i{font-size:36px;color:var(--tx)}
.gm-cups .o{background:transparent;box-shadow:inset 0 0 0 1px var(--line)} .gm-cups .o i{color:var(--mute);opacity:.45}
.gm-cups .x{background:var(--acc);color:var(--acc-ink)} .gm-cups .x i{color:var(--acc-ink)}
.gm-tm{font-size:clamp(76px,25vw,108px);line-height:1;font-weight:900;font-variant-numeric:tabular-nums;letter-spacing:-.05em}
.gm-log{width:100%;margin-top:22px;max-height:26dvh;overflow-y:auto}
.gm-log div{display:grid;grid-template-columns:1fr auto 74px;gap:12px;padding:9px 2px;border-top:1px solid var(--line);font-size:15.5px;text-align:left;font-variant-numeric:tabular-nums}
.gm-log span:last-child{text-align:right;color:var(--dim)}
.gm-log .far{color:var(--acc);font-weight:800} .gm-log .far span:last-child{color:var(--acc)}
#game{-webkit-touch-callout:none}
.gm-two{display:grid;gap:10px;width:100%}
.gm-two button{min-height:104px;border-radius:18px;background:var(--s2);font-size:25px;font-weight:800;letter-spacing:-.03em;padding:12px;word-break:keep-all}
.gm-log.t div{grid-template-columns:1fr 1fr;word-break:keep-all} .gm-log.t .same{color:var(--acc);font-weight:800} .gm-log.t .same span:last-child{color:var(--acc)}
.gm-st.full{padding:14px 0;align-items:stretch}
.gm-fing{position:relative;flex:1;border-radius:18px;background:var(--s1);touch-action:none;overflow:hidden;display:flex;align-items:center;justify-content:center;padding:20px}
.gm-fing p{pointer-events:none}
.gm-fing b{position:absolute;width:112px;height:112px;margin:-56px 0 0 -56px;border-radius:50%;box-shadow:inset 0 0 0 6px var(--tx);background:rgba(236,238,232,.1);pointer-events:none;transition:opacity .3s,transform .35s cubic-bezier(.3,1.6,.5,1)}
.gm-fing b.w{background:var(--acc);box-shadow:none;transform:scale(1.35)} .gm-fing b.l{opacity:.15}
.gm-duel{flex:1;display:flex;flex-direction:column;border-radius:18px;overflow:hidden;touch-action:none}
.gm-duel div{flex:1 1 0;min-height:104px;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;background:var(--s2)}
.gm-duel div:first-child{transform:rotate(180deg)} .gm-duel div:last-child{background:var(--acc);color:var(--acc-ink)}
.gm-duel b{font-size:52px;font-weight:900;line-height:1.1;letter-spacing:-.04em;pointer-events:none} .gm-duel span{font-size:15px;font-weight:700;opacity:.75;pointer-events:none}
`;
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css }));

const WHEEL = {
  '설렘': [['러브샷', '한 명 골라서 러브샷 하세요'], ['눈 마주치기', '한 명 골라서 10초 동안 눈 마주치세요'], ['술 따라 주기', '마음에 드는 사람한테 술 따라 주세요'], ['초성 힌트', '오늘 눈에 들어온 사람, 이름 초성을 말해 주세요'], ['손 크기', '한 명 골라서 손 크기 재 보세요'], ['몰래 쪽지', '이 앱에서 몰래 쪽지를 하나 보내세요'], ['첫인상', '한 명 골라서 첫인상이 어땠는지 말해 주세요'], ['통과', '통과! 아무것도 안 해도 돼요']],
  '술': [['한 모금', '한 모금 마시세요'], ['반 잔', '반 잔 마시세요'], ['한 잔', '한 잔 마시세요'], ['왼쪽 한 잔', '왼쪽 사람이 한 잔 마셔요'], ['오른쪽 한 잔', '오른쪽 사람이 한 잔 마셔요'], ['러브샷', '한 명 골라서 러브샷 하세요'], ['다 같이', '다 같이 한 잔 마셔요'], ['통과', '통과! 아무것도 안 해도 돼요']],
  '운동': [['스쿼트', '스쿼트 10개 하세요'], ['투명 의자', '투명 의자 자세로 15초 버티세요'], ['런지', '런지 10개 하세요'], ['한 발 서기', '한 발로 20초 동안 서 있으세요'], ['까치발', '까치발 20번 드세요'], ['포즈', '보디빌딩 포즈를 하나 보여 주세요'], ['같이 스쿼트', '한 명 골라서 같이 스쿼트 10개 하세요'], ['통과', '통과! 아무것도 안 해도 돼요']],
};
const BOMB = {
  '설렘': ['이성한테 설레는 순간', '첫 데이트 장소', '이상형 조건', '좋아하면 하는 행동', '고백할 때 하는 말', '이성한테 듣고 싶은 말', '겨울에 하고 싶은 데이트', '연인이랑 하고 싶은 운동'],
  '운동': ['헬스장 기구 이름', '하체 운동 이름', '등 운동 이름', '올림픽 종목', '운동 브랜드', '단백질 많은 음식', '운동선수 이름', '몸에 있는 근육 이름'],
  '먹을 것': ['안주 이름', '라면 이름', '과자 이름', '치킨 브랜드', '술 이름', '아이스크림 이름', '편의점에서 파는 것', '분식집 메뉴'],
  '아무거나': ['지하철 2호선 역', '걸그룹 이름', '영화 제목', '나라 이름', '서울에 있는 구', '네 글자 단어', '동물 이름', '남자 배우 이름', '여자 배우 이름'],
};
const POINT = {
  '설렘': ['오늘 쪽지 제일 많이 받았을', '연인한테 제일 다정할', '웃는 모습에 다들 설렐', '연락 제일 자주 할', '첫눈에 잘 반할', '데이트 코스 제일 잘 짤', '애교 제일 많을', '먼저 고백할', '질투 제일 많을', '눈 제일 높을'],
  '첫인상': ['술 제일 셀', '제일 먼저 집에 갈', '학교 다닐 때 인기 많았을', '노래방에서 마이크 안 놓을', '카톡 답장 제일 늦을', '여행 계획 제일 꼼꼼하게 짤', '약속에 제일 많이 늦을', '돈 제일 잘 모을', '요리 제일 잘할', '화나면 제일 무서울'],
  '운동': ['스쿼트 제일 많이 들', '운동 끝나고 제일 많이 먹을', '운동하다가 거울 제일 많이 볼', '쉬는 시간에 말 제일 많을', '달리기 제일 빠를', '내일 아침에도 운동 갈', '운동 빠지는 핑계 제일 많을', '몸 제일 유연할', '식단 제일 잘 지킬', '운동 영상 제일 많이 찍을'],
};
const TRUTH = {
  '설레게': ['이 테이블에서 첫인상이 제일 좋았던 사람은 누구였어요?', '오늘 제일 눈에 들어온 사람, 이름 초성만 말해 주세요', '이 테이블에서 웃는 게 제일 예쁜 사람은 누구에요?', '이 테이블에서 한 명이랑 영화 보러 간다면 누구랑 가고 싶어요?', '지금 호감 가는 사람이 있어요?', '자리를 다시 섞으면 누구 옆에 앉고 싶어요?', '이 테이블에서 누구랑 같이 러닝 뛰고 싶어요?', '오른쪽에 앉은 사람의 매력은 뭐에요?', '이 테이블에서 이상형에 제일 가까운 사람은 누구에요?', '크리스마스에 연락하고 싶었던 사람이 있었어요?'],
  '가볍게': ['이상형이 어떻게 돼요?', '마지막으로 설렌 게 언제였어요?', '첫눈에 반해 본 적 있어요?', '좋아하는 사람이 생기면 티가 나는 편이에요?', '연상, 동갑, 연하 중에 누가 제일 좋아요?', '이성을 볼 때 어디를 제일 먼저 봐요?', '제일 기억에 남는 데이트는 뭐였어요?', '고백을 한 적이 더 많아요, 받은 적이 더 많아요?', '운동하는 모습에 설렌 적 있어요?', '연애할 때 애인을 뭐라고 불렀어요?'],
};
const TELE = {
  '설렘': [['카톡', '전화'], ['먼저 고백하기', '고백받기'], ['영화관 데이트', '집 데이트'], ['연상', '연하'], ['하루 종일 연락', '가끔 연락'], ['밤 산책', '드라이브'], ['첫눈에 반하기', '천천히 알아 가기'], ['깜짝 선물', '손 편지'], ['웃긴 사람', '다정한 사람'], ['표현 많이 하는 사람', '말없이 챙겨 주는 사람'], ['같이 운동', '같이 맛집'], ['썸 길게', '썸 짧게'], ['매일 보기', '주말에만 보기'], ['커플 신발', '커플 운동복']],
  '가볍게': [['소주', '맥주'], ['바다', '산'], ['찍먹', '부먹'], ['여름', '겨울'], ['상체', '하체'], ['유산소', '근력'], ['강아지', '고양이'], ['짜장', '짬뽕'], ['고기', '회'], ['아침 운동', '저녁 운동'], ['국내 여행', '해외여행'], ['집', '밖']],
};
const WORDS = {
  '안주': ['닭발', '계란말이', '어묵탕', '제육볶음', '골뱅이무침', '오돌뼈', '해물파전', '김치찌개', '두부김치', '감자튀김', '떡볶이', '곱창전골', '치즈스틱', '육회', '모둠소시지', '마른오징어'],
  '운동': ['스쿼트', '데드리프트', '벤치프레스', '턱걸이', '랫풀다운', '레그프레스', '플랭크', '버피테스트', '크로스핏', '런지', '윗몸일으키기', '팔굽혀펴기', '줄넘기', '배드민턴', '클라이밍', '필라테스'],
  '영화': ['범죄도시', '기생충', '극한직업', '명량', '파묘', '서울의 봄', '부산행', '베테랑', '타짜', '해운대', '신과함께', '도둑들', '국제시장', '택시운전사', '엽기적인 그녀', '건축학개론'],
};
// 게임을 열면 먼저 보이는 설명
const HOW = {
  truth: ['진실게임', '테이블 다 같이', ['폰을 든 사람이 화면에 나온 질문에 솔직하게 대답해요.', '대답을 못 하겠으면 한 잔 마셔요.', '옆 사람한테 폰을 넘기고 다음 질문을 눌러요.']],
  tele: ['텔레파시', '두 명이서', ['첫 번째 사람이 둘 중에 더 좋은 쪽을 다섯 번 골라요. 상대한테는 보여 주지 마세요.', '폰을 넘기면 두 번째 사람도 같은 질문에 골라요.', '다섯 개 중에 세 개 이상 같으면 둘이 러브샷, 아니면 둘 다 한 잔 마셔요.']],
  wheel: ['벌칙 룰렛', '벌칙 받는 사람이', ['설렘, 술, 운동 중에 어떤 벌칙으로 할지 골라요.', '걸린 사람이 돌리기를 눌러요.', '룰렛이 멈추면 아래에 나온 벌칙을 하면 돼요.']],
  finger: ['손가락 뽑기', '두 명부터 다섯 명까지', ['폰을 테이블 가운데에 놓아요.', '한 사람당 손가락 하나씩 화면에 올리고 떼지 마세요.', '셋을 세고 나면 한 명만 금색으로 커져요. 그 사람이 한 잔 마셔요.']],
  bomb: ['폭탄 돌리기', '테이블 다 같이', ['시작하면 주제가 나와요. 주제가 라면 이름이면 "신라면"처럼 하나를 말해요.', '말했으면 바로 옆 사람한테 폰을 넘겨요. 앞에서 나온 말은 또 하면 안 돼요.', '폭탄이 터질 때 폰을 들고 있는 사람이 한 잔 마셔요.']],
  point: ['동시에 지목하기', '테이블 다 같이', ['한 명이 화면에 나온 질문을 크게 읽어요.', '하나, 둘, 셋 하면 다 같이 어울리는 사람을 손으로 가리켜요.', '제일 많이 지목받은 사람이 한 잔 마셔요.']],
  cup: ['꽝 잔 고르기', '테이블 다 같이', ['잔이 12개 있고, 그중에 꽝이 숨어 있어요.', '한 명씩 돌아가면서 잔을 하나씩 눌러요.', '꽝을 누른 사람이 한 잔 마셔요.']],
  word: ['초성 맞히기', '테이블 다 같이', ['화면에 초성이 나와요. ㅅㄱㅅ이면 삼겹살이에요.', '아는 사람이 먼저 외쳐요. 정답 보기를 누르면 답이 나와요.', '제일 먼저 맞힌 사람이 마실 사람을 한 명 골라요.']],
  duel: ['연타 대결', '두 명이서', ['폰을 테이블에 놓고 마주 앉아요. 화면 위쪽 절반, 아래쪽 절반이 각자 자리에요.', '시작하면 10초 동안 자기 쪽을 최대한 빨리 눌러요.', '더 적게 누른 사람이 한 잔 마셔요. 25번 차이가 나면 바로 끝나요.']],
  time: ['시간 맞히기', '두 명 이상', ['시작을 누르고 속으로 10초를 세요. 처음 3초만 숫자가 보이고 그다음엔 안 보여요.', '10초가 됐다 싶을 때 멈추기를 눌러요.', '한 명씩 다 해 보고, 10초에서 제일 많이 벗어난 사람이 한 잔 마셔요.']],
};
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
export const cho = w => [...w].map(c => { const k = c.charCodeAt(0) - 0xAC00; return k >= 0 && k < 11172 ? CHO[Math.floor(k / 588)] : c; }).join('');
const rnd = n => Math.floor(Math.random() * n);
const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 한 바퀴 다 나올 때까지 같은 문제가 안 나온다. 게임을 닫았다 열어도 이어진다
const decks = {};
const draw = (k, list) => { if (!(decks[k] && decks[k].length)) decks[k] = mix(list); return decks[k].pop(); };

let G, still, quit, cur = null, timers = [], theme = {}, lock = null, ac = null;
const later = (f, ms) => { timers.push(setTimeout(f, ms)); };
const stop = () => { timers.forEach(clearTimeout); timers = []; };
const buzz = p => { if (navigator.vibrate) navigator.vibrate(p); };
function beep(f, ms, type, vol) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t); if (type === 'sawtooth') o.frequency.exponentialRampToValueAtTime(40, t + ms / 1000);
    g.gain.setValueAtTime(vol || .12, t); g.gain.exponentialRampToValueAtTime(.001, t + ms / 1000);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + ms / 1000);
  } catch (e) {}
}
// 폭탄이 도는 동안 화면이 꺼지지 않게
const awake = () => { if (navigator.wakeLock && !lock) navigator.wakeLock.request('screen').then(l => { if (!cur) return l.release(); lock = l; l.addEventListener('release', () => { lock = null; }); }).catch(() => {}); };

// 틀: 이름, 하는 법, 테마, 가운데 판, 아래 버튼
function frame(o) {
  stop(); G.classList.remove('gm-boom');
  const ths = o.themes || [], now = theme[cur] = ths.includes(theme[cur]) ? theme[cur] : ths[0];
  G.innerHTML = '<div class="gm-hd"><b>' + o.name + '</b><span><button data-a="how">하는 법</button><button data-a="quit">닫기</button></span></div><p class="gm-rule">' + o.rule + '</p>' +
    '<div class="gm-th"' + (ths.length ? '' : ' style="display:none"') + '>' + ths.map(t => '<button class="pill' + (t === now ? ' on' : '') + '" data-th="' + t + '">' + t + '</button>').join('') + '</div>' +
    '<div class="gm-st" id="gm-st">' + o.stage + '</div><div class="gm-ft" id="gm-ft">' + o.foot + '</div>';
}
const el = id => document.getElementById(id);
const btn = (a, t, c) => '<button class="cta ' + (c || 'acc') + '" data-a="' + a + '">' + t + '</button>';
const PEN = btn('wheel', '한 잔 대신 벌칙 룰렛 돌리기', 'ghost');
function intro() {
  stop(); G.classList.remove('gm-boom'); const [name, who, steps] = HOW[cur];
  G.innerHTML = '<div class="gm-hd"><b></b><button data-a="quit">닫기</button></div><div class="gm-how"><h2>' + name + '</h2><p>' + who + ' 하는 게임</p><ol>' + steps.map((t, i) => '<li><b>' + (i + 1) + '</b><span>' + t + '</span></li>').join('') + '</ol></div><div class="gm-ft">' + btn('begin', '시작하기') + '</div>';
  G.scrollTop = 0;
}

const GAMES = {
  wheel: {
    deg: 0,
    show() {
      const th = WHEEL[theme.wheel] ? theme.wheel : '설렘', L = WHEEL[th], n = L.length, a = Math.PI / n, R = 150;
      const seg = L.map((x, i) => {
        const m = i * 2 * a - Math.PI / 2, p = s => (R * Math.cos(m + s)).toFixed(2) + ' ' + (R * Math.sin(m + s)).toFixed(2);
        return '<path d="M0 0L' + p(-a) + 'A' + R + ' ' + R + ' 0 0 1 ' + p(a) + 'Z" fill="' + (i % 2 ? '#1C221F' : '#2A322D') + '"/><text transform="rotate(' + (i * 360 / n - 90) + ')" x="' + (R - 12) + '" y="4.5" text-anchor="end">' + x[0] + '</text>';
      }).join('');
      this.deg = 0;
      frame({ name: '벌칙 룰렛', rule: '걸린 사람이 돌리고, 나온 벌칙을 하면 돼요', themes: Object.keys(WHEEL),
        stage: '<div class="gm-w"><div class="ptr"></div><svg viewBox="-160 -160 320 320"><circle r="158" fill="#0A0E0C" stroke="#E2B866" stroke-opacity=".6" stroke-width="2"/><g id="gm-spin">' + seg + '</g><circle r="30" fill="#0D110F" stroke="#E2B866" stroke-opacity=".6" stroke-width="2"/><circle r="9" fill="#313A35"/></svg></div><div class="gm-r" id="gm-r"></div>',
        foot: btn('spin', '돌리기') });
    },
    spin() {
      const L = WHEEL[theme.wheel], n = L.length, i = rnd(n), g = el('gm-spin'), b = G.querySelector('[data-a=spin]');
      b.disabled = true; el('gm-r').textContent = ''; g.querySelectorAll('.hit').forEach(x => x.classList.remove('hit'));
      const want = -i * 360 / n + (Math.random() - .5) * 360 / n * .7;
      this.deg += 1800 + ((want - this.deg) % 360 + 360) % 360;
      g.style.cssText = 'transition:transform ' + (still ? 0 : 4) + 's cubic-bezier(.1,.75,.12,1);transform:rotate(' + this.deg + 'deg)';
      later(() => { g.querySelectorAll('path')[i].classList.add('hit'); el('gm-r').textContent = L[i][1] || L[i][0]; b.disabled = false; b.textContent = '한 번 더'; buzz([40, 60, 120]); }, still ? 50 : 4100);
    },
  },
  bomb: {
    show() {
      frame({ name: '폭탄 돌리기', rule: '주제에 맞는 말을 하나 하고 바로 옆 사람한테 폰을 넘기세요', themes: Object.keys(BOMB),
        stage: '<div class="gm-fuse"><i class="ph-fill ph-bomb"></i></div><p class="gm-s" style="margin:0">누르면 주제가 나오고 폭탄이 돌아가요</p>', foot: btn('light', '폭탄 돌리기 시작') });
    },
    light() {
      const th = theme.bomb, t0 = Date.now(), end = t0 + 18000 + rnd(27000);
      awake();
      el('gm-st').innerHTML = '<div class="gm-fuse"><i class="ph-fill ph-bomb"></i></div><p class="gm-s" style="margin:0 0 4px">주제</p><p class="gm-big">' + draw('bomb' + th, BOMB[th]) + '</p><p class="gm-s">하나 말했으면 폰을 옆 사람한테 넘기세요</p>';
      el('gm-ft').innerHTML = ''; G.querySelector('.gm-th').style.visibility = 'hidden';
      const tick = () => {
        if (Date.now() >= end) return this.boom();
        const f = G.querySelector('.gm-fuse'); f.classList.remove('t'); void f.offsetWidth; f.classList.add('t'); beep(880, 60); buzz(20);
        later(tick, Math.max(260, 900 - (Date.now() - t0) / 40));
      };
      tick();
    },
    boom() {
      stop(); G.classList.add('gm-boom'); beep(300, 900, 'sawtooth', .3); buzz([300, 80, 300]);
      el('gm-st').innerHTML = '<div class="gm-fuse"><i class="ph-fill ph-bomb"></i></div><p class="gm-big" style="font-size:72px">펑!</p><p class="gm-s">지금 폰을 들고 있는 사람이 한 잔 마셔요</p>';
      // 넘기던 손이 바로 누르지 않게 1초 뒤에 버튼을 띄운다
      later(() => { el('gm-ft').innerHTML = btn('show', '한 판 더') + PEN; }, 1000);
    },
  },
  cup: {
    show() {
      const k = +(theme.cup || '꽝 1잔').replace(/\D/g, ''), bad = new Set(mix([...Array(12).keys()]).slice(0, k));
      this.bad = bad; this.left = k;
      frame({ name: '꽝 잔 고르기', rule: '한 명씩 돌아가면서 잔을 하나씩 누르세요', themes: ['꽝 1잔', '꽝 2잔', '꽝 3잔'],
        stage: '<div class="gm-cups">' + [...Array(12).keys()].map(i => '<button data-c="' + i + '" aria-label="' + (i + 1) + '번 잔"><i class="ph-fill ph-pint-glass"></i>' + (i + 1) + '</button>').join('') + '</div><div class="gm-r" id="gm-r"></div>',
        foot: btn('show', '새로 하기', 'ghost') });
    },
    tap(b) {
      if (b.className || !this.left) return;
      const hit = this.bad.has(+b.dataset.c); b.className = hit ? 'x' : 'o';
      if (!hit) { el('gm-r').textContent = ''; buzz(20); return; }
      b.lastChild.textContent = '꽝'; this.left--; buzz([80, 60, 160]); beep(220, 350, 'sawtooth', .2);
      el('gm-r').textContent = '꽝! 방금 누른 사람이 한 잔' + (this.left ? '. 꽝이 ' + this.left + '잔 더 있어요' : '');
      if (!this.left) el('gm-ft').innerHTML = btn('show', '한 판 더') + PEN;
    },
  },
  point: {
    show() { const th = POINT[theme.point] ? theme.point : '설렘';
      frame({ name: '동시에 지목하기', rule: '제일 많이 지목받은 사람이 한 잔 마셔요', themes: Object.keys(POINT),
        stage: '<p class="gm-big gm-q">' + draw('point' + th, POINT[th]) + ' 것 같은 사람은 누구에요?</p><p class="gm-s">하나, 둘, 셋 하면 다 같이 손으로 가리키세요</p>', foot: btn('show', '다음 질문') + PEN }); },
  },
  truth: {
    show() { const th = TRUTH[theme.truth] ? theme.truth : '설레게';
      frame({ name: '진실게임', rule: '대답 못 하면 한 잔 마시기', themes: Object.keys(TRUTH),
        stage: '<p class="gm-big gm-q">' + draw('truth' + th, TRUTH[th]) + '</p><p class="gm-s">대답했으면 옆 사람한테 폰을 넘기고 다음 질문을 누르세요</p>', foot: btn('show', '다음 질문') + PEN }); },
  },
  word: {
    show() { const th = WORDS[theme.word] ? theme.word : '안주'; this.w = draw('word' + th, WORDS[th]);
      frame({ name: '초성 맞히기', rule: '아는 사람이 먼저 외치세요', themes: Object.keys(WORDS),
        stage: '<p class="gm-s" style="margin:0 0 10px">' + { '안주': '이 안주 이름은 뭘까요?', '운동': '이 운동 이름은 뭘까요?', '영화': '이 영화 제목은 뭘까요?' }[th] + '</p><p class="gm-big" style="font-size:clamp(' + (this.w.length > 5 ? '34px,12vw,52px' : '46px,16vw,70px') + ');letter-spacing:.04em">' + cho(this.w) + '</p><div class="gm-r" id="gm-r"></div>', foot: btn('answer', '정답 보기') }); },
    answer() { el('gm-r').innerHTML = '<span>' + this.w + '<span class="gm-s" style="display:block;font-weight:500;letter-spacing:0">맞힌 사람이 마실 사람을 한 명 고르세요</span></span>'; el('gm-ft').innerHTML = btn('show', '다음 문제'); },
  },
  // 둘이 같은 질문 다섯 개를 따로 고르고, 몇 개 같은지 본다
  tele: {
    show() {
      const th = TELE[theme.tele] ? theme.tele : '설렘'; this.qs = mix(TELE[th]).slice(0, 5); this.a = [[], []]; this.who = 0;
      frame({ name: '텔레파시', rule: '세 개 이상 같으면 둘이 러브샷, 아니면 둘 다 한 잔', themes: Object.keys(TELE),
        stage: '<p class="gm-big">첫 번째 사람 차례</p><p class="gm-s">상대한테 화면이 안 보이게 폰을 드세요. 둘 중에 더 좋은 쪽을 다섯 번 고르면 돼요</p>', foot: btn('ask', '고르기 시작') });
    },
    ask() {
      const mine = this.a[this.who], q = this.qs[mine.length]; G.querySelector('.gm-th').style.visibility = 'hidden';
      el('gm-st').innerHTML = '<p class="gm-s" style="margin:0 0 16px">' + '둘 중에 뭐가 더 좋아요? (' + (mine.length + 1) + ' / 5)</p><div class="gm-two"><button data-a="pick" data-v="0">' + q[0] + '</button><button data-a="pick" data-v="1">' + q[1] + '</button></div>';
      el('gm-ft').innerHTML = '';
    },
    pick(b) {
      const mine = this.a[this.who]; mine.push(+b.dataset.v); buzz(15);
      if (mine.length < 5) return this.ask();
      if (!this.who) { this.who = 1; el('gm-st').innerHTML = '<p class="gm-big">두 번째 사람 차례</p><p class="gm-s">이제 폰을 상대한테 넘기세요. 받은 사람도 똑같이 다섯 번 고르면 결과가 나와요</p>'; el('gm-ft').innerHTML = btn('ask', '받았어요, 고르기 시작'); return; }
      const [x, y] = this.a, n = x.filter((v, i) => v === y[i]).length;
      el('gm-st').innerHTML = '<p class="gm-big" id="gm-n">다섯 개 중에 ' + n + '개 같아요</p><p class="gm-r" style="margin-top:8px;min-height:0">' + (n >= 3 ? '둘이 러브샷 하세요' : '둘 다 한 잔 마셔요') + '</p><div class="gm-log t" style="max-height:none"><div style="border:0;color:var(--dim)"><span>첫 번째 사람</span><span>두 번째 사람</span></div>' +
        this.qs.map((q, i) => '<div' + (x[i] === y[i] ? ' class="same"' : '') + '><span>' + q[x[i]] + '</span><span>' + q[y[i]] + '</span></div>').join('') + '</div>';
      el('gm-ft').innerHTML = btn('show', '한 판 더') + PEN; buzz([40, 60, 120]);
    },
  },
  // 아이폰은 한 화면에서 손가락을 다섯 개까지만 읽는다
  finger: {
    show() {
      const two = theme.finger === '2명 뽑기', need = two ? 3 : 2;
      frame({ name: '손가락 뽑기', rule: '한 사람당 손가락 하나씩 올리고, 뽑힐 때까지 떼지 마세요', themes: ['1명 뽑기', '2명 뽑기'], stage: '<div class="gm-fing" id="gm-fing"><p class="gm-s" id="gm-fs" style="margin:0;font-size:17px"></p></div>', foot: '<p class="gm-s" id="gm-fr" style="margin:0;min-height:46px;text-align:center;font-size:17px;font-weight:700;color:var(--acc)"></p>' });
      el('gm-st').classList.add('full');
      const box = el('gm-fing'), say = el('gm-fs'), dots = new Map(); let done = false, lifted = false;
      const idle = () => { say.textContent = dots.size ? (two ? '세 명부터 할 수 있어요. 손가락을 더 올리세요' : '두 명부터 할 수 있어요. 손가락을 더 올리세요') : '여기에 손가락을 하나씩 올리세요'; };
      idle();
      const sync = e => {
        e.preventDefault(); const now = new Map([...e.touches].map(t => [t.identifier, t]));
        if (done) {   // 결과는 다시 올릴 때까지 남겨 둔다
          if (!now.size) { lifted = true; return; } if (!lifted) return;
          done = lifted = false; dots.forEach(d => d.remove()); dots.clear(); el('gm-fr').textContent = '';
        }
        const r = box.getBoundingClientRect(); let changed = false;
        dots.forEach((d, k) => { if (!now.has(k)) { d.remove(); dots.delete(k); changed = true; } });
        now.forEach((t, k) => { let d = dots.get(k); if (!d) { d = document.createElement('b'); box.append(d); dots.set(k, d); changed = true; buzz(15); } d.style.left = t.clientX - r.left + 'px'; d.style.top = t.clientY - r.top + 'px'; });
        if (!changed) return;
        stop(); if (dots.size < need) return idle();
        let n = 3; const count = () => {
          if (n) { say.innerHTML = '<span class="gm-tm" style="color:var(--mute)">' + n + '</span>'; n--; beep(660, 60); return later(count, 800); }
          done = true; const win = new Set(mix([...dots.keys()]).slice(0, two ? 2 : 1)); dots.forEach((d, k) => { d.className = win.has(k) ? 'w' : 'l'; }); say.textContent = ''; el('gm-fr').textContent = two ? '금색으로 뽑힌 두 사람이 러브샷 하세요' : '금색으로 뽑힌 사람이 한 잔 마셔요'; beep(990, 250, 'sine', .3); buzz([40, 60, 160]);
        };
        count();
      };
      ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(k => box.addEventListener(k, sync, { passive: false }));
    },
  },
  // 폰을 사이에 두고 마주 앉아 자기 쪽을 연타한다. 밀어낸 만큼 자기 칸이 커진다
  duel: {
    show() {
      frame({ name: '연타 대결', rule: '10초 동안 자기 쪽을 더 많이 누른 사람이 이겨요', stage: '<div class="gm-duel" id="gm-duel"><div><b>0</b><span>시작하면 이쪽을 빨리 누르세요</span></div><div><b>0</b><span>시작하면 이쪽을 빨리 누르세요</span></div></div>', foot: btn('go', '시작') });
      el('gm-st').classList.add('full'); this.on = false; this.c = [0, 0];
      [...el('gm-duel').children].forEach((d, i) => d.addEventListener('pointerdown', e => {
        e.preventDefault(); if (!this.on) return; this.c[i]++; d.firstChild.textContent = this.c[i]; this.push(); if (Math.abs(this.c[0] - this.c[1]) >= 25) this.end();
      }));
    },
    push() { const k = Math.max(-25, Math.min(25, this.c[0] - this.c[1])) / 25 * .8, [a, b] = el('gm-duel').children; a.style.flexGrow = 1 + k; b.style.flexGrow = 1 - k; },
    say(f) { [...el('gm-duel').children].forEach((d, i) => { d.lastChild.textContent = f(i); }); },
    go() {
      let n = 3; awake(); el('gm-ft').innerHTML = '';
      const count = () => {
        if (n) { this.say(() => n + '초 뒤에 시작해요'); n--; beep(660, 70); return later(count, 800); }
        this.on = true; beep(1100, 200); let left = 10; const tick = () => { this.say(() => left ? '남은 시간 ' + left + '초' : ''); if (!left--) return this.end(); later(tick, 1000); }; tick();
      };
      count();
    },
    end() {
      stop(); this.on = false; const [a, b] = this.c; buzz([80, 60, 160]); beep(300, 400, 'sawtooth', .2);
      this.say(i => a === b ? '비겼어요. 둘 다 한 잔 마셔요' : this.c[i] > this.c[1 - i] ? '이겼어요' : '졌어요. 한 잔 마셔요');
      later(() => { el('gm-ft').innerHTML = btn('show', '한 판 더') + PEN; }, 1200);   // 연타하던 손이 바로 누르지 않게
    },
  },
  time: {
    log: [], t0: 0,
    show() {
      this.t0 = 0;
      const goal = +(theme.time || '10초').replace(/\D/g, ''); if (this.goal !== goal) { this.goal = goal; this.log = []; }
      frame({ name: '시간 맞히기', rule: '속으로 세다가 ' + goal + '초가 됐다 싶을 때 멈추세요', themes: ['7초', '10초', '15초'],
        stage: '<div class="gm-tm" id="gm-tm">0.0</div><div class="gm-log" id="gm-log"></div>', foot: btn('hit', '시작') });
      this.list();
    },
    list() {
      const far = Math.max(...this.log.map(x => Math.abs(x - this.goal)));
      el('gm-log').innerHTML = this.log.map((x, i) => '<div' + (this.log.length > 1 && Math.abs(x - this.goal) === far ? ' class="far"' : '') + '><span>' + (i + 1) + '번째 사람</span><span>' + x.toFixed(2) + '초</span><span>' + (x < this.goal ? '-' : '+') + Math.abs(x - this.goal).toFixed(2) + '</span></div>').reverse().join('') + (this.log.length > 1 ? '<p class="gm-s" style="text-align:center">다 했으면 금색으로 표시된 사람이 한 잔 마셔요</p>' : '');
      el('gm-ft').innerHTML = btn('hit', this.log.length ? '다음 사람 시작' : '시작') + (this.log.length > 1 ? '<div class="row2" style="margin:0">' + btn('clear', '기록 지우기', 'ghost') + btn('wheel', '벌칙 룰렛', 'ghost') + '</div>' : '');
    },
    hit() {
      if (!this.t0) {
        this.t0 = performance.now(); awake(); G.querySelector('.gm-th').style.visibility = 'hidden'; el('gm-ft').innerHTML = btn('hit', '멈추기');
        const run = () => { const s = (performance.now() - this.t0) / 1000; el('gm-tm').textContent = s < 3 ? s.toFixed(1) : '?'; if (s < 3) later(run, 50); };
        return run();
      }
      const s = Math.round((performance.now() - this.t0) / 10) / 100; if (s < .5) return;   // 시작을 두 번 누른 것
      stop(); this.t0 = 0; this.log.push(s); el('gm-tm').textContent = s.toFixed(2); G.querySelector('.gm-th').style.visibility = ''; buzz(40); this.list();
    },
    clear() { this.log = []; this.show(); },
  },
};
theme.time = '10초';

export function openGame(id, box, o) {
  if (!G) {
    G = box;
    G.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return; const g = GAMES[cur], d = b.dataset;
      if (d.a === 'quit') return quit();
      if (d.a === 'how') return intro();
      if (d.a === 'begin') return g.show();
      if (d.a === 'wheel') { cur = 'wheel'; return GAMES.wheel.show(); }
      if (d.a) return g[d.a](b);
      if (d.th) { theme[cur] = d.th; return g.show(); }
      if (d.c) g.tap(b);
    });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && cur) awake(); });
  }
  still = o.still; quit = o.quit; cur = id; G.classList.remove('hide'); intro();
}
export function closeGame() { stop(); cur = null; GAMES.time.t0 = 0; if (lock) lock.release().catch(() => {}); lock = null; if (G) { G.classList.add('hide'); G.classList.remove('gm-boom'); G.innerHTML = ''; } }
