/* 미니게임 ① 계정 지키기 (2일차 끝)
   1라운드 포스트잇 수색 → 2라운드 가짜 메일 찾기 → 3라운드 승인 요청 폭탄
   기회(방패)는 판 전체에서 함께 써요. 보안 장비는 시작 화면에서 최대 2개 꺼내요.
   runAccountGame(opts) → Promise<{grade:'S'|'A'|'B'|'C', cleared, used:[gear id], lost}> */

const CSS = `
#mg{position:fixed;inset:0;z-index:36;display:flex;flex-direction:column;color:#fff;font-family:var(--body);opacity:0;transition:opacity .35s;
  background:radial-gradient(ellipse at 50% 0%,#2a2456,#141127 60%,#0d0b1c);padding:calc(var(--sat) + 8px) calc(var(--sar) + 12px) calc(var(--sab) + 8px) calc(var(--sal) + 12px)}
#mg.on{opacity:1}
#mg::before{content:"";position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(rgba(179,156,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(179,156,255,.06) 1px,transparent 1px);background-size:28px 28px}
.mgTop{position:relative;display:flex;align-items:center;gap:10px;height:38px;flex:none}
.mgTop .tt{font:400 17px var(--display);white-space:nowrap}
.mgTop .rd{padding:3px 10px;border-radius:999px;font:700 11px var(--body);background:rgba(179,156,255,.18);border:1px solid rgba(179,156,255,.4);white-space:nowrap}
.mgTop .tbar{flex:1;height:8px;border-radius:4px;background:rgba(255,255,255,.1);overflow:hidden;min-width:60px}
.mgTop .tbar i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#5ef2b0,#38e0cc);border-radius:4px;transform-origin:0 50%}
.mgTop .tbar.low i{background:linear-gradient(90deg,#ff6a5a,#ffb347)}
.mgTop .tnum{font:400 16px var(--display);min-width:34px;text-align:right;font-variant-numeric:tabular-nums}
.mgTop .lives{display:flex;gap:3px}
.mgTop .lives svg{width:20px;height:20px}
.mgTop .lives svg.gone{opacity:.2;filter:grayscale(1)}
.mgTop button{border:0;cursor:pointer;height:32px;border-radius:10px;padding:0 10px;font:700 12px var(--body);color:#fff;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16)}
.mgTop button.hint{color:#3a2a00;background:#ffcf6a;border-color:#ffcf6a}
.mgTop button.hint:disabled{opacity:.3}
.mgTop .cnt{font:700 12px var(--body);color:#ffcf6a;white-space:nowrap}
.mgBody{position:relative;flex:1;min-height:0;margin-top:6px}
.mgMsg{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%) scale(.9);z-index:9;opacity:0;pointer-events:none;transition:.25s;text-align:center;
  padding:12px 24px;border-radius:18px;background:rgba(16,14,34,.92);border:1px solid rgba(255,255,255,.18);box-shadow:0 14px 34px rgba(0,0,0,.5)}
.mgMsg.on{opacity:1;transform:translate(-50%,-50%) scale(1)}
.mgMsg b{display:block;font:400 26px var(--display)}.mgMsg span{display:block;margin-top:4px;font:500 13px/1.6 var(--body);color:#ddd8ee;word-break:keep-all}
.mgFlash{position:absolute;inset:0;z-index:8;pointer-events:none;border-radius:14px;box-shadow:inset 0 0 0 4px #ff6a5a,inset 0 0 60px rgba(255,80,60,.45);opacity:0}
.mgFlash.on{animation:mgf .45s}@keyframes mgf{30%{opacity:1}}
.mgTip{position:absolute;z-index:7;left:50%;bottom:4px;transform:translateX(-50%);padding:5px 14px;border-radius:999px;font:600 12px var(--body);background:rgba(16,14,34,.9);border:1px solid rgba(255,255,255,.15);white-space:nowrap;opacity:0;transition:.2s;pointer-events:none}
.mgTip.on{opacity:1}
/* 시작 화면 */
.mgPrep{position:absolute;inset:0;display:grid;grid-template-columns:1fr 1.15fr;gap:14px;align-items:center}
.mgPrep h2{margin:0 0 4px;font:400 26px var(--display)}
.mgPrep p{margin:0 0 10px;font:500 12.5px/1.6 var(--body);color:#cfc8e8;word-break:keep-all}
.mgRounds{display:grid;gap:6px}
.mgRounds>div{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.06);font:600 13px var(--body)}
.mgRounds>div i{flex:none;width:24px;height:24px;border-radius:8px;display:grid;place-items:center;font:700 12px var(--body);font-style:normal;color:#1b1530;background:#b39cff}
.mgRounds small{display:block;font:500 11px var(--body);color:#bdb6d6}
.mgGear h3{margin:0 0 6px;font:400 16px var(--display)}.mgGear h3 small{font:600 11px var(--body);color:#bdb6d6;margin-left:6px}
.mgGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.mgGrid button{position:relative;display:flex;align-items:center;gap:7px;padding:7px 8px;border-radius:12px;cursor:pointer;text-align:left;color:#fff;background:rgba(255,255,255,.06);border:1.5px solid rgba(255,255,255,.12)}
.mgGrid button img{width:34px;height:34px;border-radius:9px;flex:none}
.mgGrid button b{display:block;font:700 11.5px/1.25 var(--body);word-break:keep-all}
.mgGrid button span{display:block;font:600 10.5px var(--body);color:#5ef2b0}
.mgGrid button em{position:absolute;top:-7px;right:-4px;padding:1px 7px;border-radius:999px;font:700 9.5px var(--body);font-style:normal;color:#3a2a00;background:#ffcf6a}
.mgGrid button.sel{border-color:#5ef2b0;background:rgba(94,242,176,.14);box-shadow:0 0 14px rgba(94,242,176,.25)}
.mgNone{padding:14px;border-radius:12px;background:rgba(255,255,255,.05);font:500 12.5px/1.6 var(--body);color:#bdb6d6;word-break:keep-all}
.mgGo{margin-top:10px;width:100%;border:0;cursor:pointer;padding:11px;border-radius:14px;font:400 18px var(--display);color:#fff;background:linear-gradient(180deg,#7c5cff,#5c40dc);box-shadow:0 6px 18px rgba(124,92,255,.4)}
/* 1라운드 사무실 */
.office{position:absolute;inset:0;border-radius:14px;overflow:hidden;background:linear-gradient(180deg,#3b3f52 0 15%,#bfb3a3 15% 100%)}
.office .board{position:absolute;left:28%;top:1.5%;width:44%;height:11%;border-radius:4px;background:#f4f4ef;box-shadow:0 2px 0 #888 inset,0 3px 6px rgba(0,0,0,.3)}
.office .board::after{content:"이번 주: 보안 점검 · 금요일 회식";position:absolute;left:4%;top:24%;font:700 clamp(8px,1.4vw,11px) var(--body);color:#4a6fb0}
.desk{position:absolute;top:22%;width:44%;height:70%;border-radius:10px;background:linear-gradient(180deg,#a6825e,#8d6a48);box-shadow:0 8px 0 #6d5034,0 14px 20px rgba(0,0,0,.35)}
.desk.l{left:3.5%}.desk.r{right:3.5%}
.mon{position:absolute;left:24%;top:6%;width:52%;height:34%;border-radius:6px;background:#1d2030;border:4px solid #2c2f3d;box-shadow:0 4px 8px rgba(0,0,0,.35)}
.mon::before{content:"";position:absolute;inset:6% 5%;border-radius:3px;background:linear-gradient(160deg,#2f6fb0,#3c3f9a)}
.mon::after{content:"";position:absolute;left:44%;bottom:-16%;width:12%;height:14%;background:#2c2f3d}
.kbd{position:absolute;left:22%;top:52%;width:46%;height:15%;border-radius:5px;background:repeating-linear-gradient(90deg,#d9dbe2 0 8%,#c4c7d0 8% 9%),#d9dbe2;box-shadow:0 3px 0 #9aa0ad;z-index:3}
.pad{position:absolute;left:72%;top:52%;width:20%;height:22%;border-radius:8px;background:#2e3448;z-index:2}
.mouse{position:absolute;left:78%;top:57%;width:7%;height:11%;border-radius:40% 40% 45% 45%;background:#e9ebf0;z-index:4}
.mug{position:absolute;left:6%;top:56%;width:10%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#5a3a22 45%,#f2efe9 47%);box-shadow:0 2px 4px rgba(0,0,0,.3);z-index:3}
.cal{position:absolute;left:5%;top:14%;width:14%;height:20%;border-radius:4px;background:#fff;border-top:6px solid #e05a4a;box-shadow:0 3px 6px rgba(0,0,0,.25);z-index:2}
.cal::after{content:"12";position:absolute;inset:0;display:grid;place-items:center;font:400 clamp(10px,2vw,16px) var(--display);color:#333}
.plant{position:absolute;right:5%;top:12%;width:12%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 40% 40%,#6fcf72,#2f8a46);box-shadow:0 0 0 4px #c4703f;z-index:2}
.drawer{position:absolute;left:30%;bottom:4%;width:40%;height:12%;border-radius:4px;background:#7a5a3d;box-shadow:inset 0 2px 0 rgba(0,0,0,.2);z-index:2}
.drawer::after{content:"";position:absolute;left:40%;top:40%;width:20%;height:20%;border-radius:3px;background:#c9b08a}
.note{position:absolute;width:12.5%;aspect-ratio:1;padding:3px;border:0;cursor:pointer;border-radius:2px;font:700 clamp(7px,1.25vw,10.5px)/1.2 'Jua',var(--body);color:#3a3020;word-break:keep-all;
  box-shadow:0 3px 5px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;text-align:center;transition:transform .15s}
.note.y{background:#ffe36e}.note.p{background:#ffb0c8}.note.m{background:#a8f0d4}.note.b{background:#b8dcff}
.note.under{z-index:1}.note.top{z-index:5}
.note.gone{animation:peel .5s forwards;pointer-events:none}
@keyframes peel{40%{transform:translateY(-14px) rotate(-18deg) scale(1.1)}100%{transform:translateY(-60px) rotate(-30deg) scale(.3);opacity:0}}
.note.bad{animation:shake .35s}
@keyframes shake{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.note.glow,.seg.glow,.notif.glow,.realBtn.glow{animation:glow .6s 3}
@keyframes glow{50%{box-shadow:0 0 0 4px #ffcf6a,0 0 24px #ffcf6a}}
/* 2라운드 메일 */
.mail{position:absolute;inset:0;display:grid;grid-template-columns:150px 1fr;gap:8px}
.inbox{border-radius:14px;background:rgba(255,255,255,.06);padding:8px;display:flex;flex-direction:column;gap:5px;overflow:hidden}
.inbox div{padding:6px 8px;border-radius:9px;font:600 10.5px/1.35 var(--body);color:#bdb6d6;background:rgba(255,255,255,.04)}
.inbox div.cur{color:#fff;background:rgba(179,156,255,.22);border:1px solid rgba(179,156,255,.5)}
.inbox div b{display:block;font:700 11px var(--body);color:inherit}
.mview{position:relative;border-radius:14px;background:#f7f6fb;color:#26222f;padding:12px 16px;display:flex;flex-direction:column;gap:6px;overflow:hidden}
.mview .hd{display:flex;flex-direction:column;gap:3px;padding-bottom:8px;border-bottom:1px solid #e2dfea}
.mview .row{display:flex;gap:6px;font:600 12px var(--body);color:#6f6680;align-items:baseline}
.mview .sub{font:700 15px var(--body);color:#26222f}
.seg{cursor:pointer;border-radius:6px;padding:1px 3px;transition:background .15s}
.seg:active{background:#e8e2fb}
.seg.found{background:#ffd9d4;color:#b0261a;box-shadow:inset 0 -2px 0 #ff6a5a}
.seg.okk{background:#d6f5e8}
.seg.bad{animation:shake .35s;background:#ffe3e0}
.mbody{font:500 13px/1.75 var(--body);word-break:keep-all}
.mbody .btn{display:inline-block;margin-top:2px;padding:6px 14px;border-radius:8px;background:#3d7fe0;color:#fff;font:700 12.5px var(--body)}
.mbody .url{display:block;font:600 11px var(--body);color:#8a8199}
.mbody .att{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:8px;background:#ece9f4;font:600 12px var(--body)}
.why2{position:absolute;right:10px;bottom:10px;display:flex;flex-direction:column;gap:4px;align-items:flex-end;max-width:58%}
.why2 span{padding:4px 10px;border-radius:999px;font:700 10.5px var(--body);background:#26222f;color:#ffd0c8;animation:cin .3s}
@keyframes cin{from{opacity:0;transform:translateY(6px)}}
.realBtn{align-self:flex-start;margin-top:auto;border:0;cursor:pointer;padding:9px 16px;border-radius:11px;font:700 13px var(--body);color:#fff;background:#1fa98f;box-shadow:0 4px 10px rgba(31,169,143,.35)}
/* 3라운드 승인 요청 */
.mfa{position:absolute;inset:0;display:grid;grid-template-columns:1fr 1.15fr;gap:12px;align-items:stretch}
.lap{position:relative;border-radius:14px;background:linear-gradient(180deg,#2b2f45,#1d2032);border:1px solid rgba(255,255,255,.12);padding:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center}
.lap small{font:700 11px var(--body);color:#9fdcff;letter-spacing:.06em}
.lap .st{font:600 13px/1.5 var(--body);color:#cfc8e8;word-break:keep-all}
.lap .num{font:400 52px/1 var(--display);color:#5fffe0;text-shadow:0 0 18px rgba(95,255,224,.6);letter-spacing:.08em;min-height:52px}
.lap .num.idle{color:#5a5672;text-shadow:none;font-size:20px;display:grid;place-items:center}
.lap .rule{margin-top:4px;font:600 11px/1.5 var(--body);color:#ffcf6a;word-break:keep-all}
.phone{position:relative;border-radius:22px;background:#0c0b16;border:3px solid #3a3752;padding:10px 10px;overflow:hidden;display:flex;flex-direction:column;gap:6px}
.phone .ph{font:700 10.5px var(--body);color:#8f88aa;text-align:center}
.notif{position:relative;border-radius:14px;background:rgba(255,255,255,.95);color:#26222f;padding:7px 9px;display:grid;grid-template-columns:1fr auto;gap:2px 8px;align-items:center;animation:nin .25s;overflow:hidden}
@keyframes nin{from{opacity:0;transform:translateY(-10px)}}
.notif b{font:700 11.5px var(--body)}.notif span{grid-column:1;font:600 10.5px var(--body);color:#6f6680}
.notif .n{font:700 12px var(--body);color:#26222f}.notif.otp .n.hit{color:#fff;background:#1fa98f;padding:0 5px;border-radius:5px}
.notif .bt{grid-row:1/3;grid-column:2;display:flex;gap:5px}
.notif .bt button{border:0;cursor:pointer;padding:7px 10px;border-radius:9px;font:700 12px var(--body);color:#fff}
.notif .bt .no{background:#8a8199}.notif .bt .yes{background:#3d7fe0}
.notif .life{position:absolute;left:0;bottom:0;height:3px;background:#ffb347;transform-origin:0 50%}
.notif.out{animation:nout .3s forwards}@keyframes nout{to{opacity:0;transform:translateX(30px)}}
.notif.okk{background:#d6f5e8}.notif.bad{background:#ffd9d4}
/* 결과 */
.mgRes{position:absolute;inset:0;display:grid;grid-template-columns:auto 1fr;gap:18px;align-items:center;padding:0 8px}
.grade{width:120px;height:120px;border-radius:30px;display:grid;place-items:center;font:400 72px var(--display);color:#16131f;box-shadow:0 0 40px var(--g);background:var(--g);animation:gin .6s cubic-bezier(.3,1.5,.5,1)}
@keyframes gin{from{transform:scale(.3) rotate(-20deg);opacity:0}}
.mgRes h2{margin:0;font:400 24px var(--display)}
.mgRes .rr{display:grid;gap:5px;margin-top:8px}
.mgRes .rr div{display:flex;gap:8px;align-items:flex-start;padding:6px 10px;border-radius:11px;background:rgba(255,255,255,.06);font:500 12px/1.5 var(--body);word-break:keep-all}
.mgRes .rr div i{flex:none;font-style:normal;font:700 12px var(--body)}
.mgRes .nt{margin-top:7px;font:600 12px var(--body);color:#ffcf6a}
@media (max-height:430px){.mgPrep h2{font-size:22px}.mgRounds>div{padding:6px 10px}.grade{width:96px;height:96px;font-size:58px}.mail{grid-template-columns:120px 1fr}.mview{padding:9px 13px;gap:4px}.mbody{font-size:12.5px;line-height:1.65}.lap .num{font-size:44px}}
`;

const SHIELD = '<svg viewBox="0 0 24 24"><path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5z" fill="#5ef2b0" stroke="#1e8f6a" stroke-width="1.5"/><path d="M8.5 12l2.5 2.5 4.5-5" fill="none" stroke="#0f4d39" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const EFFECT = { otp: '기회 +1', bio: '기회 +1', log: '시간 +10초', acl: '시간 +10초', enc: '힌트 1번', bak: '실패 한 번 다시' };
const MATCH = { otp: true };
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = ms => new Promise(r => setTimeout(r, ms));

export function runAccountGame(o) {
  const { bag, flags, diff, isPaused, onPause, sound, GEAR, gearIcon } = o;
  if (!document.getElementById('mgCss')) { const st = document.createElement('style'); st.id = 'mgCss'; st.textContent = CSS; document.head.appendChild(st); }
  const root = document.createElement('div'); root.id = 'mg'; document.body.appendChild(root);
  root.innerHTML = `<div class="mgTop"><span class="tt">계정 지키기 훈련</span><span class="rd" id="mgRd">준비</span><span class="cnt" id="mgCnt"></span>
    <div class="tbar" id="mgTb"><i></i></div><span class="tnum" id="mgTn"></span><div class="lives" id="mgLv"></div>
    <button type="button" class="hint" id="mgHint" style="display:none">힌트</button><button type="button" id="mgPause">Ⅱ</button></div>
    <div class="mgBody" id="mgB"></div>`;
  requestAnimationFrame(() => root.classList.add('on'));
  const $ = id => root.querySelector('#' + id), B = $('mgB');
  $('mgPause').onclick = () => onPause && onPause();
  ['mgTb', 'mgTn', 'mgLv'].forEach(id => $(id).style.visibility = 'hidden');

  let lives = 3, lost = 0, hints = 0, bakLeft = 0, extraT = 0, otpBoost = false;
  const used = [];
  const drawLives = () => { $('mgLv').innerHTML = Array.from({ length: Math.max(lives + lost, lives) }, (_, i) => SHIELD.replace('<svg', `<svg class="${i < lives ? '' : 'gone'}"`)).join(''); };
  const msg = (b, span, ms = 1300) => new Promise(r => { const m = document.createElement('div'); m.className = 'mgMsg'; m.innerHTML = `<b>${b}</b>${span ? `<span>${span}</span>` : ''}`; B.appendChild(m); requestAnimationFrame(() => m.classList.add('on')); setTimeout(() => { m.classList.remove('on'); setTimeout(() => { m.remove(); r(); }, 250); }, ms); });
  const tip = t => { let el = B.querySelector('.mgTip'); if (!el) { el = document.createElement('div'); el.className = 'mgTip'; B.appendChild(el); } el.textContent = t; el.classList.add('on'); clearTimeout(tip.t); tip.t = setTimeout(() => el.classList.remove('on'), 1600); };
  const hurt = (why) => { lives--; lost++; drawLives(); sound.play('alert'); if (navigator.vibrate) navigator.vibrate([40, 30, 40]);
    let f = B.querySelector('.mgFlash'); if (!f) { f = document.createElement('div'); f.className = 'mgFlash'; B.appendChild(f); } f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); if (why) tip(why); };
  const setHintBtn = () => { const h = $('mgHint'); h.style.display = hints > 0 || h.dataset.used ? '' : 'none'; h.disabled = hints <= 0; h.textContent = hints > 0 ? `힌트 ${hints}` : '힌트 없음'; };

  /* 라운드 타이머: 일시정지 중에는 멈춰요 */
  function timer(sec, onEnd) {
    let left = sec, last = performance.now(), dead = false; const tb = $('mgTb'), tn = $('mgTn');
    ['mgTb', 'mgTn'].forEach(id => $(id).style.visibility = '');
    const tick = now => { if (dead) return; const dt = Math.min(0.1, (now - last) / 1000); last = now; if (!isPaused()) left -= dt;
      tb.querySelector('i').style.transform = `scaleX(${Math.max(0, left / sec)})`; tb.classList.toggle('low', left < 5); tn.textContent = Math.max(0, left).toFixed(0);
      if (left <= 0) { dead = true; onEnd(); return; } requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    return { stop() { dead = true; }, get left() { return left; }, add(s) { left += s; } };
  }
  /* 게임 시계(일시정지 반영) */
  const clock = { t: 0, last: performance.now() };
  (function ck(now) { if (!root.isConnected) return; const dt = Math.min(0.1, (now - clock.last) / 1000); clock.last = now; if (!isPaused()) clock.t += dt; requestAnimationFrame(ck); })(performance.now());
  const after = (sec, fn) => { const at = clock.t + sec; const w = () => { if (!root.isConnected) return; if (clock.t >= at) fn(); else requestAnimationFrame(w); }; requestAnimationFrame(w); };

  const T0 = diff === 'easy' ? 5 : diff === 'hard' ? -4 : 0;

  /* ---------- 시작 화면: 장비 꺼내기 ---------- */
  function prep() {
    return new Promise(res => {
      const sel = new Set(), ids = [...new Set(bag)];
      $('mgRd').textContent = '준비';
      B.innerHTML = `<div class="mgPrep"><div><h2>계정 지키기 훈련</h2><p>오늘 겪은 일을 세 판으로 다시 막아 봐요. 잘할수록 오늘 밤 공격 피해가 줄어요.</p>
        <div class="mgRounds"><div><i>1</i><span>포스트잇 수색<small>비밀번호가 적힌 메모만 찾아 떼어 내요</small></span></div>
        <div><i>2</i><span>가짜 메일 찾기<small>수상한 곳을 눌러 찾아요. 진짜 메일도 섞여 있어요</small></span></div>
        <div><i>3</i><span>승인 요청 폭탄<small>노트북 번호와 맞는 요청만 승인해요</small></span></div></div></div>
        <div class="mgGear"><h3>보안 장비 꺼내기<small>최대 2개 · 쓰면 가방에서 사라져요</small></h3>
        ${ids.length ? `<div class="mgGrid">${ids.map(id => `<button type="button" data-id="${id}"><img src="${gearIcon(id)}" alt=""><div><b>${GEAR[id].name}</b><span>${MATCH[id] ? EFFECT[id].replace('+1', '+2') : EFFECT[id]}</span></div>${MATCH[id] ? '<em>딱 맞아요 ×2</em>' : ''}</button>`).join('')}</div>` : '<div class="mgNone">가방에 보안 장비가 없어요. 장비 없이 도전해요.</div>'}
        <button type="button" class="mgGo" id="mgGo">훈련 시작</button></div></div>`;
      const grid = B.querySelector('.mgGrid');
      if (grid) grid.onclick = e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.id;
        if (sel.has(id)) sel.delete(id); else { if (sel.size >= 2) { tip('장비는 2개까지 꺼낼 수 있어요'); sound.play('page'); return; } sel.add(id); }
        b.classList.toggle('sel', sel.has(id)); sound.play('click'); };
      $('mgGo').onclick = () => { sound.play('go');
        for (const id of sel) { used.push(id);
          if (id === 'otp') { lives += 2; otpBoost = true; } if (id === 'bio') lives += 1;
          if (id === 'log' || id === 'acl') extraT += 10; if (id === 'enc') hints += 1; if (id === 'bak') bakLeft += 1; }
        if (diff === 'easy') lives += 1;
        $('mgLv').style.visibility = ''; drawLives(); $('mgHint').dataset.used = hints ? '1' : ''; setHintBtn(); res(); };
    });
  }

  /* ---------- 1라운드: 포스트잇 수색 ---------- */
  function round1() {
    return new Promise(res => {
      const SPOTS = [ // [desk, left%, top%, rot, layer]  layer under = 키보드·패드 밑에 살짝 보여요
        ['l', 66, 3, -6, 'top'], ['l', 20, 8, 4, 'top'], ['l', 40, 60, 8, 'under'], ['l', 74, 63, -4, 'under'], ['l', 4, 36, -8, 'top'], ['l', 80, 30, 6, 'top'], ['l', 8, 78, 5, 'top'], ['l', 72, 82, -10, 'top'],
        ['r', 66, 3, 5, 'top'], ['r', 20, 8, -4, 'top'], ['r', 40, 60, -8, 'under'], ['r', 74, 63, 4, 'under'], ['r', 4, 36, 7, 'top'], ['r', 80, 30, -6, 'top'], ['r', 8, 78, -5, 'top'], ['r', 72, 82, 9, 'top'],
        ['w', 22, 34, -3, 'top'], ['w', 70, 34, 4, 'top'],
      ];
      const PW = shuffle(['PW: Loop!2026', '비번 kim0315', 'admin / 1234', 'VPN shin#0907', '인트라넷 qwer!', '메일 비번 sky77', '와이파이 loop5G!!', '서버 root99']);
      const DECOY = shuffle(['점심 김밥', '3시 회의', '택배 수령', '우유 사기', '보고서 금요일까지', '화이팅 ☺', '회의실 B', '생일 케이크']);
      const nPw = 5 + (flags.share ? 1 : 0), nDe = 4;
      const notes = [...PW.slice(0, nPw).map(t => ({ t, pw: true })), ...(flags.share ? [] : []), ...DECOY.slice(0, nDe).map(t => ({ t, pw: false }))];
      if (flags.share) notes[0].t = '팀장님 계정 PW Hong!77';
      const spots = shuffle(SPOTS).slice(0, notes.length), colors = ['y', 'p', 'm', 'b'];
      B.innerHTML = `<div class="office"><div class="board"></div>
        ${['l', 'r'].map(d => `<div class="desk ${d}" data-d="${d}"><div class="mon"></div><div class="cal"></div><div class="plant"></div><div class="kbd"></div><div class="pad"></div><div class="mouse"></div><div class="mug"></div><div class="drawer"></div></div>`).join('')}</div>`;
      const office = B.querySelector('.office');
      let found = 0; const all = [];
      notes.forEach((n, i) => { const [d, x, y, r, layer] = spots[i]; const el = document.createElement('button'); el.type = 'button';
        el.className = `note ${pick(colors)} ${layer}`; el.textContent = n.t; el.style.left = x + '%'; el.style.top = y + '%'; el.style.transform = `rotate(${r}deg)`;
        if (d === 'w') { el.style.top = (y * 0.3) + '%'; el.style.width = '6.5%'; office.appendChild(el); el.style.left = x + '%'; el.style.top = '2.2%'; el.style.fontSize = '7px'; }
        else office.querySelector(`.desk[data-d="${d}"]`).appendChild(el);
        el.onclick = () => { if (el.classList.contains('gone') || done) return;
          if (n.pw) { el.classList.add('gone'); found++; sound.play('store'); if (navigator.vibrate) navigator.vibrate(10); $('mgCnt').textContent = `찾은 메모 ${found}/${nPw}`; if (found >= nPw) finish(true); }
          else { el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad'); hurt('비밀번호가 아닌 메모예요'); if (lives <= 0) finish(false); } };
        n.el = el; all.push(n); });
      $('mgCnt').textContent = `찾은 메모 0/${nPw}`;
      let done = false; const tm = timer(20 + extraT + T0, () => finish(false));
      $('mgHint').onclick = () => { if (hints <= 0 || done) return; const left = all.filter(n => n.pw && !n.el.classList.contains('gone')); if (!left.length) return; hints--; setHintBtn(); const el = pick(left).el; el.classList.remove('glow'); void el.offsetWidth; el.classList.add('glow'); sound.play('notify'); };
      function finish(ok) { if (done) return; done = true; tm.stop(); $('mgCnt').textContent = ''; res({ ok, found, total: nPw }); }
    });
  }

  /* ---------- 2라운드: 가짜 메일 찾기 ---------- */
  const MAILS = {
    fake1: { from: '인사팀 <hr@1ooplab.co.kr>', fromSus: '보낸 주소에 숫자 1이 섞였어요 (looplab → 1ooplab)', sub: '[긴급] 12월 급여 명세서 확인',
      body: [['안녕하세요, 인사팀입니다.'], ['12월 급여 명세서가 발송되었습니다.'], ['오늘 18시까지 확인하지 않으면 급여 지급이 보류됩니다.', '겁을 주며 서두르게 만들어요'],
        ['<span class="btn">급여 명세서 보기</span><span class="url">연결 주소: looplab-pay.xyz/login</span>', '회사 주소가 아닌 곳으로 연결돼요'], ['인사팀 강차단 드림']] },
    fake2: { from: 'IT 지원팀 <it-help@looplab-support.com>', fromSus: '회사 주소(looplab.co.kr)가 아니에요', sub: '계정 보안 점검 안내',
      body: [['안녕하세요, IT 지원팀입니다.'], ['보안 점검을 위해 현재 비밀번호를 적어 회신해 주세요.', '비밀번호를 묻는 회사 메일은 없어요'],
        ['<span class="att">📎 점검양식.pdf.exe</span>', '문서처럼 보이는 실행 파일이에요'], ['IT 지원팀 드림']] },
    real: { from: '인사팀 <hr@looplab.co.kr>', sub: '12월 급여 명세서 안내',
      body: [['안녕하세요, 인사팀입니다.'], ['12월 급여 명세서는 사내 인트라넷 [급여] 메뉴에서 확인할 수 있어요.'], ['링크는 따로 보내지 않아요.'], ['인사팀 강차단 드림']] },
  };
  function round2() {
    return new Promise(res => {
      const order = ['fake1', Math.random() < 0.5 ? 'real' : 'fake2']; let idx = 0, done = false, mailsOk = 0;
      const tm = timer(26 + extraT + T0, () => finish(false));
      function show() {
        const k = order[idx], M = MAILS[k], segs = [];
        const seg = (html, sus) => { segs.push({ sus }); return `<span class="seg" data-i="${segs.length - 1}">${html}</span>`; };
        const head = `<div class="hd"><div class="row">보낸 사람 ${seg(M.from.replace(/</g, '&lt;').replace(/>/g, '&gt;'), M.fromSus)}</div><div class="row">받는 사람 <span>전 직원</span></div><div class="sub">${seg(M.sub)}</div></div>`;
        const body = `<div class="mbody">${M.body.map(([h, sus]) => `<div>${seg(h, sus)}</div>`).join('')}</div>`;
        const need = segs.filter(s => s.sus).length;
        B.innerHTML = `<div class="mail"><div class="inbox"><div class="${idx === 0 ? 'cur' : ''}"><b>${MAILS[order[0]].sub}</b>${MAILS[order[0]].from.split('<')[0]}</div><div class="${idx === 1 ? 'cur' : ''}"><b>${MAILS[order[1]].sub}</b>${MAILS[order[1]].from.split('<')[0]}</div><div>주간 회의록 공유</div><div>사내 동호회 안내</div></div>
          <div class="mview">${head}${body}<button type="button" class="realBtn">수상한 곳 없음 · 진짜 메일이에요</button><div class="why2"></div></div></div>`;
        let got = 0; $('mgCnt').textContent = `메일 ${idx + 1}/2`;
        const view = B.querySelector('.mview');
        view.onclick = e => { if (done) return; const el = e.target.closest('.seg'); if (!el || el.classList.contains('found')) return; const s = segs[+el.dataset.i];
          if (s.sus) { el.classList.add('found'); got++; sound.play('store'); const w = document.createElement('span'); w.textContent = s.sus; view.querySelector('.why2').appendChild(w);
            if (got >= need) { mailsOk++; next(); } }
          else { el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad'); hurt(k === 'real' ? '이 부분은 정상이에요' : '여기는 수상한 곳이 아니에요'); if (lives <= 0) finish(false); } };
        view.querySelector('.realBtn').onclick = e => { e.stopPropagation(); if (done) return;
          if (k === 'real') { sound.play('done'); mailsOk++; tip('맞아요, 진짜 메일이에요'); next(); }
          else hurt('수상한 곳이 아직 남아 있어요'), lives <= 0 && finish(false); };
        $('mgHint').onclick = () => { if (hints <= 0 || done) return; hints--; setHintBtn(); sound.play('notify');
          if (k === 'real') { const b = view.querySelector('.realBtn'); b.classList.remove('glow'); void b.offsetWidth; b.classList.add('glow'); return; }
          const left = [...view.querySelectorAll('.seg')].filter(el => segs[+el.dataset.i].sus && !el.classList.contains('found')); if (left.length) { const el = left[0]; el.classList.remove('glow'); void el.offsetWidth; el.classList.add('glow'); } };
      }
      function next() { idx++; if (idx >= order.length) return setTimeout(() => finish(true), 700); setTimeout(() => { if (!done) show(); }, 900); }
      function finish(ok) { if (done) return; done = true; tm.stop(); $('mgCnt').textContent = ''; res({ ok, found: mailsOk, total: 2 }); }
      show();
    });
  }

  /* ---------- 3라운드: 승인 요청 폭탄 ---------- */
  function round3() {
    return new Promise(res => {
      B.innerHTML = `<div class="mfa"><div class="lap"><small>홍 팀장 노트북</small><div class="num idle" id="mgNum">대기 중</div><div class="st" id="mgSt">지금은 로그인하지 않았어요</div>
        <div class="rule">노트북 번호와 같은 번호 · 같은 장소 요청만 승인!<br>나머지는 모두 거절해요.</div></div>
        <div class="phone" id="mgPh"><div class="ph">홍 팀장 휴대폰 · 로그인 승인 요청</div></div></div>`;
      const ph = $('mgPh'), dur = 22 + extraT + T0, fast = flags.approve ? 0.8 : 1;
      let curNum = null, done = false, okReal = 0, realN = 0, wrong = 0, miss = 0;
      const reals = [0.18, 0.5, 0.8].map(f => f * dur);
      const tm = timer(dur, () => finish());
      const PLACES = ['경기 화성', '경기 화성', '서울 강남'], FAR = ['러시아 모스크바', '브라질 상파울루', '미국 오하이오', '베트남 하노이'];
      const rnd2 = () => String(10 + Math.floor(Math.random() * 90));
      function spawn(real) {
        let num, place, time = '방금', kind = 'num';
        if (real) { num = curNum; place = '경기 화성'; }
        else { const r = Math.random(); if (r < 0.35) { num = curNum && Math.random() < 0.3 ? curNum : rnd2(); place = pick(FAR); time = pick(['새벽 3:12', '방금']); }
          else if (r < 0.7) { do num = rnd2(); while (num === curNum); place = pick(PLACES); }
          else { kind = 'none'; place = pick([...PLACES, ...FAR]); } }
        if (!ph.isConnected) return;
        const el = document.createElement('div'); el.className = 'notif' + (otpBoost ? ' otp' : '');
        el.innerHTML = `<b>🔐 루프랩 로그인 요청</b><span>${kind === 'none' ? '<span class="n">번호 없음</span> · 승인하시겠어요?' : `번호 <span class="n">${num}</span> · ${place} · ${time}`}</span>
          <div class="bt"><button type="button" class="no">거절</button><button type="button" class="yes">승인</button></div><i class="life"></i>`;
        if (otpBoost && kind === 'num' && num === curNum && place === '경기 화성') el.querySelector('.n').classList.add('hit');
        const good = real; let handled = false;
        ph.insertBefore(el, ph.children[1] || null); while (ph.querySelectorAll('.notif').length > 4) ph.lastElementChild.remove();
        const life = 3.6, born = clock.t; const lf = el.querySelector('.life');
        (function an() { if (handled || !el.isConnected) return; const k = 1 - (clock.t - born) / life; lf.style.transform = `scaleX(${Math.max(0, k)})`; if (k <= 0) { handled = true; if (good) { miss++; tip('진짜 로그인을 놓쳤어요'); } el.classList.add('out'); setTimeout(() => el.remove(), 300); return; } requestAnimationFrame(an); })();
        el.querySelector('.yes').onclick = () => { if (handled || done) return; handled = true;
          if (good) { okReal++; el.classList.add('okk'); sound.play('done'); } else { wrong++; el.classList.add('bad'); hurt('공격자 요청을 승인했어요!'); if (lives <= 0) finish(); }
          setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 350); };
        el.querySelector('.no').onclick = () => { if (handled || done) return; handled = true;
          if (good) { miss++; tip('내 로그인이었어요. 번호가 같았어요'); sound.play('page'); } else { sound.play('click'); el.classList.add('okk'); }
          setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 250); };
      }
      function loopFake() { if (done) return; spawn(false); const elapsed = dur - tm.left; const gap = Math.max(0.75, (1.5 - elapsed / dur * 0.7) * fast); after(gap, loopFake); }
      after(0.8, loopFake);
      reals.forEach(at => after(at, () => { if (done) return; realN++; curNum = rnd2(); $('mgNum').textContent = curNum; $('mgNum').classList.remove('idle'); $('mgSt').textContent = '로그인 중… 휴대폰에서 이 번호를 확인하세요'; sound.play('notify');
        after(0.5, () => !done && spawn(true)); after(3.9, () => { if (done) return; curNum = null; $('mgNum').textContent = '대기 중'; $('mgNum').classList.add('idle'); $('mgSt').textContent = '지금은 로그인하지 않았어요'; }); }));
      function finish() { if (done) return; done = true; tm.stop(); $('mgCnt').textContent = ''; res({ ok: lives > 0 && wrong === 0 && okReal >= 2, found: okReal, total: 3, wrong }); }
    });
  }

  /* ---------- 진행 ---------- */
  const ROUNDS = [
    { name: '포스트잇 수색', rule: '비밀번호가 적힌 메모만 눌러 떼어 내요', fn: round1, lesson: '비밀번호는 적어 두지 말고 비밀번호 관리 앱에 보관해요.' },
    { name: '가짜 메일 찾기', rule: '수상한 곳을 눌러 찾아요. 진짜 메일이면 아래 버튼!', fn: round2, lesson: '보낸 주소, 연결 주소, 재촉하는 말투를 먼저 확인해요.' },
    { name: '승인 요청 폭탄', rule: '노트북 번호와 같은 요청만 승인, 나머지는 거절', fn: round3, lesson: '내가 하지 않은 로그인 요청은 절대 승인하지 않아요.' },
  ];
  return (async () => {
    await prep();
    const results = [];
    for (let i = 0; i < ROUNDS.length; i++) {
      const R = ROUNDS[i]; $('mgRd').textContent = `${i + 1}/3 ${R.name}`;
      if (lives <= 0) { results.push({ ok: false, skipped: true }); continue; }
      B.innerHTML = ''; await msg(`${i + 1}라운드 · ${R.name}`, R.rule, 1700);
      let livesAtStart = lives, lostAtStart = lost, r = await R.fn();
      if (!r.ok && bakLeft > 0) { bakLeft--; await msg('백업으로 다시!', '분리 백업 드라이브로 이 라운드를 처음부터 다시 해요', 1500); lives = livesAtStart; lost = lostAtStart; drawLives(); r = await R.fn(); r.retried = true; }
      results.push(r); sound.play(r.ok ? 'done' : 'page'); await msg(r.ok ? '성공!' : (lives <= 0 ? '기회를 다 썼어요' : '시간 초과'), r.ok ? '' : R.lesson, 1200);
    }
    const cleared = results.filter(r => r.ok).length;
    const grade = cleared === 3 && lost === 0 ? 'S' : cleared === 3 ? 'A' : cleared === 2 ? 'B' : 'C';
    const G = { S: '#5ef2b0', A: '#9ff5e4', B: '#ffcf6a', C: '#ff8a7a' }[grade];
    ['mgTb', 'mgTn'].forEach(id => $(id).style.visibility = 'hidden'); $('mgRd').textContent = '결과'; $('mgHint').style.display = 'none';
    sound.play(grade === 'C' ? 'page' : 'done');
    await new Promise(res => {
      B.innerHTML = `<div class="mgRes"><div class="grade" style="--g:${G}">${grade}</div><div><h2>${grade === 'S' ? '완벽하게 지켰어요!' : grade === 'A' ? '모두 막아 냈어요' : grade === 'B' ? '절반 넘게 막았어요' : '조금 더 연습이 필요해요'}</h2>
        <div class="rr">${ROUNDS.map((R, i) => `<div><i style="color:${results[i].ok ? '#5ef2b0' : '#ff8a7a'}">${results[i].ok ? '성공' : '실패'}</i><span><b>${R.name}</b> · ${R.lesson}</span></div>`).join('')}</div>
        <p class="nt">${grade === 'S' || grade === 'A' ? '오늘 밤 공격 피해가 줄어요.' : grade === 'B' ? '오늘 밤 공격 피해는 그대로예요.' : '오늘 밤 공격 피해가 조금 커져요.'}${used.length ? ' · 쓴 장비: ' + used.map(id => GEAR[id].name).join(', ') : ''}</p>
        <button type="button" class="mgGo" id="mgEnd">벙커로 돌아가기</button></div></div>`;
      $('mgEnd').onclick = () => { sound.play('click'); res(); };
    });
    root.classList.remove('on'); await wait(350); root.remove();
    return { grade, cleared, used, lost };
  })();
}
