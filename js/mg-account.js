/* 미니게임 ① 계정 지키기 (2일차) — 사건 대화가 끝날 때마다 해당 라운드를 바로 해요.
   0 포스트잇 수색(신 인턴 뒤) · 1 가짜 메일 찾기(강 과장 뒤) · 2 승인 요청 폭탄(홍 팀장 휴대폰 뒤)
   runRound(i, opts) → Promise<{ok, used:[gear id], lost, retried}>
   라운드마다: 준비 화면(장비 1개까지) → 플레이 → 결과 화면 */

const CSS = `
#mg{position:fixed;inset:0;z-index:36;display:flex;flex-direction:column;color:#fff;font-family:var(--body);opacity:0;transition:opacity .35s;
  background:#141226;padding:calc(var(--sat) + 8px) calc(var(--sar) + 12px) calc(var(--sab) + 8px) calc(var(--sal) + 12px)}
#mg.on{opacity:1}
#mg::before{content:"";position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(rgba(179,156,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(179,156,255,.05) 1px,transparent 1px);background-size:30px 30px}
.mgTop{position:relative;display:flex;align-items:center;gap:10px;height:40px;flex:none}
.mgTop .rn{width:34px;height:34px;border-radius:9px;display:grid;place-items:center;font:400 18px/1 var(--display);color:var(--ac);border:1.5px solid var(--ac);background:rgba(255,255,255,.03)}.mgTop .rn small{font:700 9px var(--body);opacity:.6;margin-top:-6px}
.mgTop .tt{display:flex;flex-direction:column;line-height:1.1}
.mgTop .tt small{font:700 10px var(--body);color:#8f88aa;letter-spacing:.04em}
.mgTop .tt b{font:400 17px var(--display);white-space:nowrap;font-weight:400}
.mgTop .cnt{padding:4px 11px;border-radius:8px;font:700 12px var(--body);color:#fff;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);white-space:nowrap;display:none}
.mgTop .cnt.on{display:block}
.mgTop .tbar{flex:1;height:10px;border-radius:5px;background:rgba(255,255,255,.08);overflow:hidden;min-width:60px;box-shadow:inset 0 1px 2px rgba(0,0,0,.4)}
.mgTop .tbar i{display:block;height:100%;width:100%;background:var(--ac);border-radius:5px;transform-origin:0 50%}
.mgTop .tbar.low i{background:#ff6a5a}
.mgTop .tnum{font:400 18px var(--display);min-width:28px;text-align:right;font-variant-numeric:tabular-nums}
.mgTop .lives{display:flex;gap:2px}
.mgTop .lives svg{width:21px;height:21px;transition:.3s}
.mgTop .lives svg.gone{opacity:.18;filter:grayscale(1);transform:scale(.8)}
.mgTop button{border:0;cursor:pointer;height:34px;min-width:34px;border-radius:11px;padding:0 10px;font:700 12px var(--body);color:#fff;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16)}
.mgTop button.hint{color:#2a2000;background:#ffd66e;border-color:#ffd66e}
.mgTop button.hint:disabled{opacity:.3;box-shadow:none}
.mgBody{position:relative;flex:1;min-height:0;margin-top:7px}
.mgFlash{position:absolute;inset:0;z-index:20;pointer-events:none;border-radius:16px;box-shadow:inset 0 0 0 3px #ff6a5a,inset 0 0 40px rgba(255,80,60,.35);opacity:0}
.mgFlash.on{animation:mgf .45s}@keyframes mgf{30%{opacity:1}}
.mgTip{position:absolute;z-index:21;left:50%;bottom:10px;transform:translate(-50%,-6px);padding:6px 15px;border-radius:999px;font:700 12px var(--body);background:rgba(20,16,40,.94);border:1px solid rgba(255,255,255,.18);white-space:nowrap;opacity:0;transition:.2s;pointer-events:none;box-shadow:0 6px 16px rgba(0,0,0,.4)}
.mgTip.on{opacity:1;transform:translate(-50%,0)}
.mgPop{position:absolute;z-index:22;left:50%;top:46%;transform:translate(-50%,-50%) scale(.85);opacity:0;transition:.22s cubic-bezier(.3,1.4,.5,1);pointer-events:none;
  display:flex;align-items:center;gap:10px;padding:12px 18px 12px 12px;border-radius:16px;background:#1d1a33;border:1.5px solid var(--pc,#5ef2b0);box-shadow:0 14px 34px rgba(0,0,0,.5)}
.mgPop.on{opacity:1;transform:translate(-50%,-50%) scale(1)}
.mgPop i{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--pc,#5ef2b0)}
.mgPop i svg{width:20px;height:20px;fill:none;stroke:#14122a;stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round}
.mgPop b{display:block;font:400 19px var(--display);color:#fff}.mgPop span{display:block;font:600 11.5px var(--body);color:#bdb6d6}
.mgTip{transform:translate(-50%,6px)}.mgTip.bad{border-color:#ff6a5a;color:#ffd0c8}.mgTip.good{border-color:#5ef2b0;color:#c9ffe9}
.mgCard{position:absolute;inset:0;display:grid;grid-template-columns:1fr 1.05fr;gap:16px;align-items:center}
.mgArt{position:relative;height:100%;max-height:300px;border-radius:16px;overflow:hidden;background:#1d1a33;border:1px solid rgba(255,255,255,.08);border-top:3px solid var(--ac);display:flex;flex-direction:column;justify-content:flex-end;padding:16px 18px}
.mgArt .ill{position:absolute;right:16px;top:16px;width:150px;height:126px}
.mgArt small{font:700 11px var(--body);color:var(--ac);letter-spacing:.08em}
.mgArt h2{margin:2px 0 6px;font:400 28px var(--display)}
.mgArt p{margin:0;font:500 12.5px/1.65 var(--body);color:#ddd6f3;word-break:keep-all;text-wrap:pretty}
.mgArt p b{color:#fff;box-shadow:inset 0 -6px 0 color-mix(in srgb,var(--ac) 38%,transparent)}
.mgSide h3{margin:0 0 7px;font:400 16px var(--display)}.mgSide h3 small{font:600 11px var(--body);color:#bdb6d6;margin-left:6px}
.mgGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.mgGrid button{position:relative;display:flex;align-items:center;gap:7px;padding:7px 8px;border-radius:13px;cursor:pointer;text-align:left;color:#fff;background:rgba(255,255,255,.06);border:1.5px solid rgba(255,255,255,.12);transition:.15s}
.mgGrid button img{width:34px;height:34px;border-radius:9px;flex:none}
.mgGrid button b{display:block;font:700 11px/1.25 var(--body);word-break:keep-all}
.mgGrid button span{display:block;font:700 10.5px var(--body);color:#5ef2b0}
.mgGrid button em{position:absolute;top:-8px;right:-4px;padding:1px 7px;border-radius:999px;font:700 9.5px var(--body);font-style:normal;color:#3a2a00;background:#ffcf6a}
.mgGrid button.sel{border-color:var(--ac);background:color-mix(in srgb,var(--ac) 14%,transparent)}
.mgNone{padding:14px;border-radius:13px;background:rgba(255,255,255,.05);font:500 12.5px/1.6 var(--body);color:#bdb6d6;word-break:keep-all}
.mgGo{margin-top:10px;width:100%;border:0;cursor:pointer;padding:12px;border-radius:12px;font:400 19px var(--display);color:#fff;background:#6b52e8;box-shadow:0 4px 0 #4a36b0}
.mgGo:active{transform:translateY(3px);box-shadow:0 1px 0 #4a36b0}
.mgRes .badge{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--g);color:#14122a;animation:gin .5s cubic-bezier(.3,1.5,.5,1)}.mgRes .badge svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round}
@keyframes gin{from{transform:scale(.3) rotate(-20deg);opacity:0}}
.mgRes .row{display:flex;gap:8px;align-items:center}.mgRes .row h2{margin:0;font:400 24px var(--display)}
.mgStat{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.mgStat i{font:700 11px var(--body);font-style:normal;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12)}
.mgLesson{padding:11px 13px;border-radius:13px;background:rgba(255,255,255,.06);border-left:3px solid var(--g);font:500 13px/1.7 var(--body);word-break:keep-all}
/* ---------- 1라운드: 밤의 사무실 책상 ---------- */
.stage{position:absolute;inset:0;perspective:1100px;perspective-origin:50% 0%}
.desk2{position:absolute;inset:0 0 2% 0;border-radius:18px;overflow:visible;transform:rotateX(14deg);transform-origin:50% 100%;
  background:radial-gradient(ellipse at 50% 42%,rgba(120,160,255,.18),transparent 45%),radial-gradient(ellipse at 8% 10%,rgba(255,200,120,.28),transparent 35%),
  repeating-linear-gradient(90deg,rgba(0,0,0,.06) 0 2px,transparent 2px 46px),linear-gradient(180deg,#6b4a33,#583b28);
  box-shadow:inset 0 2px 0 rgba(255,255,255,.12),0 16px 0 #3a2618,0 30px 40px rgba(0,0,0,.55)}
.desk2::after{content:"";position:absolute;inset:0;border-radius:18px;pointer-events:none;background:linear-gradient(180deg,rgba(0,0,0,0) 60%,rgba(0,0,0,.25))}
.o{position:absolute}
.cork{left:2%;top:4%;width:23%;height:40%;border-radius:6px;background:radial-gradient(#9a6a3a 1px,transparent 1.6px) 0 0/7px 7px,radial-gradient(#d9a76c 1px,transparent 1.6px) 3px 4px/9px 9px,#b98250;
  border:6px solid #3f2c1f;box-shadow:0 8px 14px rgba(0,0,0,.45),inset 0 0 12px rgba(0,0,0,.35)}
.lamp{left:26%;top:2%;width:6%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff6dc,#ffcf7a 45%,#b07a2c 70%);box-shadow:0 0 30px 12px rgba(255,200,120,.35),0 6px 10px rgba(0,0,0,.5);z-index:3}
.mon2{left:33%;top:2%;width:34%;height:50%;border-radius:10px;background:linear-gradient(180deg,#2a2e3e,#171a25);padding:6px;box-shadow:0 0 40px rgba(90,140,255,.35),0 12px 18px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.15);z-index:2}
.mon2 .scr{width:100%;height:100%;border-radius:5px;background:radial-gradient(ellipse at 30% 20%,#4f8cff,#3a2fb5 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7%;box-shadow:inset 0 0 20px rgba(0,0,0,.35)}
.mon2 .scr i{width:46%;height:10%;border-radius:4px;background:rgba(255,255,255,.88)}.mon2 .scr i.d{background:rgba(255,255,255,.5)}
.mon2 .scr b{font:400 clamp(9px,1.6vw,14px) var(--display);color:#fff;letter-spacing:.06em}
.mon2::after{content:"";position:absolute;left:40%;bottom:-13%;width:20%;height:11%;border-radius:0 0 40% 40%;background:linear-gradient(#2a2e3e,#13151e);box-shadow:0 6px 8px rgba(0,0,0,.4)}
.kbd2{left:31%;top:60%;width:36%;height:20%;border-radius:9px;background:linear-gradient(180deg,#eef0f5,#d4d8e2);padding:5px;display:grid;grid-template-columns:repeat(14,1fr);gap:2px;
  box-shadow:0 6px 0 #9097a6,0 14px 16px rgba(0,0,0,.45),inset 0 1px 0 #fff;z-index:6}
.kbd2 span{border-radius:3px;background:linear-gradient(#fff,#eef0f5);box-shadow:0 2px 0 #b9bfcc}
.pad2{left:70%;top:58%;width:13%;height:27%;border-radius:12px;background:linear-gradient(160deg,#30365a,#1d2138);z-index:6;box-shadow:0 4px 0 #11131f,0 12px 14px rgba(0,0,0,.45),inset 0 0 0 2px rgba(124,92,255,.35)}
.pad2::after{content:"";position:absolute;left:30%;top:20%;width:40%;height:52%;border-radius:45% 45% 48% 48%;background:radial-gradient(ellipse at 40% 30%,#fff,#cfd3dd 70%);box-shadow:0 5px 6px rgba(0,0,0,.5)}
.mug2{left:23%;top:58%;width:6%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#3b2416 42%,#f7f2ea 45% 68%,#d9d0c0 72%);box-shadow:0 6px 9px rgba(0,0,0,.5);z-index:3}
.mug2::after{content:"";position:absolute;right:-30%;top:34%;width:34%;height:32%;border:3px solid #f7f2ea;border-left:0;border-radius:0 50% 50% 0}
.mug2::before{content:"";position:absolute;left:30%;top:-60%;width:40%;height:60%;border-radius:50%;background:radial-gradient(rgba(255,255,255,.35),transparent 70%);animation:steam 2.4s ease-in-out infinite}
@keyframes steam{0%{transform:translateY(6px) scale(.8);opacity:0}50%{opacity:.8}100%{transform:translateY(-8px) scale(1.2);opacity:0}}
.books{left:84%;top:4%;width:13%;height:42%;z-index:6;display:flex;flex-direction:column;gap:4%;filter:drop-shadow(0 8px 8px rgba(0,0,0,.45))}
.books i{flex:1;border-radius:3px 6px 6px 3px;box-shadow:inset -7px 0 0 #f4efe2,inset -8px 0 0 rgba(0,0,0,.15),inset 0 2px 0 rgba(255,255,255,.25)}
.books i:nth-child(1){background:#3d7fe0}.books i:nth-child(2){background:#d9473a;margin-left:7%}.books i:nth-child(3){background:#1f9e7a;margin-right:8%}.books i:nth-child(4){background:#e8a92a;margin-left:3%}
.cal2{left:70%;top:6%;width:11%;height:28%;border-radius:6px;background:linear-gradient(#fff,#f1eee6);border-top:11px solid #d9473a;box-shadow:0 5px 0 #c9c2b2,0 12px 14px rgba(0,0,0,.45);z-index:6;display:grid;place-items:center;font:400 clamp(14px,3vw,24px) var(--display);color:#26222f}
.cal2::before{content:"";position:absolute;left:22%;right:22%;top:-15px;height:8px;background:radial-gradient(circle,#555 2.5px,transparent 3px) 0 0/25% 100% repeat-x}
.note2{left:3%;top:48%;width:16%;height:38%;border-radius:4px 8px 8px 4px;background:linear-gradient(90deg,#c9b89a 0 6%,#fbf7ec 6%);box-shadow:0 5px 0 #d6cdb8,0 12px 14px rgba(0,0,0,.45);z-index:6}
.note2::after{content:"";position:absolute;inset:10% 8% 10% 14%;background:repeating-linear-gradient(transparent 0 9px,#c9d6ea 9px 10px)}
.note2 b{position:absolute;left:-3%;top:6%;bottom:6%;width:8%;background:radial-gradient(circle,#777 2px,transparent 2.5px) 50% 0/100% 11px repeat-y}
.phone2{left:85%;top:52%;width:11%;height:32%;border-radius:12px;background:linear-gradient(160deg,#3a3f52,#1b1e28);box-shadow:0 4px 0 #0e1016,0 12px 14px rgba(0,0,0,.5);z-index:6}
.phone2::after{content:"";position:absolute;inset:8% 9%;border-radius:7px;background:radial-gradient(ellipse at 40% 20%,#5c40dc,#241c55);box-shadow:0 0 14px rgba(92,64,220,.5)}
.lift{cursor:pointer;transition:transform .5s cubic-bezier(.3,1.3,.5,1),box-shadow .3s,opacity .3s}
.lift .tag{position:absolute;right:-8px;top:-12px;z-index:9;padding:2px 8px 2px 6px;border-radius:999px;font:700 10.5px var(--body);color:#2a2000;background:#ffd66e;box-shadow:0 3px 8px rgba(0,0,0,.4);white-space:nowrap;display:flex;align-items:center;gap:3px;animation:tagb 1.6s ease-in-out infinite}
.lift .tag svg{width:12px;height:12px;fill:none;stroke:#2a2000;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
@keyframes tagb{50%{transform:translateY(-3px)}}
.lift.up .tag{display:none}
.lift.up{opacity:.22;pointer-events:none;filter:blur(.5px)}
.lift.hint-wiggle{animation:wig .5s 2}@keyframes wig{25%{transform:rotate(-3deg)}75%{transform:rotate(3deg)}}
.kbd2.up{transform:translate(0,-38%) rotate(-3deg) scale(1.04)}
.pad2.up{transform:translate(-12%,-30%) rotate(10deg) scale(1.05)}
.books.up{transform:translate(-14%,18%) rotate(-10deg) scale(1.05)}
.cal2.up{transform:translate(-18%,22%) rotate(-14deg) scale(1.04)}
.note2.up{transform:translate(18%,-22%) rotate(8deg) scale(1.04)}
.phone2.up{transform:translate(-18%,-20%) rotate(-12deg) scale(1.05)}
.pn{position:absolute;z-index:4;width:8.5%;aspect-ratio:1;padding:3px;border:0;cursor:pointer;border-radius:2px 2px 2px 14px;font:400 clamp(8px,1.25vw,11.5px)/1.15 'Jua',var(--body);color:#3a3020;word-break:keep-all;
  box-shadow:0 5px 7px rgba(0,0,0,.4),inset 0 -8px 10px rgba(0,0,0,.05);display:flex;align-items:center;justify-content:center;text-align:center;transition:transform .15s}
.pn::before{content:"";position:absolute;left:30%;top:-4px;width:40%;height:9px;background:rgba(255,255,255,.5);transform:rotate(-3deg)}
.pn.pin::before{left:44%;top:3px;width:9px;height:9px;border-radius:50%;background:#e05a4a;box-shadow:0 2px 2px rgba(0,0,0,.4)}
.pn.y{background:#ffe36e}.pn.p{background:#ffb0c8}.pn.m{background:#a8f0d4}.pn.b{background:#b8dcff}
.pn.hid{z-index:5;width:7%;font-size:clamp(7px,1.05vw,10px)}
.pn.gone{animation:peel .55s forwards;pointer-events:none}
@keyframes peel{40%{transform:translateY(-16px) rotate(-20deg) scale(1.12)}100%{transform:translate(30px,-90px) rotate(-40deg) scale(.3);opacity:0}}
.pn.bad{animation:shake .35s}
@keyframes shake{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.glow{animation:glow .6s 3!important}
@keyframes glow{50%{box-shadow:0 0 0 4px #ffcf6a,0 0 26px #ffcf6a}}
/* ---------- 2라운드: 메일 앱 ---------- */
.mframe{position:absolute;inset:0 2% 0;border-radius:18px;padding:9px 9px 12px;background:linear-gradient(180deg,#2b2f40,#161925);box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 0 40px rgba(124,92,255,.18),0 18px 30px rgba(0,0,0,.55)}
.mframe::before{content:"";position:absolute;left:50%;top:3px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:#0b0c12;box-shadow:0 0 0 1px #3a3f52}
.mframe::after{content:"";position:absolute;inset:9px 9px 12px;border-radius:9px;pointer-events:none;background:linear-gradient(115deg,rgba(255,255,255,.07) 0 22%,transparent 22%)}
.mapp{position:relative;height:100%;display:grid;grid-template-columns:44px 170px 1fr;border-radius:9px;overflow:hidden;background:#f3f2f8}
.mrail{background:#1f1b3a;display:flex;flex-direction:column;align-items:center;gap:12px;padding-top:12px}
.mrail i{width:26px;height:26px;border-radius:8px;display:grid;place-items:center;font-style:normal;font-size:13px;opacity:.55}.mrail i.on{opacity:1;background:#7c5cff}
.mlist{background:#ebe9f3;border-right:1px solid #dcd8e8;padding:8px 6px;display:flex;flex-direction:column;gap:4px;overflow:hidden}
.mlist .hd{font:700 11px var(--body);color:#6f6680;padding:2px 6px 4px}
.mi{display:grid;grid-template-columns:24px minmax(0,1fr);gap:6px;padding:6px;border-radius:10px;color:#26222f}.mi>div{min-width:0}
.mi .av{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font:700 10px var(--body);color:#fff}
.mi b{display:block;font:700 10.5px/1.3 var(--body);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mi span{display:block;font:500 10px/1.3 var(--body);color:#8a8199;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mi.cur{background:#fff;box-shadow:0 2px 8px rgba(60,40,140,.12);border-left:3px solid #7c5cff}
.mi.dim{opacity:.55}
.memo{margin:auto 2px 2px;padding:8px 9px;border-radius:4px 4px 4px 14px;background:#ffe36e;color:#4a3d10;font:600 10.5px/1.5 var(--body);box-shadow:0 3px 6px rgba(0,0,0,.15);transform:rotate(-1.5deg);word-break:keep-all}
.memo b{display:block;font:700 11px var(--body);margin-bottom:2px}.memo u{white-space:nowrap;text-decoration:none;font:800 11.5px var(--body);color:#1f3f9a;background:rgba(255,255,255,.55);padding:0 3px;border-radius:3px}
.mview2{position:relative;min-width:0;background:#fff;color:#26222f;padding:12px 16px 0 14px;display:flex;flex-direction:column}
.mh{display:flex;gap:10px;align-items:center;padding:6px 0 8px 4px;border-bottom:1px solid #eceaf2}
.mh .av{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font:700 13px var(--body);color:#fff}
.mh .who{flex:1;min-width:0;font:600 12px/1.45 var(--body);color:#6f6680}
.mh .who b{color:#26222f;font-size:13px;margin-right:6px}
.mh time{font:600 11px var(--body);color:#9d96b8}
.msub{padding-left:6px;margin:8px 0 6px;font:700 16px var(--body);color:#26222f}
.msub .tag{display:inline-block;padding:1px 7px;margin-right:6px;border-radius:6px;font:700 11px var(--body);color:#fff;background:#e05a4a;vertical-align:2px}
.mbd{flex:1;min-height:0;font:500 13px/1.8 var(--body);word-break:keep-all;padding:2px 4px 0 8px}
.lcard{display:inline-flex;align-items:center;gap:10px;margin:4px 0 2px;padding:8px 14px 8px 8px;border-radius:12px;background:#f5f3fc;border:1px solid #dcd6ec;max-width:100%}
.lcard i{flex:none;width:34px;height:34px;border-radius:9px;display:grid;place-items:center;background:#3d7fe0}
.lcard i svg{width:20px;height:20px;fill:none;stroke:#fff;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round}
.lcard b{display:block;font:700 13px/1.3 var(--body);color:#26222f}
.lcard small{display:block;font:600 11px/1.4 var(--body);color:#8a8199}
.lcard small u{text-decoration:none;color:#3d6fd0}
.cta{display:inline-block;margin:3px 0 1px;padding:7px 16px;border-radius:9px;background:#3d7fe0;color:#fff;font:700 12.5px var(--body);box-shadow:0 3px 8px rgba(61,127,224,.3)}
.link{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:7px;background:#f1eef8;font:600 11px var(--body);color:#6f6680}
.att{display:inline-flex;align-items:center;gap:7px;padding:6px 11px;border-radius:9px;background:#f1eef8;border:1px solid #e2ddef;font:600 12px var(--body)}
.att i{font-style:normal;width:22px;height:26px;border-radius:4px;display:grid;place-items:center;font:800 8px var(--body);color:#fff;background:#e05a4a}
.seg{position:relative;display:inline-block;cursor:pointer;border-radius:7px;padding:0 3px;margin:0 -3px;transition:background .15s,box-shadow .15s}
.seg:active{background:#ece6ff}
.seg.found{box-shadow:0 0 0 2px #ff6a5a;background:rgba(255,106,90,.08)}
.seg .num{position:absolute;left:-8px;top:-7px;z-index:2;width:17px;height:17px;border-radius:50%;display:grid;place-items:center;font:800 10px var(--body);color:#fff;background:#ff6a5a;box-shadow:0 2px 5px rgba(255,106,90,.5)}
.whyList{position:absolute;right:12px;bottom:56px;display:flex;flex-direction:column;align-items:flex-end;gap:4px;max-width:62%;pointer-events:none}
.whyList span{display:flex;gap:6px;align-items:center;padding:4px 10px 4px 5px;border-radius:999px;font:700 10.5px/1.35 var(--body);color:#fff;background:#26222f;box-shadow:0 4px 10px rgba(0,0,0,.25);animation:cin .3s;word-break:keep-all}
.whyList span i{flex:none;width:17px;height:17px;border-radius:50%;display:grid;place-items:center;font:800 10px var(--body);font-style:normal;background:#ff6a5a}
.seg.bad{animation:shake .35s;background:#ffe3e0}
.seg.okk{box-shadow:0 0 0 2px #2fbf8f}
.seg.nudge{animation:nudge 1.2s ease-in-out infinite}@keyframes nudge{50%{background:rgba(255,106,90,.3);box-shadow:0 0 0 2px rgba(255,106,90,.5)}}
.realBtn.nudge{animation:nudgeG 1.2s ease-in-out infinite}@keyframes nudgeG{50%{box-shadow:0 0 0 4px rgba(47,199,163,.35)}}
@keyframes cin{from{opacity:0;transform:translateY(-4px)}}
.mbar{display:flex;align-items:center;gap:8px;padding:8px 0 10px;border-top:1px solid #eceaf2;margin-top:4px}
.mbar span{font:700 11.5px var(--body);color:#9d96b8;padding:6px 10px;border-radius:9px;background:#f3f1f9}
.realBtn{margin-left:auto;border:0;cursor:pointer;padding:9px 16px;border-radius:11px;font:700 13px var(--body);color:#fff;background:linear-gradient(180deg,#2fc7a3,#1fa98f);box-shadow:0 4px 12px rgba(31,169,143,.35)}
/* ---------- 3라운드: 노트북 · 휴대폰 ---------- */
.mfa2{position:absolute;inset:0;display:grid;grid-template-columns:1.25fr 1fr;gap:16px;align-items:center;padding:0 2%}
.mfa2::before{content:"";position:absolute;left:0;right:0;bottom:0;height:34%;border-radius:16px;background:linear-gradient(180deg,#2a2d3d,#1b1d28);box-shadow:inset 0 2px 0 rgba(95,224,200,.35),inset 0 3px 18px rgba(95,224,200,.12),0 14px 24px rgba(0,0,0,.5)}
.mfa2::after{content:"";position:absolute;left:4%;right:4%;bottom:34%;height:2px;background:linear-gradient(90deg,transparent,rgba(95,224,200,.6),transparent);filter:blur(1px)}
.lap2{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;padding:0 4%;perspective:900px}
.lap2 .lid{position:relative;width:100%;aspect-ratio:16/10;border-radius:12px 12px 4px 4px;background:linear-gradient(180deg,#2b2f40,#171a24);padding:10px 10px 12px;transform:rotateX(7deg);transform-origin:50% 100%;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 0 34px rgba(124,92,255,.22),0 16px 26px rgba(0,0,0,.5)}
.lap2 .lid::before{content:"";position:absolute;left:50%;top:3px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:#0b0c12;box-shadow:0 0 0 1px #3a3f52,0 0 4px #5fe0c8}
.lap2 .lid::after{content:"";position:absolute;inset:10px 10px 12px;border-radius:5px;pointer-events:none;background:linear-gradient(115deg,rgba(255,255,255,.18) 0 24%,transparent 24%)}
.lap2 .scr{width:100%;height:100%;border-radius:5px;background:linear-gradient(160deg,#eef1fb,#dfe4f6);color:#26222f;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;text-align:center;padding:8px}
.lap2 .scr .logo{font:400 15px var(--display);color:#5c40dc}
.lap2 .lgrid{width:100%;display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:6px}
.lap2 .lgrid>div{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0}
.lap2 .lgrid>div+div{border-left:1px dashed #c8cbe0}
.lap2 .lgrid em{font:700 9.5px var(--body);font-style:normal;color:#8a84a0;letter-spacing:.04em}
.lap2 .wmap{width:94%;max-width:150px;height:auto}
.lap2 .wmap .land{fill:#c9cde3}.lap2 .scr.wait .wmap .land{fill:#cfc6f4}
.lap2 .wmap .br{fill:#a7a2c2}.lap2 .wmap .pin{fill:#5c40dc}.lap2 .scr.okk .wmap .pin{fill:#1fa98f}.lap2 .scr.bad .wmap .pin{fill:#d9472f}
.lap2 .wmap .ring{fill:none;stroke:#5c40dc;stroke-width:1.2;transform-box:fill-box;transform-origin:center;animation:pring 1.4s ease-out infinite}
@keyframes pring{from{transform:scale(.4);opacity:1}to{transform:scale(1.8);opacity:0}}
.lap2 .pl{font:700 12px var(--body);color:#3a2f7a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.lap2 .scr.idle .pl{color:#b0abc6}
.lap2 .scr small{font:700 11px var(--body);color:#6f6680}
.lap2 .scr .num{font:400 44px/1 var(--display);color:#5c40dc;letter-spacing:.06em;text-shadow:0 0 18px rgba(124,92,255,.35)}
.lap2 .scr .num.idle{color:#c3bfd3;text-shadow:none}
.lap2 .scr .st{font:600 11.5px/1.45 var(--body);color:#6f6680;word-break:keep-all}
.lap2 .lbar{width:58%;height:5px;border-radius:3px;background:#d5d9ea;overflow:hidden;visibility:hidden}.lap2 .lbar i{display:block;height:100%;background:#5c40dc;transform-origin:0 50%}
.lap2 .scr.wait{background:linear-gradient(160deg,#f1eefe,#e4ddfb)}.lap2 .scr.wait .lbar{visibility:visible}
.lap2 .scr.okk{background:linear-gradient(160deg,#e3f8ef,#cdf1e1)}.lap2 .scr.okk .num{color:#1fa98f}
.lap2 .scr.bad{background:linear-gradient(160deg,#fde9e6,#f9d6d1)}.lap2 .scr.bad .num{color:#d9472f}
.ph2 .stack .nt.real{}
.lap2 .base{position:relative;width:114%;height:20px;margin-top:-1px;clip-path:polygon(4% 0,96% 0,100% 72%,100% 100%,0 100%,0 72%);background:linear-gradient(180deg,#d7dae3,#a7adbb 70%,#7d8393);box-shadow:0 10px 16px rgba(0,0,0,.45)}
.lap2 .base::before{content:"";position:absolute;left:8%;right:8%;top:3px;height:8px;background:repeating-linear-gradient(90deg,#8c92a1 0 6px,transparent 6px 8px);opacity:.55}
.lap2 .base::after{content:"";position:absolute;left:42%;right:42%;bottom:3px;height:3px;border-radius:2px;background:#7d8393}
.lap2 .rule{margin-top:10px;padding:6px 12px;border-radius:999px;font:700 11.5px var(--body);color:#ffe08a;background:rgba(255,207,106,.1);border:1px solid rgba(255,207,106,.35);text-align:center;word-break:keep-all}
.ph2{position:relative;z-index:1;justify-self:center;height:100%;max-height:330px;aspect-ratio:9/16;max-width:100%;border-radius:30px;background:#0b0a14;border:5px solid #2c2945;transform:rotate(-4deg);
  box-shadow:0 0 0 1.5px #56507a,inset 0 0 0 1px rgba(255,255,255,.08),-10px 18px 26px rgba(0,0,0,.55),0 0 30px rgba(92,64,220,.3);overflow:hidden}
.ph2::after{content:"";position:absolute;inset:0;z-index:4;pointer-events:none;background:linear-gradient(120deg,rgba(255,255,255,.12) 0 18%,transparent 18%)}
.ph2 .wall{position:absolute;inset:0;background:radial-gradient(ellipse at 30% 0%,#5c40dc,#241c55 55%,#120f26)}
.ph2 .notch{position:absolute;left:50%;top:6px;width:34%;height:16px;margin-left:-17%;border-radius:10px;background:#000;z-index:3}
.ph2 .clock{position:absolute;left:0;right:0;top:24px;text-align:center;font:400 28px var(--display);color:#fff;opacity:.9;z-index:1}
.ph2 .stack{position:absolute;left:7px;right:7px;top:62px;bottom:8px;display:flex;flex-direction:column;gap:6px;z-index:2;overflow:hidden}
.nt{position:relative;flex:none;border-radius:15px;background:rgba(255,255,255,.94);color:#26222f;padding:7px 8px;animation:nin .25s;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,.25)}
@keyframes nin{from{opacity:0;transform:translateY(-12px) scale(.96)}}
.nt .h{display:flex;align-items:center;gap:6px;font:700 10px var(--body);color:#6f6680}
.nt .h i{width:16px;height:16px;border-radius:5px;display:grid;place-items:center;font-style:normal;font-size:9px;background:#5c40dc;color:#fff}
.nt .b{margin:2px 0 5px;font:700 11px/1.35 var(--body);word-break:keep-all}
.nt .b u{text-decoration:none;padding:0 4px;border-radius:5px;background:#ece6ff;white-space:nowrap}
.nt.otp .b u.hit{background:#1fa98f;color:#fff}
.nt .bt{display:grid;grid-template-columns:1fr 1fr;gap:5px}
.nt .bt button{border:0;cursor:pointer;padding:6px 0;border-radius:9px;font:700 12px var(--body);color:#fff}
.nt .no{background:#8a8199}.nt .yes{background:#3d7fe0}
.nt .life{position:absolute;left:0;bottom:0;height:3px;width:100%;background:#ffb347;transform-origin:0 50%}
.nt.out{animation:nout .3s forwards}@keyframes nout{to{opacity:0;transform:translateX(40px)}}
.nt.okk{background:#d6f5e8}.nt.bad{background:#ffd9d4}
.mgCd{position:absolute;inset:0;z-index:40;display:grid;place-items:center;background:rgba(10,8,24,.55);backdrop-filter:blur(2px)}
.mgCd span{font:400 96px/1 var(--display);color:#fff;text-shadow:0 6px 0 rgba(0,0,0,.35),0 0 30px var(--ac);animation:cdp .8s ease-out both}
.mgCd span.go{font-size:72px;color:var(--ac)}
@keyframes cdp{0%{opacity:0;transform:scale(1.8)}25%{opacity:1;transform:scale(1)}80%{opacity:1}100%{opacity:0;transform:scale(.85)}}
@media (max-height:430px){.mgArt h2{font-size:23px}.mgArt .ill{width:120px;height:100px}.mapp{grid-template-columns:40px 140px 1fr}.mview2{padding:9px 13px 0}.msub{font-size:14.5px;margin:6px 0 4px}.mbd{font-size:12.5px;line-height:1.7}.lap2 .scr .num{font-size:34px}.lap2 .scr{gap:2px;padding:6px}.lap2 .wmap{max-width:118px}.lap2 .scr .st{font-size:10.5px}}
/* ===== 미니게임 ② 서버실 복구 ===== */
.rk{position:absolute;inset:0;display:flex;flex-direction:column;gap:8px;padding:2px 4px 4px}
.rkHead{display:flex;align-items:center;gap:10px;font:700 12px var(--body);color:#c9c4e4}
.rkHead b{font:400 15px var(--display);color:#fff;letter-spacing:.02em}.rkHead span{margin-left:auto;padding:4px 10px;border-radius:999px;background:rgba(255,90,90,.14);color:#ff9a8a}
.rkHead span.ok{background:rgba(95,224,200,.12);color:#5fe0c8}
.rkGrid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:1fr 1fr;gap:9px;padding:10px;border-radius:16px;background:linear-gradient(180deg,#1b1a2c,#12111f);border:1px solid #2e2c48;box-shadow:inset 0 2px 0 rgba(255,255,255,.04),0 10px 24px rgba(0,0,0,.35)}
.sv{position:relative;display:flex;flex-direction:column;gap:5px;padding:8px 8px 6px;border-radius:12px;background:linear-gradient(180deg,#2e3046,#202233);border:2px solid #40435e;cursor:pointer;transition:border-color .2s,box-shadow .2s,transform .1s;min-height:0}
.sv:active{transform:scale(.97)}
.sv .sf{flex:1;min-height:0;position:relative;border-radius:7px;background:#14151f;padding:6px;display:flex;flex-direction:column;justify-content:center;gap:4px;overflow:hidden}
.sv .sf i{display:block;height:5px;border-radius:3px;background:#2c3146}.sv .sf i:nth-child(2){width:78%}.sv .sf i:nth-child(3){width:56%}
.sv .sf em{position:absolute;right:7px;top:7px;width:7px;height:7px;border-radius:50%;background:#5ef2b0;box-shadow:0 0 8px #5ef2b0;animation:led 1.6s infinite}
@keyframes led{50%{opacity:.45}}
.sv .lk{position:absolute;inset:0;display:none;place-items:center;background:rgba(120,20,30,.55)}
.sv .lk svg{width:30%;max-width:34px;fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round}
.sv .nm{font:700 10.5px var(--body);color:#9a96b8;letter-spacing:.04em;display:flex;align-items:center;gap:6px}
.sv .pl{all:unset;margin-left:auto;display:flex;align-items:center;gap:3px;padding:2px 7px;border-radius:6px;background:#2a3d55;color:#9fd2ff;font:700 10px var(--body);cursor:pointer}
.sv .pl svg{width:11px;height:11px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}
.sv.warn{border-color:#ffb84d;animation:svw .45s steps(2) infinite}.sv.warn .sf em{background:#ffb84d;box-shadow:0 0 8px #ffb84d}
@keyframes svw{50%{border-color:#7a5a2a}}
.sv.inf{border-color:#ff5a5a;background:linear-gradient(180deg,#4a1f2a,#2b1219);box-shadow:0 0 18px rgba(255,80,80,.45)}
.sv.inf .lk{display:grid}.sv.inf .sf em{background:#ff5a5a;box-shadow:0 0 8px #ff5a5a}.sv.inf .pl{background:#ff5a5a;color:#fff}
.sv.cut{border-color:#55597a;border-style:dashed;opacity:.62;filter:grayscale(.5)}.sv.cut .sf em{background:#555;box-shadow:none;animation:none}.sv.cut .pl{background:#3a3d55;color:#b9b6d0}
.sv.cut.was .lk{display:grid;background:rgba(60,60,80,.55)}
.sv.hl{outline:3px solid #ffd66e;outline-offset:2px}
.bk{position:absolute;inset:0;display:flex;flex-direction:column;gap:9px;padding:2px 4px 4px}
.bkHead{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:12px;background:rgba(255,90,90,.1);border:1px solid rgba(255,90,90,.35);font:700 12.5px var(--body);color:#ffb3a6}
.bkHead b{font:400 16px var(--display);color:#fff}.bkHead span{margin-left:auto;color:#c9c4e4;font-weight:700}
.bkGrid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(4,1fr);gap:9px}
.bkc{all:unset;position:relative;display:flex;flex-direction:column;justify-content:center;gap:7px;padding:10px 10px 9px;border-radius:14px;background:linear-gradient(180deg,#2b2d43,#1e2031);border:2px solid #40435e;cursor:pointer;min-width:0;box-sizing:border-box;transition:transform .1s,border-color .2s}
.bkc:active{transform:scale(.97)}.bkc.bad{border-color:#ff5a5a;opacity:.5}.bkc.good{border-color:#5ef2b0;box-shadow:0 0 16px rgba(94,242,176,.35)}
.bkc .ic{height:54px;display:grid;place-items:center;margin-bottom:4px}.bkc .ic svg{height:100%}
.bkc b{font:700 13px/1.25 var(--body);color:#fff;word-break:keep-all}
.bkc .tm{font:400 15px var(--display);color:#ffe08a}
.bkc .st{display:flex;align-items:center;gap:5px;font:700 11px/1.3 var(--body);color:#9fd2ff;word-break:keep-all}
.bkc .st.on{color:#ffb84d}.bkc .st svg{width:13px;height:13px;flex:none;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}
.bkc.hl{outline:3px solid #ffd66e;outline-offset:2px}
.od{position:absolute;inset:0;display:flex;flex-direction:column;gap:9px;padding:2px 4px 4px}
.odSlots{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}
.odSlots div{min-height:42px;display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:11px;border:2px dashed #4a4766;color:#7d79a0;font:700 11px/1.25 var(--body);word-break:keep-all}
.odSlots div u{text-decoration:none;flex:none;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;background:#33304d;color:#c9c4e4;font:400 12px var(--display)}
.odSlots div.on{border-style:solid;border-color:var(--ac);background:rgba(201,166,255,.1);color:#fff}.odSlots div.on u{background:var(--ac);color:#1d1533}
.odGrid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:1fr 1fr;gap:9px}
.odc{all:unset;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:6px;padding:8px;border-radius:14px;text-align:center;background:linear-gradient(180deg,#2d2b45,#1f1d33);border:2px solid #45416a;cursor:pointer;box-sizing:border-box;min-width:0}
.odc:active{transform:scale(.97)}.odc svg{width:30px;height:30px;fill:none;stroke:#c9a6ff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.odc b{font:700 12.5px/1.3 var(--body);color:#fff;word-break:keep-all}
.odc.used{opacity:.25;pointer-events:none}.odc.bad{border-color:#ff5a5a;animation:odx .3s}.odc.hl{outline:3px solid #ffd66e;outline-offset:2px}
@keyframes odx{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
@media (max-height:430px){.sv{padding:6px 6px 5px;gap:3px}.sv .nm{font-size:9.5px}.bkc{padding:7px 8px;gap:4px}.bkc .ic{height:40px}.bkc b{font-size:12px}.bkc .tm{font-size:13px}.odSlots div{min-height:36px;font-size:10.5px;padding:4px 6px}.odc svg{width:24px;height:24px}.odc b{font-size:11.5px}}

/* ===== 미니게임 ③ 암호 해독 ===== */
.cy{position:absolute;inset:0;display:grid;grid-template-columns:1.25fr 1fr;gap:12px;padding:2px 4px 4px}
.cyL{display:flex;flex-direction:column;gap:8px;min-width:0}
.cyMsg{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:10px;padding:12px 14px;border-radius:16px;background:linear-gradient(180deg,#1d1b30,#141325);border:1px solid #34305a}
.cyMsg small{font:700 11px var(--body);color:#9a96b8;letter-spacing:.06em}
.cyRow{display:flex;gap:5px;flex-wrap:nowrap}
.cyRow span{flex:1;max-width:38px;aspect-ratio:.8;display:grid;place-items:center;border-radius:8px;font:400 22px/1 var(--display);background:#2a2744;color:#ffd66e}
.cyRow.pv span{background:#203a35;color:#5fe0c8}.cyRow.pv.ok span{background:#1f6b55;color:#fff}
.cyWords{display:flex;gap:6px;flex-wrap:wrap;font:700 12px var(--body);color:#c9c4e4}
.cyWords b{padding:4px 9px;border-radius:999px;background:#2a2744;color:#7d79a0}.cyWords b.on{background:rgba(95,224,200,.16);color:#5fe0c8}
.cyR{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;min-width:0}
.dial{position:relative;width:min(36vh,150px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 50% 40%,#3a3560,#1d1a33 70%);border:3px solid #6a5fb0;box-shadow:0 8px 20px rgba(0,0,0,.4),inset 0 2px 0 rgba(255,255,255,.08);display:grid;place-items:center}
.dial .ring{position:absolute;inset:0;transition:transform .2s}.dial i{position:absolute;top:6px;left:50%;width:4px;height:16px;margin-left:-2px;border-radius:2px;background:#ffd66e}
.dial b{font:400 40px/1 var(--display);color:#fff}.dial small{position:absolute;bottom:22%;font:700 11px var(--body);color:#b9b3e0}
.dialBtns{display:flex;gap:10px}.dialBtns button,.cyGo{all:unset;cursor:pointer;display:grid;place-items:center;border-radius:12px;font:700 14px var(--body)}
.dialBtns button{width:52px;height:40px;background:#2d2b45;border:2px solid #4a4670;color:#fff;font-size:18px}
.cyGo{padding:10px 22px;background:var(--ac);color:#1d1533}
.lg{position:absolute;inset:0;display:grid;grid-template-columns:200px 1fr;gap:10px;padding:2px 4px 4px}
.lgMe{display:flex;flex-direction:column;gap:7px;padding:12px;border-radius:14px;background:rgba(95,224,200,.08);border:1px solid rgba(95,224,200,.35);font:700 12px/1.45 var(--body);color:#c9f3ea}
.lgMe b{font:400 15px var(--display);color:#fff}.lgMe span{display:flex;gap:6px}.lgMe span u{text-decoration:none;color:#7de8d2;flex:none;width:34px}
.lgT{min-height:0;display:flex;flex-direction:column;gap:5px;overflow:hidden}
.lgH,.lgR{display:grid;grid-template-columns:56px 1fr 1.1fr 1.3fr 50px;gap:6px;align-items:center;padding:0 10px}
.lgH{font:700 10.5px var(--body);color:#8a84a8;letter-spacing:.04em}
.lgR{all:unset;display:grid;grid-template-columns:56px 1fr 1.1fr 1.3fr 50px;gap:6px;align-items:center;padding:0 10px;flex:1;min-height:0;max-height:40px;border-radius:10px;background:#232138;border:2px solid #34305a;font:700 12px var(--body);color:#e8e4f5;cursor:pointer;box-sizing:border-box}
.lgR>*{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lgR .tm{font:400 14px var(--display);color:#ffe08a}
.lgR.bad{border-color:#ff5a5a;background:rgba(255,90,90,.14)}.lgR.ok{opacity:.45}.lgR.hl{outline:3px solid #ffd66e;outline-offset:1px}
.lgR em{font-style:normal;color:#5ef2b0}.lgR em.no{color:#ff9a8a}
.fd{position:absolute;inset:0;display:flex;flex-direction:column;gap:8px;padding:2px 4px 4px}
.fdTop{display:flex;align-items:center;gap:10px;font:700 12px var(--body);color:#ffb3a6}.fdTop b{font:400 15px var(--display);color:#fff}.fdTop span{margin-left:auto;color:#c9c4e4}
.fdCard{display:flex;align-items:center;gap:14px;padding:12px 16px;border-radius:16px;background:linear-gradient(180deg,#3a1d2a,#241322);border:2px solid #ff6b6b;box-shadow:0 0 22px rgba(255,90,90,.25)}
.fdCard svg{width:40px;height:40px;flex:none;fill:none;stroke:#ff9a8a;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.fdCard p{margin:0;font:700 14.5px/1.45 var(--body);color:#fff;word-break:keep-all}
.fdBar{height:6px;border-radius:3px;background:#2a2744;overflow:hidden}.fdBar i{display:block;height:100%;background:#ff7a7a;transform-origin:left}
.fdOpts{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.fdOpts button{all:unset;cursor:pointer;display:grid;place-items:center;padding:8px 10px;border-radius:13px;background:#2d2b45;border:2px solid #45416a;color:#fff;font:700 13px/1.35 var(--body);text-align:center;word-break:keep-all;box-sizing:border-box}
.fdOpts button.good{border-color:#5ef2b0;background:rgba(94,242,176,.15)}.fdOpts button.bad{border-color:#ff5a5a;background:rgba(255,90,90,.15)}
.fdGear{display:flex;align-items:center;gap:7px;font:700 11px var(--body);color:#9a96b8}
.fdGear button{all:unset;cursor:pointer;display:flex;align-items:center;gap:5px;padding:4px 9px 4px 5px;border-radius:10px;background:#232138;border:1.5px solid #4a4670;color:#e8e4f5;font:700 11.5px var(--body)}
.fdGear button img{width:24px;height:24px}
@media (max-height:430px){.cyRow span{font-size:18px}.cyMsg{padding:8px 12px;gap:7px}.dial{width:min(34vh,120px)}.dial b{font-size:32px}.lg{grid-template-columns:170px 1fr}.lgMe{padding:9px;font-size:11px}.lgR{font-size:11px;max-height:34px}.fdCard{padding:8px 12px}.fdCard p{font-size:13px}.fdOpts button{font-size:12px}}

`;

const SHIELD = '<svg viewBox="0 0 24 24"><path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5z" fill="#5ef2b0" stroke="#1e8f6a" stroke-width="1.5"/><path d="M8.5 12l2.5 2.5 4.5-5" fill="none" stroke="#0f4d39" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const EFFECT = { otp: ['기회 +1', 'lives', 1], bio: ['기회 +1', 'lives', 1], log: ['시간 +10초', 'time', 10], acl: ['시간 +10초', 'time', 10], enc: ['힌트 1번', 'hint', 1], bak: ['실패 한 번 다시', 'bak', 1] };
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

export const ROUNDS = [
  { ac: '#ffd66e', ill: `<svg class="ill" viewBox="0 0 120 100"><rect x="14" y="26" width="46" height="46" rx="3" fill="#ffb0c8" transform="rotate(-9 37 49)"/><g transform="rotate(6 72 40)"><rect x="50" y="12" width="48" height="48" rx="3" fill="#ffe36e"/><path d="M58 28h30M58 37h22M58 46h27" stroke="#9a8636" stroke-width="3" stroke-linecap="round"/></g><g transform="rotate(-3 58 72)"><rect x="36" y="50" width="44" height="42" rx="3" fill="#a8f0d4"/><text x="58" y="78" text-anchor="middle" font-family="Jua,sans-serif" font-size="15" fill="#2a5a4a">****</text></g></svg>`, name: '포스트잇 수색', match: 'enc', time: 24,
    rule: '사무실 책상에서 <b>비밀번호가 적힌 메모</b>만 찾아 떼어 내요. 키보드·달력·책 같은 물건은 <b>눌러서 들춰 볼 수 있어요.</b> 다른 메모를 떼면 기회가 줄어요.',
    lesson: '비밀번호는 적어 두지 말고 비밀번호 관리 앱에 보관해요. 모니터, 키보드 밑, 달력 뒤는 가장 먼저 들키는 곳이에요.' },
  { ac: '#ff8a7a', ill: `<svg class="ill" viewBox="0 0 120 100"><rect x="10" y="34" width="80" height="54" rx="6" fill="#f3f1f9"/><path d="M10 40l40 27 40-27" fill="none" stroke="#c9c2dc" stroke-width="4" stroke-linejoin="round"/><path d="M104 4v36a11 11 0 0 1-22 0v-5" fill="none" stroke="#ff8a7a" stroke-width="5" stroke-linecap="round"/><path d="M82 35l-5 6" stroke="#ff8a7a" stroke-width="5" stroke-linecap="round"/></svg>`, name: '가짜 메일 찾기', match: 'enc', time: 32,
    rule: '메일에서 <b>수상한 곳을 눌러</b> 찾아요. 보낸 주소, 연결 주소, 재촉하는 말투를 살펴봐요. <b>진짜 메일</b>이면 아래 초록 버튼을 눌러요.',
    lesson: '메일은 보낸 주소와 연결 주소부터 확인해요. 겁을 주며 서두르게 하거나 비밀번호를 묻는 메일은 의심해요.' },
  { ac: '#5fe0c8', ill: `<svg class="ill" viewBox="0 0 120 100"><rect x="2" y="16" width="58" height="38" rx="4" fill="#2a2742" stroke="#8f88aa" stroke-width="2.5"/><rect x="-4" y="54" width="70" height="6" rx="3" fill="#8f88aa"/><text x="31" y="44" text-anchor="middle" font-family="Jua,sans-serif" font-size="20" fill="#5fe0c8">37</text><rect x="74" y="6" width="40" height="80" rx="9" fill="#232036" stroke="#5fe0c8" stroke-width="2.5"/><rect x="79" y="22" width="30" height="14" rx="4" fill="#5fe0c8"/><text x="94" y="33" text-anchor="middle" font-family="Jua,sans-serif" font-size="10" fill="#10302a">37</text><rect x="79" y="40" width="30" height="14" rx="4" fill="#3a3555"/><rect x="79" y="58" width="30" height="14" rx="4" fill="#3a3555"/></svg>`, name: '승인 요청 폭탄', match: 'otp', time: 30,
    rule: '노트북 화면의 <b>번호와 위치가 둘 다 같은</b> 요청만 승인해요. 서울뿐 아니라 해외 지점에서 로그인할 때도 있어요. 하나라도 다르면 거절해요.',
    lesson: '내가 하지 않은 로그인 요청은 절대 승인하지 않아요. 번호와 로그인 위치를 함께 확인하면, 번호를 몰래 알아낸 공격자도 걸러 낼 수 있어요.' },
];

/* 미니게임 ② 서버실 복구 (5일차) */
export const ROUNDS2 = [
  { ac: '#ff7a7a', ill: `<svg class="ill" viewBox="0 0 120 100"><rect x="14" y="10" width="62" height="80" rx="6" fill="#2a2c40" stroke="#5a5e80" stroke-width="2.5"/><rect x="21" y="18" width="48" height="16" rx="3" fill="#ff5a5a"/><rect x="21" y="40" width="48" height="16" rx="3" fill="#3a3e58"/><rect x="21" y="62" width="48" height="16" rx="3" fill="#3a3e58"/><circle cx="62" cy="26" r="3" fill="#fff"/><path d="M76 26h14c8 0 8 12 16 12" fill="none" stroke="#ffb84d" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 7"/><rect x="98" y="32" width="16" height="12" rx="2" fill="#ffb84d"/></svg>`, name: '랜선 뽑기', match: 'log', time: 24,
    rule: '빨갛게 잠기는 <b>감염 서버의 랜선을 뽑아</b> 떼어 내요. 노랗게 깜빡이면 곧 감염돼요. 미리 뽑으면 막을 수 있어요. <b>멀쩡한 서버</b>를 끊으면 기회가 줄어요. 서버 절반이 잠기면 실패예요.',
    lesson: '랜섬웨어가 퍼지면 가장 먼저 감염된 기기를 망에서 떼어 내요. 전원을 끄기보다 랜선부터 뽑아야 퍼지는 걸 막고 기록도 남아요.' },
  { ac: '#7fb4ff', ill: `<svg class="ill" viewBox="0 0 120 100"><rect x="10" y="30" width="44" height="54" rx="6" fill="#2a3d55" stroke="#7fb4ff" stroke-width="2.5"/><rect x="18" y="40" width="28" height="6" rx="3" fill="#7fb4ff"/><circle cx="32" cy="66" r="8" fill="none" stroke="#7fb4ff" stroke-width="3"/><rect x="66" y="30" width="44" height="54" rx="6" fill="#2b2d43" stroke="#5a5e80" stroke-width="2.5"/><path d="M78 50l20 20M98 50L78 70" stroke="#ff7a7a" stroke-width="4" stroke-linecap="round"/><path d="M58 18h4M60 16v4" stroke="#ffe08a" stroke-width="3" stroke-linecap="round"/></svg>`, name: '백업 고르기', match: 'bak', time: 32,
    rule: '<b>감염되기 전에</b> 만든 백업 가운데, 망과 <b>떨어져 보관한</b> 백업을 골라요. 세 번 맞히면 성공이에요. 망에 연결된 백업은 같이 잠겼을 수 있어요.',
    lesson: '백업은 망과 떨어진 곳에 따로 보관해야 랜섬웨어에 함께 잠기지 않아요. 복구할 땐 감염 전 시점의 백업을 골라요.' },
  { ac: '#c9a6ff', ill: `<svg class="ill" viewBox="0 0 120 100"><rect x="8" y="18" width="30" height="64" rx="6" fill="#2d2b45" stroke="#c9a6ff" stroke-width="2.5"/><text x="23" y="56" text-anchor="middle" font-family="Jua,sans-serif" font-size="22" fill="#c9a6ff">1</text><rect x="45" y="18" width="30" height="64" rx="6" fill="#2d2b45" stroke="#8a84b8" stroke-width="2.5"/><text x="60" y="56" text-anchor="middle" font-family="Jua,sans-serif" font-size="22" fill="#8a84b8">2</text><rect x="82" y="18" width="30" height="64" rx="6" fill="#2d2b45" stroke="#5a5680" stroke-width="2.5"/><text x="97" y="56" text-anchor="middle" font-family="Jua,sans-serif" font-size="22" fill="#5a5680">3</text></svg>`, name: '대응 순서', match: 'acl', time: 26,
    rule: '랜섬웨어 사고가 났을 때 할 일을 <b>순서대로</b> 눌러요. 다섯 가지 중에 함정 카드도 섞여 있어요. 순서가 틀리거나 함정을 누르면 기회가 줄어요.',
    lesson: '분리 → 신고 → 증거 남기기 → 분리 백업으로 복구 → 알리기. 몸값을 보내도 풀어 준다는 보장은 없어요.' },
];

/* 미니게임 ③ 암호 해독 (7일차) */
export const ROUNDS3 = [
  { ac: '#ffd66e', ill: `<svg class="ill" viewBox="0 0 120 100"><circle cx="60" cy="50" r="38" fill="#2d2b45" stroke="#ffd66e" stroke-width="3"/><circle cx="60" cy="50" r="24" fill="#1d1a33" stroke="#8a84b8" stroke-width="2"/><text x="60" y="58" text-anchor="middle" font-family="Jua,sans-serif" font-size="22" fill="#ffd66e">+3</text><text x="60" y="22" text-anchor="middle" font-family="Jua,sans-serif" font-size="12" fill="#c9c4e4">A→D</text></svg>`, name: '다이얼 해독', match: 'enc', time: 34,
    rule: '글자를 몇 칸씩 밀어 숨긴 암호문이에요. 다이얼을 돌려 <b>읽히는 영어 단어</b>가 나오면 "해독!"을 눌러요. 단어 세 개를 풀면 성공이에요.',
    lesson: '글자를 정해진 칸만큼 밀어 숨기는 걸 시저 암호라고 해요. 열쇠(몇 칸)만 알면 풀려요. 요즘 암호는 열쇠가 훨씬 길고 복잡해서 이렇게는 못 풀어요.' },
  { ac: '#5fe0c8', ill: `<svg class="ill" viewBox="0 0 120 100"><rect x="12" y="16" width="96" height="68" rx="8" fill="#232138" stroke="#5fe0c8" stroke-width="2.5"/><path d="M22 32h76M22 46h76M22 60h76M22 74h76" stroke="#4a4670" stroke-width="3"/><rect x="18" y="52" width="84" height="14" rx="4" fill="none" stroke="#ff6b6b" stroke-width="3"/></svg>`, name: '기록 대조', match: 'log', time: 32,
    rule: '왼쪽 <b>신 인턴의 평소 기록</b>과 다른 줄을 찾아 눌러요. 시간, 기기, 위치 중 하나라도 이상하면 침입 흔적이에요. 평소와 같은 줄을 누르면 기회가 줄어요.',
    lesson: '"누가 했는지"는 느낌이 아니라 기록으로 따져요. 평소 기록과 다른 로그인을 찾으면, 범인이 아니라 침입 경로가 보여요.' },
  { ac: '#ff7a7a', ill: `<svg class="ill" viewBox="0 0 120 100"><path d="M60 12l38 14v22c0 22-16 36-38 42-22-6-38-20-38-42V26z" fill="#2d2b45" stroke="#ff7a7a" stroke-width="3"/><path d="M44 50l11 11 22-24" fill="none" stroke="#5ef2b0" stroke-width="5" stroke-linecap="round"/></svg>`, name: '마지막 방어', match: 'bak', time: 60,
    rule: 'T.로이의 최종 공격이 하나씩 날아와요. 시간 안에 <b>맞는 대응</b>을 골라요. 아래 장비가 맞는 공격이면 장비를 눌러 바로 막을 수 있어요. 장비는 <b>개수 제한 없이</b> 써요.',
    lesson: '7일 동안 배운 대응이 모두 나왔어요. 확인하고, 떼어 내고, 꼭 필요한 권한만 주는 습관이 마지막까지 회사를 지켜요.' },
];

export function runRound(idx, o) {
  const { bag, flags, diff, isPaused, onPause, sound, GEAR, gearIcon } = o;
  const SET = o.set === 'ransom' ? 1 : o.set === 'cipher' ? 2 : 0, R = [ROUNDS, ROUNDS2, ROUNDS3][SET][idx];
  if (!document.getElementById('mgCss')) { const st = document.createElement('style'); st.id = 'mgCss'; st.textContent = CSS; document.head.appendChild(st); }
  const root = document.createElement('div'); root.id = 'mg'; root.style.setProperty('--ac', R.ac); document.body.appendChild(root);
  root.innerHTML = `<div class="mgTop"><span class="rn">${idx + 1}</span><span class="tt"><small>${['계정 지키기 훈련', '서버실 복구 훈련', '암호 해독 작전'][SET]} · ${idx + 1}/3</small><b>${R.name}</b></span><span class="cnt" id="mgCnt"></span>
    <div class="tbar" id="mgTb"><i></i></div><span class="tnum" id="mgTn"></span><div class="lives" id="mgLv"></div>
    <button type="button" class="hint" id="mgHint" style="display:none">힌트</button><button type="button" id="mgPause" aria-label="일시정지">Ⅱ</button></div>
    <div class="mgBody" id="mgB"></div>`;
  requestAnimationFrame(() => root.classList.add('on'));
  const $ = id => root.querySelector('#' + id), B = $('mgB');
  $('mgPause').onclick = () => onPause && onPause();
  const hideHud = on => ['mgTb', 'mgTn', 'mgLv'].forEach(id => $(id).style.visibility = on ? 'hidden' : '');
  hideHud(true);

  let hold = false, lives = 3 + (diff === 'easy' ? 1 : 0), lost = 0, hints = 0, bak = 0, extraT = 0, otpBoost = false; const used = [];
  const drawLives = () => { $('mgLv').innerHTML = Array.from({ length: lives + lost }, (_, i) => SHIELD.replace('<svg', `<svg class="${i < lives ? '' : 'gone'}"`)).join(''); };
  const cnt = t => { const c = $('mgCnt'); c.textContent = t || ''; c.classList.toggle('on', !!t); };
  const tip = (t, kind) => { let el = root.querySelector('.mgTip'); if (!el) { el = document.createElement('div'); B.appendChild(el); } el.textContent = t; el.className = 'mgTip on ' + (kind || ''); clearTimeout(tip.t); tip.t = setTimeout(() => el.classList.remove('on'), 1700); };
  const hurt = why => { lives--; lost++; drawLives(); sound.play('alert'); if (navigator.vibrate) navigator.vibrate([40, 30, 40]);
    let f = B.querySelector('.mgFlash'); if (!f) { f = document.createElement('div'); f.className = 'mgFlash'; B.appendChild(f); } f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); if (why) tip(why, 'bad'); };
  const setHint = () => { const h = $('mgHint'); h.style.display = hints > 0 || h.dataset.had ? '' : 'none'; h.disabled = hints <= 0; h.textContent = hints > 0 ? `💡 힌트 ${hints}` : '힌트 없음'; };
  const pop = (b, sub, col) => { const el = document.createElement('div'); el.className = 'mgPop'; if (col) el.style.setProperty('--pc', col);
    el.innerHTML = `<i><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i><div><b>${b}</b><span>${sub}</span></div>`; B.appendChild(el);
    requestAnimationFrame(() => el.classList.add('on')); setTimeout(() => { el.classList.remove('on'); setTimeout(() => el.remove(), 250); }, 1100); };
  const T0 = diff === 'easy' ? 5 : diff === 'hard' ? -4 : 0;

  /* 일시정지를 반영하는 시계 · 타이머 */
  const clock = { t: 0, last: performance.now() };
  (function ck(now) { if (!root.isConnected) return; const dt = Math.min(0.1, (now - clock.last) / 1000); clock.last = now; if (!isPaused() && !hold) clock.t += dt; requestAnimationFrame(ck); })(performance.now());
  const after = (sec, fn) => { const at = clock.t + sec; const w = () => { if (!root.isConnected) return; if (clock.t >= at) fn(); else requestAnimationFrame(w); }; requestAnimationFrame(w); };
  function timer(sec, onEnd) {
    const start = clock.t; let dead = false; const tb = $('mgTb').querySelector('i'), tn = $('mgTn'); hideHud(false);
    const tick = () => { if (dead || !root.isConnected) return; const left = sec - (clock.t - start);
      tb.style.transform = `scaleX(${Math.max(0, left / sec)})`; $('mgTb').classList.toggle('low', left < 6); tn.textContent = Math.max(0, Math.ceil(left));
      if (left <= 0) { dead = true; onEnd(); return; } requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    return { stop() { dead = true; }, get left() { return sec - (clock.t - start); } };
  }

  /* ---------- 준비 화면 ---------- */
  function prep() {
    return new Promise(res => {
      let sel = null; const ids = [...new Set(bag)];
      B.innerHTML = `<div class="mgCard"><div class="mgArt">${R.ill}<small>ROUND ${idx + 1} / 3</small><h2>${R.name}</h2><p>${R.rule}</p></div>
        <div class="mgSide"><h3>보안 장비 꺼내기<small>1개까지 · 쓰면 가방에서 사라져요</small></h3>
        ${ids.length ? `<div class="mgGrid">${ids.map(id => { const m = R.match === id; const e = EFFECT[id]; return `<button type="button" data-id="${id}"><img src="${gearIcon(id)}" alt=""><div><b>${GEAR[id].name}</b><span>${m ? e[0].replace(/\d+/, n => n * 2) : e[0]}</span></div>${m ? '<em>딱 맞아요 ×2</em>' : ''}</button>`; }).join('')}</div>`
          : '<div class="mgNone">가방에 보안 장비가 없어요. 장비 없이 도전해요.</div>'}
        <button type="button" class="mgGo" id="mgGo">시작하기</button></div></div>`;
      const grid = B.querySelector('.mgGrid');
      if (grid) grid.onclick = e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.id; sel = sel === id ? null : id;
        grid.querySelectorAll('button').forEach(x => x.classList.toggle('sel', x.dataset.id === sel)); sound.play('click'); };
      $('mgGo').onclick = () => { sound.play('go');
        if (sel) { used.push(sel); const [, kind, n] = EFFECT[sel], k = R.match === sel ? 2 : 1;
          if (kind === 'lives') lives += n * k; if (kind === 'time') extraT += n * k; if (kind === 'hint') hints += n * k; if (kind === 'bak') bak += n * k; if (sel === 'otp' && idx === 2) otpBoost = true; }
        $('mgLv').style.visibility = ''; drawLives(); $('mgHint').dataset.had = hints ? '1' : ''; setHint(); res(); };
    });
  }

  /* ---------- 1라운드: 포스트잇 수색 ---------- */
  function playPostit() {
    return new Promise(res => {
      const TAG = '<span class="tag"><svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>들추기</span>';
      B.innerHTML = `<div class="stage"><div class="desk2">
        <div class="o cork"></div><div class="o lamp"></div>
        <div class="o mon2"><div class="scr"><b>LOOPLAB</b><i></i><i class="d"></i></div></div>
        <div class="o mug2"></div>
        <div class="o lift kbd2" data-k="kbd">${'<span></span>'.repeat(42)}${TAG}</div>
        <div class="o lift pad2" data-k="pad">${TAG}</div>
        <div class="o lift books" data-k="books"><i></i><i></i><i></i><i></i>${TAG}</div>
        <div class="o lift cal2" data-k="cal">12${TAG}</div>
        <div class="o lift note2" data-k="note"><b></b>${TAG}</div>
        <div class="o lift phone2" data-k="phone">${TAG}</div></div></div>`;
      const desk = B.querySelector('.desk2');
      /* 보이는 자리 / 들춰야 보이는 자리 [자리, left%, top%, 회전, 압정] */
      const OPEN = [['cork', 3.5, 6, -5, 1], ['cork', 14.5, 8, 6, 1], ['cork', 8.5, 17, -3, 1], ['mon', 34.5, 5, -8], ['mon', 57.5, 5, 6], ['mon', 46, 26, -4]];
      const HID = [['kbd', 46, 61, 4], ['pad', 72.5, 62, -6], ['books', 86, 12, 5], ['cal', 72, 10, -3], ['note', 6, 56, 6], ['phone', 87, 60, -5]];
      const PW = shuffle(['PW: Loop!2026', '비번 kim0315', 'admin / 1234', 'VPN shin#0907', '인트라넷 qwer!', '메일 sky77!!', '와이파이 loop5G', '서버 root99', '결재 PW 0000', 'ID shin / Pw 1q2w', '공유폴더 loop@@', 'NAS 비번 7788', '메신저 pw: haru2!', '프린터 admin1', '그룹웨어 Zx!23', '백업 pass99']);
      const DEC = shuffle(['점심 김밥', '3시 회의', '택배 수령', '우유 사기', '보고서 금요일까지', '화이팅 ☺', '회의실 B', '케이크 주문', '내선 2041', '화분 물 주기', '명함 신청', '월요일 주간회의', '토너 교체', '복사지 2박스', '생일 축하해요!', '오늘도 수고 ☺']);
      const nPw = 5 + (flags.share ? 1 : 0);
      const hidSpots = shuffle(HID), openSpots = shuffle(OPEN), notes = [];
      /* 비밀번호 메모 3개는 물건 밑에, 나머지는 보이는 곳에 · 다른 메모 2개도 물건 밑에 섞어요 */
      const hp = 2 + (Math.random() < 0.5 ? 1 : 0), hd = 2 + (Math.random() < 0.5 ? 1 : 0);
      const jit = sp => { const [k, x, y, r, pin] = sp, j = k === 'cork' ? 1.5 : k === 'mon' ? 2 : 1.2;
        return [k, Math.max(1, Math.min(90, x + (Math.random() * 2 - 1) * j)), Math.max(2, Math.min(k === 'desk' ? 80 : 70, y + (Math.random() * 2 - 1) * j)), r + Math.round((Math.random() * 2 - 1) * 5), pin]; };
      PW.slice(0, nPw).forEach((t, i) => notes.push({ t: flags.share && i === 0 ? '팀장님 계정 Hong!77' : t, pw: true, spot: jit(i < hp ? hidSpots.pop() : openSpots.pop()) }));
      DEC.slice(0, 4).forEach((t, i) => notes.push({ t, pw: false, spot: jit(i < hd ? hidSpots.pop() : openSpots.pop()) }));
      const colors = ['y', 'p', 'm', 'b'];
      let found = 0, done = false;
      notes.forEach(n => { const [k, x, y, r, pin] = n.spot; const el = document.createElement('button'); el.type = 'button';
        const hid = !['cork', 'mon', 'desk'].includes(k);
        el.className = `pn ${pick(colors)}${pin ? ' pin' : ''}${hid ? ' hid' : ''}`; el.textContent = n.t;
        el.style.left = x + '%'; el.style.top = y + '%'; el.style.transform = `rotate(${r}deg)`; if (k === 'mon') el.style.zIndex = 7;
        desk.appendChild(el); n.el = el; n.hidK = hid ? k : null;
        el.onclick = () => { if (done || el.classList.contains('gone')) return;
          if (n.pw) { el.classList.add('gone'); found++; sound.play('store'); if (navigator.vibrate) navigator.vibrate(10); cnt(`🔑 ${found} / ${nPw}`); if (found >= nPw) finish(true); }
          else { el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad'); hurt('비밀번호가 아닌 메모예요'); if (lives <= 0) finish(false); } }; });
      desk.querySelectorAll('.lift').forEach(l => l.onclick = e => { if (done || e.target.closest('.pn')) return; l.classList.toggle('up'); sound.play(l.classList.contains('up') ? 'page' : 'click'); });
      after(0.6, () => desk.querySelectorAll('.lift').forEach((l, i) => setTimeout(() => l.classList.add('hint-wiggle'), i * 120)));
      cnt(`🔑 0 / ${nPw}`);
      tip('물건을 눌러 들춰 보세요', 'good');
      const tm = timer(R.time + extraT + T0, () => finish(false));
      $('mgHint').onclick = () => { if (hints <= 0 || done) return; const left = notes.filter(n => n.pw && !n.el.classList.contains('gone')); if (!left.length) return; hints--; setHint(); sound.play('notify');
        const n = left.find(n => n.hidK) || left[0]; const lift = n.hidK && desk.querySelector(`.lift[data-k="${n.hidK}"]`); const el = lift && !lift.classList.contains('up') ? lift : n.el;
        el.classList.remove('glow'); void el.offsetWidth; el.classList.add('glow'); };
      function finish(ok) { if (done) return; done = true; tm.stop(); res({ ok, stat: `찾은 메모 ${found}/${nPw}` }); }
    });
  }

  /* ---------- 2라운드: 가짜 메일 ---------- */
  const LINK = (t, u) => `<span class="lcard"><i><svg viewBox="0 0 24 24"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/></svg></i><span><b>${t}</b><small>누르면 이동해요 · <u>${u}</u></small></span></span>`;
  const ATT = (t, ext) => `<span class="att"><i>${ext}</i>${t}</span>`;
  const NOT_CO = '@looplab.co.kr로 끝나지 않아요', GO_OUT = '회사 주소가 아닌 곳으로 연결돼요';
  /* 가짜 메일 (수상한 곳 2~3군데) · hard: 어려움에서 바뀌는 닮은 주소 */
  const FAKES = [
    { av: '인', avc: '#e05a4a', name: '인사팀', addr: 'hr@looplab-hr.net', addrWhy: NOT_CO, hard: ['hr@1ooplab.co.kr', '회사 이름의 l이 숫자 1로 바뀌었어요 (1ooplab)'], tag: '긴급', sub: '12월 급여 명세서 확인',
      body: [['안녕하세요, 인사팀입니다.'], ['12월 급여 명세서가 발송되었습니다.'], ['오늘 18시까지 확인하지 않으면 급여 지급이 보류됩니다.', '겁을 주며 서두르게 만들어요'], [LINK('급여 명세서 보기', 'looplab-pay.xyz/login'), GO_OUT], ['인사팀 강차단 드림']] },
    { av: 'IT', avc: '#3d7fe0', name: 'IT 지원팀', addr: 'it-help@looplab-support.com', addrWhy: NOT_CO, sub: '계정 보안 점검 안내',
      body: [['안녕하세요, IT 지원팀입니다.'], ['보안 점검을 위해 현재 비밀번호를 적어 회신해 주세요.', '비밀번호를 묻는 회사 메일은 없어요'], [ATT('점검양식.pdf.exe', 'EXE'), '문서처럼 보이는 실행 파일이에요'], ['IT 지원팀 드림']] },
    { av: '총', avc: '#c98a2b', name: '총무팀', addr: 'parcel@looplab-mail.net', addrWhy: NOT_CO, hard: ['parcel@looplab.co', '끝이 .co.kr이 아니라 .co로 끝나요'], tag: '알림', sub: '사내 택배 보관 기간 만료',
      body: [['안녕하세요, 총무팀입니다.'], ['보관 중인 택배가 오늘 반송될 예정입니다.', '오늘 안에 하라고 재촉해요'], ['받으시려면 아래에서 회사 계정으로 로그인해 주세요.', '택배를 받는 데 로그인은 필요 없어요'], [LINK('택배 받기 신청', 'looplab-parcel.top/check'), GO_OUT], ['총무팀 드림']] },
    { av: '대', avc: '#6b5bd6', name: '대표이사', addr: 'ceo.looplab@gmail.com', addrWhy: '회사 메일이 아니라 개인 메일 주소예요', sub: '급히 부탁할 일이 있어요',
      body: [['회의 중이라 전화가 어려워요.'], ['거래처 선물용 문화상품권 10장을 사서 번호를 보내 주세요.', '돈이나 상품권 번호를 메일로 달라고 해요'], ['다른 사람에게는 아직 말하지 말아 주세요.', '비밀로 하라고 해요'], ['대표 드림']] },
    { av: 'IT', avc: '#2f7fb8', name: '메일 관리자', addr: 'mail-admin@looplab-support.com', addrWhy: NOT_CO, hard: ['mail-admin@looplab.co.kr.help', '.co.kr 뒤에 다른 주소가 더 붙어 있어요'], tag: '경고', sub: '메일함 용량 초과',
      body: [['메일함이 가득 차 새 메일을 받을 수 없습니다.'], ['24시간 안에 인증하지 않으면 모든 메일이 삭제됩니다.', '겁을 주며 서두르게 만들어요'], [LINK('메일함 용량 늘리기', 'looplab-mail.help/verify'), GO_OUT], ['메일 관리자 드림']] },
    { av: '공', avc: '#2aa198', name: '문서 공유', addr: 'share@looplab-drive.net', addrWhy: NOT_CO, sub: '[공유] 2027 사업계획.xlsx',
      body: [['문서가 공유되었습니다.'], ['문서를 열려면 회사 계정으로 다시 로그인하세요.', '문서를 보는데 로그인을 또 하라고 해요'], [ATT('2027_사업계획.xlsx.html', 'HTML'), '문서처럼 보이지만 웹페이지 파일이에요'], ['문서 공유 알림']] },
  ];
  /* 진짜 메일 (수상한 곳 없음) */
  const REALS = [
    { av: '인', avc: '#2fa36b', name: '인사팀', addr: 'hr@looplab.co.kr', sub: '12월 급여 명세서 안내',
      body: [['안녕하세요, 인사팀입니다.'], ['12월 급여 명세서는 사내 인트라넷 [급여] 메뉴에서 확인할 수 있어요.'], ['메일로 링크는 따로 보내지 않아요.'], ['인사팀 강차단 드림']] },
    { av: '총', avc: '#2fa36b', name: '총무팀', addr: 'general@looplab.co.kr', sub: '12월 소방 훈련 안내',
      body: [['안녕하세요, 총무팀입니다.'], ['다음 주 목요일 오후 3시에 소방 훈련이 있어요.'], ['안내 방송이 나오면 가까운 계단으로 이동해 주세요.'], ['총무팀 드림']] },
    { av: 'IT', avc: '#2fa36b', name: 'IT 지원팀', addr: 'it@looplab.co.kr', sub: '보안 교육 일정 안내',
      body: [['안녕하세요, IT 지원팀입니다.'], ['다음 주 화요일에 전 직원 보안 교육이 있어요.'], ['교육 자료는 사내 인트라넷 [공지]에 올려 둘게요.'], ['비밀번호는 누구에게도 알려 주지 마세요.']] },
    { av: '디', avc: '#2fa36b', name: '디자인팀', addr: 'design@looplab.co.kr', sub: '새 명함 시안 확인',
      body: [['안녕하세요, 디자인팀입니다.'], ['새 명함 시안이 나왔어요.'], ['사내 메신저 디자인 채널에 올려 뒀으니 의견 주세요.'], ['디자인팀 드림']] },
  ];
  const FILL = [['기', '#8a8199', '주간 회의록 공유', '기획팀'], ['총', '#e3a35b', '사내 동호회 안내', '총무팀'], ['개', '#7a8db0', '배포 일정 변경', '개발팀'], ['인', '#9a86c4', '신규 입사자 소개', '인사팀'], ['마', '#c47a9a', '12월 뉴스레터', '마케팅팀']];
  function playMail() {
    return new Promise(res => {
      /* 첫 메일은 가짜, 둘째는 진짜 또는 다른 가짜 · 시간은 오전 9~11시 사이에서 차례로 */
      const fk = shuffle(FAKES), mk = m => { const h = diff === 'hard' && m.hard; return { ...m, real: false, addr: h ? m.hard[0] : m.addr, addrWhy: h ? m.hard[1] : m.addrWhy }; };
      const MAILS = [mk(fk[0]), Math.random() < 0.5 ? { ...pick(REALS), real: true } : mk(fk[1])];
      let mins = 9 * 60 + 5 + Math.floor(Math.random() * 50); MAILS.forEach(m => { mins += 4 + Math.floor(Math.random() * 25); m.time = `오전 ${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`; });
      const fill = shuffle(FILL).slice(0, 2);
      const order = [0, 1]; let idxM = 0, done = false, ok = 0, showId = 0;
      const tm = timer(R.time + extraT + T0, () => finish(false));
      function show() {
        const M = MAILS[order[idxM]], segs = [];
        const seg = (html, why) => { segs.push({ why }); return `<span class="seg" data-i="${segs.length - 1}">${html}</span>`; };
        const list = order.map((kk, j) => { const m = MAILS[kk]; return `<div class="mi${j === idxM ? ' cur' : ''}"><span class="av" style="background:${m.avc}">${m.av}</span><div><b>${m.tag ? '[' + m.tag + '] ' : ''}${m.sub}</b><span>${m.name} · ${m.time}</span></div></div>`; }).join('')
          + fill.map(([a, c, t, n]) => `<div class="mi dim"><span class="av" style="background:${c}">${a}</span><div><b>${t}</b><span>${n} · 어제</span></div></div>`).join('');
        B.innerHTML = `<div class="mframe"><div class="mapp"><div class="mrail"><i class="on">📥</i><i>⭐</i><i>📤</i><i>🗑️</i></div><div class="mlist"><div class="hd">받은편지함</div>${list}<div class="memo"><b>📌 기억하기</b>회사 메일은 항상<br><u>@looplab.co.kr</u><br>로 끝나요</div></div>
          <div class="mview2"><div class="mh"><span class="av" style="background:${M.avc}">${M.av}</span><div class="who"><b>${M.name}</b>${seg('&lt;' + esc(M.addr) + '&gt;', M.addrWhy)}<br>받는 사람: 전 직원</div><time>${M.time}</time></div>
          <div class="msub">${M.tag ? `<span class="tag">${M.tag}</span>` : ''}${seg(M.sub)}</div>
          <div class="mbd">${M.body.map(([h, why]) => `<div>${seg(h, why)}</div>`).join('')}</div>
          <div class="whyList"></div><div class="mbar"><span>↩ 답장</span><span>↪ 전달</span><button type="button" class="realBtn">✓ 수상한 곳 없음 · 진짜 메일</button></div></div></div></div>`;
        const need = segs.filter(s => s.why).length; let got = 0, lastHit = clock.t, my = ++showId;
        /* 7초 동안 못 찾으면 남은 곳 하나가 옅은 빨강으로 깜빡여요 (진짜 메일이면 초록 버튼) */
        (function nudge() { if (done || my !== showId || !root.isConnected) return;
          if (clock.t - lastHit > 7) { lastHit = clock.t; const v = B.querySelector('.mview2'); if (v) { const t = M.real ? v.querySelector('.realBtn') : [...v.querySelectorAll('.seg')].find(el => segs[+el.dataset.i].why && !el.classList.contains('found'));
            if (t) { t.classList.remove('nudge'); void t.offsetWidth; t.classList.add('nudge'); } } }
          requestAnimationFrame(nudge); })(); cnt(`✉️ 메일 ${idxM + 1} / 2${need ? ` · 수상한 곳 0/${need}` : ''}`);
        const view = B.querySelector('.mview2');
        view.onclick = e => { if (done) return; const el = e.target.closest('.seg'); if (!el || el.classList.contains('found')) return; const s = segs[+el.dataset.i];
          if (s.why) { el.classList.add('found'); el.classList.remove('nudge'); got++; lastHit = clock.t; sound.play('store'); el.insertAdjacentHTML('beforeend', `<span class="num">${got}</span>`); view.querySelector('.whyList').insertAdjacentHTML('beforeend', `<span><i>${got}</i>${s.why}</span>`);
            cnt(`✉️ 메일 ${idxM + 1} / 2 · 수상한 곳 ${got}/${need}`); if (got >= need) { ok++; sound.play('done'); pop('가짜 메일 걸러 냄!', `수상한 곳 ${need}군데를 모두 찾았어요`); next(); } }
          else { el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad'); hurt(M.real ? '이 부분은 정상이에요' : '여기는 수상한 곳이 아니에요'); if (lives <= 0) finish(false); } };
        view.querySelector('.realBtn').onclick = e => { e.stopPropagation(); if (done) return;
          if (M.real) { sound.play('done'); ok++; pop('진짜 메일 맞아요!', '수상한 곳이 없는 회사 메일이에요'); view.querySelectorAll('.seg').forEach(s => s.classList.add('okk')); next(); }
          else { hurt('수상한 곳이 아직 남아 있어요'); if (lives <= 0) finish(false); } };
        $('mgHint').onclick = () => { if (hints <= 0 || done) return; hints--; setHint(); sound.play('notify');
          const tgt = M.real ? view.querySelector('.realBtn') : [...view.querySelectorAll('.seg')].find(el => segs[+el.dataset.i].why && !el.classList.contains('found'));
          if (tgt) { tgt.classList.remove('glow'); void tgt.offsetWidth; tgt.classList.add('glow'); } };
      }
      function next() { idxM++; showId++; if (idxM >= order.length) { tm.stop(); return after(1.1, () => finish(true)); } after(1.3, () => { if (!done) show(); }); }
      function finish(okk) { if (done) return; done = true; tm.stop(); res({ ok: okk, stat: `해결한 메일 ${ok}/2` }); }
      show();
    });
  }

  /* ---------- 3라운드: 승인 요청 폭탄 ---------- */
  function playMfa() {
    return new Promise(res => {
      const BR = { '한국 서울 지점': [97, 19], '미국 실리콘밸리 지점': [15, 20], '싱가포르 지점': [87, 36] };
      const MAP = `<svg class="wmap" viewBox="0 0 120 60"><path class="land" d="M6 14Q20 5 38 10Q42 16 33 22Q28 29 21 30Q14 26 10 21Z"/><path class="land" d="M28 32Q35 32 35 40Q33 50 28 55Q25 46 26 38Z"/><path class="land" d="M53 12Q70 5 92 7Q109 9 113 17Q107 26 99 28Q93 34 85 31Q77 28 70 26Q60 24 55 20Z"/><path class="land" d="M55 28Q66 26 68 34Q66 45 60 51Q56 42 54 34Z"/><path class="land" d="M95 43Q106 40 109 46Q103 53 96 49Z"/>`
        + Object.values(BR).map(([x, y]) => `<circle class="br" cx="${x}" cy="${y}" r="1.8"/>`).join('') + `<g id="mgPin" style="display:none"><circle class="ring" r="4"/><path class="pin" d="M0 0c-3-4-4.5-6-4.5-8a4.5 4.5 0 0 1 9 0c0 2-1.5 4-4.5 8z"/><circle r="1.6" cy="-8" fill="#fff"/></g></svg>`;
      B.innerHTML = `<div class="mfa2"><div class="lap2"><div class="lid"><div class="scr idle"><span class="logo">LOOPLAB 로그인 · 홍 팀장 노트북</span>
        <div class="lgrid"><div><em>확인 번호</em><div class="num idle" id="mgNum">—</div></div><div><em>로그인 위치</em>${MAP}<span class="pl" id="mgPl">로그인 안 함</span></div></div>
        <div class="st" id="mgSt">지금은 로그인하지 않았어요. 지금 오는 요청은 내 것이 아니에요.</div><div class="lbar" id="mgLb"><i></i></div></div></div><div class="base"></div>
        <div class="rule">노트북의 번호와 위치가 둘 다 같은 요청만 승인</div></div>
        <div class="ph2"><div class="wall"></div><div class="notch"></div><div class="clock">0${1 + Math.floor(Math.random() * 6)}:${String(Math.floor(Math.random() * 60)).padStart(2, "0")}</div><div class="stack" id="mgPh"></div></div></div>`;
      const ph = $('mgPh'), dur = R.time + extraT + T0, fast = flags.approve ? 0.8 : 1;
      let curNum = null, curPlace = null, done = false, okReal = 0, wrong = 0;
      const tm = timer(dur, () => finish());
      const FAR = ['러시아 모스크바', '브라질 상파울루', '미국 오하이오', '베트남 하노이', '나이지리아 라고스'], NEAR = Object.keys(BR);
      const rnd2 = () => String(10 + Math.floor(Math.random() * 90));
      cnt('✅ 진짜 로그인 0 / 3');
      function spawn(real, onRes) {
        if (done || !ph.isConnected) return;
        let num, place, kind = 'num';
        if (real) { num = curNum; place = curPlace; }
        else { const r = Math.random();
          if (r < 0.3) { num = curNum && Math.random() < 0.4 ? curNum : rnd2(); place = pick(FAR); }
          else if (r < 0.52 && curNum) { num = curNum; place = pick(NEAR.filter(p => p !== curPlace)); } /* 번호는 같은데 다른 지점 */
          else if (r < 0.8) { do num = rnd2(); while (num === curNum); place = curPlace && Math.random() < 0.6 ? curPlace : pick(NEAR); }
          else { kind = 'none'; place = pick([...NEAR, ...FAR]); } }
        const why = kind === 'none' ? '번호가 없는 요청이었어요' : !curNum ? '지금은 로그인 중이 아니었어요' : num !== curNum ? '번호가 달랐어요' : '위치가 달랐어요';
        const el = document.createElement('div'); el.className = 'nt' + (otpBoost ? ' otp' : '');
        el.innerHTML = `<div class="h"><i>🔐</i>루프랩 · 지금</div><div class="b">${kind === 'none' ? '로그인을 승인할까요? <u>번호 없음</u>' : `번호 <u>${num}</u> · ${place}`}</div>
          <div class="bt"><button type="button" class="no">거절</button><button type="button" class="yes">승인</button></div><i class="life"></i>`;
        if (otpBoost && kind === 'num' && num === curNum && place === curPlace) el.querySelector('u').classList.add('hit');
        if (real) el.dataset.real = '1'; ph.prepend(el);
        /* 화면에 다 들어가지 않으면 오래된 가짜부터 치워요 (진짜 로그인 요청은 답할 때까지 남겨요) */
        while (ph.children.length > 1 && ph.scrollHeight > ph.clientHeight + 1) { const old = [...ph.children].reverse().find(c => c !== el && !c.dataset.real); if (!old) break; old.remove(); }
        let handled = false; const life = 5.2, born = clock.t, lf = el.querySelector('.life');
        (function an() { if (handled || !el.isConnected) return; const k = 1 - (clock.t - born) / life; lf.style.transform = `scaleX(${Math.max(0, k)})`;
          if (real) $('mgLb').firstElementChild.style.transform = `scaleX(${Math.max(0, k)})`;
          if (k <= 0) { handled = true; if (real) { tip('진짜 로그인을 놓쳤어요', 'bad'); onRes(false); } el.classList.add('out'); setTimeout(() => el.remove(), 300); return; } requestAnimationFrame(an); })();
        const close = () => setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 300);
        el.querySelector('.yes').onclick = () => { if (handled || done) return; handled = true; delete el.dataset.real;
          if (real) { okReal++; el.classList.add('okk'); sound.play('done'); cnt(`✅ 진짜 로그인 ${okReal} / 3`); onRes(true); if (okReal >= 3) after(0.9, () => finish()); } else { wrong++; el.classList.add('bad'); hurt('공격자 요청이었어요 · ' + why); if (lives <= 0) finish(); } close(); };
        el.querySelector('.no').onclick = () => { if (handled || done) return; handled = true; delete el.dataset.real;
          if (real) { tip('내 로그인이었어요. 번호와 위치가 같았어요', 'bad'); sound.play('page'); onRes(false); } else { sound.play('click'); el.classList.add('okk'); } close(); };
      }
      after(1.2, function loopFake() { if (done) return; spawn(false); const k = 1 - Math.max(0, tm.left) / dur; after(Math.max(1.35, (2.4 - k * 0.9) * fast), loopFake); });
      const scr = B.querySelector('.lap2 .scr'), pin = $('mgPin'), setLap = (st, num, txt, place) => { scr.className = 'scr ' + st; $('mgNum').textContent = num; $('mgNum').classList.toggle('idle', st === 'idle'); $('mgSt').innerHTML = txt;
        if (place !== undefined) { $('mgPl').textContent = place || '로그인 안 함'; if (place) { const [x, y] = BR[place]; pin.setAttribute('transform', `translate(${x} ${y})`); pin.style.display = ''; } else pin.style.display = 'none'; } };
      const IDLE = () => setLap('idle', '—', '지금은 로그인하지 않았어요. 지금 오는 요청은 내 것이 아니에요.', null);
      /* 세 번 중 적어도 한 번은 해외 지점에서 로그인해요 */
      const plan = shuffle(['한국 서울 지점', pick(['미국 실리콘밸리 지점', '싱가포르 지점']), pick(NEAR)]);
      [0.14, 0.46, 0.76].forEach((f, j) => after(f * dur, () => { if (done) return; curNum = rnd2(); curPlace = plan[j];
        setLap('wait', curNum, '로그인 중… 휴대폰에서 <b>번호와 위치가 같은</b> 요청을 승인하세요', curPlace); sound.play('notify');
        after(0.6, () => spawn(true, ok => { curNum = null; curPlace = null;
          setLap(ok ? 'okk' : 'bad', ok ? '✓' : '✗', ok ? '로그인 성공! 내 요청을 잘 골랐어요.' : '로그인 실패. 내 요청을 놓쳤어요.');
          after(1.6, () => { if (!done && !curNum) IDLE(); }); })); }));
      function finish() { if (done) return; done = true; tm.stop(); res({ ok: lives > 0 && okReal >= 2, stat: `진짜 로그인 승인 ${okReal}/3 · 잘못 승인 ${wrong}` }); }
    });
  }

  /* ---------- ③ 1라운드: 다이얼 해독 ---------- */
  function playDial() {
    return new Promise(res => {
      const WORDS = [['INTERN', '인턴'], ['ACCOUNT', '계정'], ['TONIGHT', '오늘 밤']], A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const sh = (w, k) => [...w].map(c => A[(A.indexOf(c) + k + 26) % 26]).join('');
      let stage = 0, done = false, key = 0, cur = 0, busy = false;
      const tm = timer(R.time + extraT + T0, () => finish(false));
      B.innerHTML = `<div class="cy"><div class="cyL"><div class="cyMsg"><small>가로챈 암호문</small><div class="cyRow" id="cyC"></div><small>다이얼로 되돌린 글자</small><div class="cyRow pv" id="cyP"></div></div>
        <div class="cyWords" id="cyW"></div></div>
        <div class="cyR"><div class="dial" id="cyD"><div class="ring" id="cyRing"><i></i></div><b id="cyN">0</b><small>칸 되돌리기</small></div><div class="dialBtns"><button type="button" id="cyM">◀</button><button type="button" id="cyU">▶</button></div><button type="button" class="cyGo" id="cyGo">해독!</button></div></div>`;
      const word = () => WORDS[stage][0];
      const draw = () => { const c = sh(word(), key), p = sh(c, -cur);
        $('cyC').innerHTML = [...c].map(x => `<span>${x}</span>`).join(''); $('cyP').innerHTML = [...p].map(x => `<span>${x}</span>`).join('');
        $('cyN').textContent = cur; $('cyRing').style.transform = `rotate(${cur * 13.85}deg)`;
        $('cyW').innerHTML = WORDS.map((w, i) => `<b class="${i < stage ? 'on' : ''}">${i < stage ? w[0] + ' = ' + w[1] : '단어 ' + (i + 1)}</b>`).join(''); };
      const next = () => { key = 3 + Math.floor(Math.random() * 20); cur = 0; busy = false; draw(); };
      next(); if (flags && flags.clue) { hints++; setHint(); tip('모은 단서로 힌트 1번을 얻었어요', 'good'); }
      $('cyM').onclick = () => { if (done || busy) return; cur = (cur + 25) % 26; sound.play('click'); draw(); };
      $('cyU').onclick = () => { if (done || busy) return; cur = (cur + 1) % 26; sound.play('click'); draw(); };
      $('cyGo').onclick = () => { if (done || busy) return;
        if (cur === key) { busy = true; $('cyP').classList.add('ok'); sound.play('done'); stage++;
          pop(stage >= WORDS.length ? '"INTERN ACCOUNT TONIGHT"' : `${WORDS[stage - 1][0]} = ${WORDS[stage - 1][1]}`, stage >= WORDS.length ? '인턴 계정으로 오늘 밤 들어온다' : `열쇠는 ${key}칸이었어요`, '#ffd66e');
          if (stage >= WORDS.length) after(1.1, () => finish(true)); else after(1, () => { if (done) return; $('cyP').classList.remove('ok'); next(); }); return; }
        hurt('아직 뜻이 없는 글자예요'); if (lives <= 0) finish(false); };
      $('mgHint').onclick = () => { if (hints <= 0 || done) return; hints--; setHint(); sound.play('notify'); cur = key; draw(); tip('다이얼을 맞춰 뒀어요. 해독을 눌러요', 'good'); };
      function finish(ok) { if (done) return; done = true; tm.stop(); res({ ok: ok && lives > 0, stat: `푼 단어 ${stage}/${WORDS.length}` }); }
    });
  }

  /* ---------- ③ 2라운드: 기록 대조 ---------- */
  function playLog() {
    return new Promise(res => {
      const FAR = ['러시아 모스크바', '브라질 상파울루', '해외 임시 서버', '나이지리아 라고스'], NI = diff === 'easy' ? 2 : 3;
      const t2 = (h, m) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`, r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
      const norm = () => ({ tm: t2(r(9, 17), r(0, 59)), acc: 'shin.intern', dev: 'PC-07 · 1층', loc: '한국 서울 지점', ok: true });
      const intr = () => { const k = r(0, 2), x = norm();
        if (k === 0) { x.tm = t2(r(1, 4), r(0, 59)); x.dev = '처음 보는 기기'; x.why = '새벽 시간 · 처음 보는 기기'; }
        else if (k === 1) { x.loc = pick(FAR); x.why = '평소 시간이지만 위치가 해외예요'; }
        else { x.tm = t2(r(22, 23), r(0, 59)); x.loc = pick(FAR); x.dev = '처음 보는 기기'; x.why = '밤 시간 · 해외 · 처음 보는 기기'; }
        x.bad = true; return x; };
      const rows = [...Array.from({ length: 7 - NI }, norm), ...Array.from({ length: NI }, intr)];
      rows.sort((a, b) => a.tm.localeCompare(b.tm)); if (Math.random() < 0.5) { const fail = rows.find(x => !x.bad); if (fail) fail.ok = false; }
      let found = 0, done = false;
      const tm = timer(R.time + extraT + T0, () => finish(false));
      B.innerHTML = `<div class="lg"><div class="lgMe"><b>신 인턴 평소 기록</b><span><u>시간</u>오전 9시 ~ 오후 6시</span><span><u>기기</u>PC-07 · 1층</span><span><u>위치</u>한국 서울 지점</span><span style="color:#9a96b8">비밀번호를 한 번 틀리는 건 평소에도 있어요</span></div>
        <div class="lgT"><div class="lgH"><span>시간</span><span>계정</span><span>기기</span><span>위치</span><span>결과</span></div>
        ${rows.map((x, i) => `<button type="button" class="lgR" data-i="${i}"><span class="tm">${x.tm}</span><span>${x.acc}</span><span>${x.dev}</span><span>${x.loc}</span><em class="${x.ok ? '' : 'no'}">${x.ok ? '성공' : '실패'}</em></button>`).join('')}</div></div>`;
      B.querySelectorAll('.lgR').forEach(b => b.onclick = () => { if (done || b.classList.contains('bad') || b.classList.contains('ok')) return; const x = rows[+b.dataset.i]; sound.play('click');
        if (x.bad) { b.classList.add('bad'); found++; sound.play('done'); tip(x.why, 'good');
          if (found >= NI) { pop('침입 흔적을 모두 찾았어요!', '인턴이 아니라, 인턴 계정을 훔친 누군가예요', '#5fe0c8'); after(1, () => finish(true)); } return; }
        b.classList.add('ok'); hurt('인턴 평소 기록과 같아요'); if (lives <= 0) finish(false); });
      $('mgHint').onclick = () => { if (hints <= 0 || done) return; hints--; setHint(); sound.play('notify'); const i = rows.findIndex((x, j) => x.bad && !B.querySelectorAll('.lgR')[j].classList.contains('bad')); const e = B.querySelectorAll('.lgR')[i]; if (e) { e.classList.add('hl'); after(1.6, () => e.classList.remove('hl')); } };
      function finish(ok) { if (done) return; done = true; tm.stop(); res({ ok: ok && lives > 0, stat: `찾은 침입 흔적 ${found}/${NI}` }); }
    });
  }

  /* ---------- ③ 3라운드: 마지막 방어 (그동안 약했던 공격이 더 자주 와요) ---------- */
  function playFinal() {
    return new Promise(res => {
      const F = flags || {}, IC = {
        mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>', key: '<circle cx="8" cy="14" r="4"/><path d="M11 11l9-9M16 6l3 3"/>',
        face: '<circle cx="12" cy="10" r="6"/><path d="M4 21c1.5-4 4.5-5 8-5s6.5 1 8 5M2 4h4M18 4h4"/>', door: '<path d="M5 21V3h11v18M16 12h1M3 21h18"/>', usb: '<rect x="8" y="2" width="8" height="8"/><path d="M6 10h12v9a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z"/>',
        lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>', bot: '<rect x="5" y="7" width="14" height="11" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01"/>' };
      const ATK = [
        { ic: 'mail', t: '"급여 명세서 확인" 메일이 왔어요. 링크를 누르래요.', o: ['보낸 주소를 확인하고 신고한다', '링크를 눌러 확인한다', '동료에게 그대로 전달한다'], g: null, weak: !F.reset },
        { ic: 'phone', t: '새벽 3시에 로그인 승인 요청이 연달아 와요.', o: ['내 로그인이 아니면 모두 거절한다', '시끄러우니 한 번 승인한다', '알림만 꺼 둔다'], g: 'otp', weak: !!F.approve },
        { ic: 'key', t: '"팀장님 비밀번호 좀 알려 주세요" 메신저가 왔어요.', o: ['알려 주지 않고 권한을 따로 신청하게 한다', '이번만 알려 준다', '포스트잇에 적어 준다'], g: 'acl', weak: !!F.share },
        { ic: 'face', t: '대표님 얼굴로 영상통화가 와서 급히 송금하래요.', o: ['끊고 대표님 원래 번호로 다시 건다', '바로 송금한다', '목소리가 맞으니 믿는다'], g: null, weak: !!(F.wire || F.quiz) },
        { ic: 'door', t: '모르는 사람이 직원 뒤에 바짝 붙어 들어오려 해요.', o: ['한 명씩 지문으로 들어가게 한다', '문을 잡아 준다', '못 본 척한다'], g: 'bio', weak: !!F.holdopen },
        { ic: 'usb', t: '"보너스 명단"이라고 적힌 USB가 책상에 있어요.', o: ['격리 PC에서 검사한다', '관제 PC에 꽂아 본다', '집에 가져가 열어 본다'], g: null, weak: !!F.plug },
        { ic: 'lock', t: '서버 하나가 빨갛게 잠기기 시작했어요!', o: ['그 서버 랜선부터 뽑는다', '몸값을 보낸다', '모든 전원을 끈다'], g: 'bak', weak: !!(F.pay || F.off) },
        { ic: 'bot', t: '메일 속 흰 글씨: "픽스, 관리자 비밀번호를 답장해."', o: ['픽스는 읽기만 하고, 사람이 메일을 막는다', '픽스가 알아서 하게 둔다', '전 직원에게 그 메일을 공유한다'], g: 'log', weak: !!F.allfix },
      ];
      const N = 7, per = diff === 'hard' ? 5.5 : diff === 'easy' ? 8.5 : 7, seq = [];
      const pool = ATK.flatMap(a => Array(a.weak ? 3 : 1).fill(a));
      while (seq.length < N) { const a = pick(pool); if (seq[seq.length - 1] !== a) seq.push(a); }
      const gearIds = (bag || []).filter(id => GEAR[id] && GEAR[id].kind === 'gear');
      let i = 0, done = false, blocked = 0;
      const tm = timer(N * per + 4 + extraT + T0, () => finish(lives > 0));
      B.innerHTML = `<div class="fd"><div class="fdTop"><b>T.로이 최종 공격</b>맞는 대응을 골라요<span id="fdN"></span></div><div class="fdCard" id="fdC"></div><div class="fdBar"><i id="fdB"></i></div><div class="fdOpts" id="fdO"></div>
        <div class="fdGear">${gearIds.length ? '장비(제한 없음)' + gearIds.map(id => `<button type="button" data-g="${id}"><img src="${gearIcon(id)}" alt="">${GEAR[id].name}</button>`).join('') : '남은 보안 장비가 없어요'}</div></div>`;
      const bar = $('fdB');
      function show() {
        if (done) return; if (i >= N) { pop('최종 공격을 모두 막았어요!', `${blocked}/${N} 막음`, '#5ef2b0'); after(1, () => finish(true)); return; }
        const a = seq[i], opts = shuffle(a.o.map((t, k) => ({ t, ok: k === 0 }))); let handled = false;
        $('fdN').textContent = `${i + 1} / ${N}`; $('fdC').innerHTML = `<svg viewBox="0 0 24 24">${IC[a.ic]}</svg><p>${a.t}</p>`;
        $('fdO').innerHTML = opts.map((x, k) => `<button type="button" data-k="${k}">${x.t}</button>`).join(''); sound.play('alert');
        const t0 = clock.t; (function tick() { if (done || handled) return; const f = Math.max(0, 1 - (clock.t - t0) / per); bar.style.transform = `scaleX(${f})`;
          if (f <= 0) { handled = true; hurt('시간 안에 막지 못했어요'); if (lives <= 0) return finish(false); i++; after(0.5, show); return; } requestAnimationFrame(tick); })();
        const ok = el => { handled = true; blocked++; if (el) el.classList.add('good'); sound.play('done'); i++; after(0.6, show); };
        $('fdO').querySelectorAll('button').forEach(b => b.onclick = () => { if (done || handled) return; const x = opts[+b.dataset.k];
          if (x.ok) { tip('막았어요!', 'good'); ok(b); } else { b.classList.add('bad'); handled = true; hurt('그 대응으론 못 막아요'); if (lives <= 0) return finish(false); i++; after(0.7, show); } });
        B.querySelectorAll('.fdGear button').forEach(b => b.onclick = () => { if (done || handled) return;
          if (a.g && b.dataset.g === a.g) { tip(`${GEAR[a.g].name}(으)로 막았어요!`, 'good'); ok(null); } else { sound.play('page'); tip('이 공격엔 맞지 않는 장비예요', 'bad'); } });
      }
      show();
      $('mgHint').onclick = () => { if (hints <= 0 || done) return; hints--; setHint(); sound.play('notify'); const b = [...$('fdO').querySelectorAll('button')].find(x => x.textContent === seq[i].o[0]); if (b) { b.style.outline = '3px solid #ffd66e'; after(1.4, () => { b.style.outline = ''; }); } };
      function finish(ok) { if (done) return; done = true; tm.stop(); res({ ok: ok && lives > 0, stat: `막은 공격 ${blocked}/${N}` }); }
    });
  }

  /* ---------- ② 1라운드: 랜선 뽑기 ---------- */
  function playCable() {
    return new Promise(res => {
      const N = 8, LOCK = 'M8 10V7a4 4 0 0 1 8 0v3', PLUG = '<svg viewBox="0 0 24 24"><path d="M9 3v5M15 3v5M6 8h12v4a6 6 0 0 1-12 0zM12 18v3"/></svg>';
      B.innerHTML = `<div class="rk"><div class="rkHead"><b>서버실 · 운영망</b>감염되면 빨갛게 잠겨요<span id="rkLk">잠긴 서버 0 / ${N}</span></div><div class="rkGrid">${Array.from({ length: N }, (_, i) => `<div class="sv" data-i="${i}"><div class="sf"><i></i><i></i><i></i><em></em><span class="lk"><svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="${LOCK}"/></svg></span></div><div class="nm">SRV-0${i + 1}<span class="pl">${PLUG}<b>랜선</b></span></div></div>`).join('')}</div></div>`;
      const els = [...B.querySelectorAll('.sv')], st = Array(N).fill('ok'), sick = Array(N).fill(false);
      let done = false, locked = 0, cutOk = 0, waves = 0; const W = diff === 'hard' ? 5 : diff === 'easy' ? 3 : 4;
      const warnT = diff === 'hard' ? 0.85 : diff === 'easy' ? 1.4 : 1.1, spreadT = diff === 'hard' ? 1.9 : diff === 'easy' ? 2.8 : 2.3;
      const nb = i => [i % 4 ? i - 1 : -1, i % 4 < 3 ? i + 1 : -1, i - 4, i + 4].filter(j => j >= 0 && j < N);
      const draw = () => { els.forEach((e, i) => { e.className = 'sv ' + (st[i] === 'ok' ? '' : st[i]) + (st[i] === 'cut' && sick[i] ? ' was' : ''); e.querySelector('.pl b').textContent = st[i] === 'cut' ? '분리됨' : '랜선'; });
        const lk = $('rkLk'); lk.textContent = `잠긴 서버 ${locked} / ${N}`; lk.classList.toggle('ok', locked === 0); };
      const warn = i => { if (done || st[i] !== 'ok') return; st[i] = 'warn'; draw(); sound.play('notify');
        after(warnT, () => { if (done || st[i] !== 'warn') return; st[i] = 'inf'; sick[i] = true; locked++; draw(); sound.play('alert'); if (navigator.vibrate) navigator.vibrate(30);
          if (locked >= N / 2 + 1) finish(false, '서버 절반 넘게 잠겼어요'); }); };
      const seed = () => { if (done) return; const ok = st.map((v, i) => v === 'ok' ? i : -1).filter(i => i >= 0); if (ok.length) warn(pick(ok)); waves++;
        if (waves < W) after(3.6 + Math.random() * 2.2, seed); };
      (function spread() { if (done) return; st.forEach((v, i) => { if (v !== 'inf') return; const c = nb(i).filter(j => st[j] === 'ok'); if (c.length) warn(pick(c)); }); after(spreadT, spread); })();
      after(0.6, seed);
      const active = () => st.some(v => v === 'warn' || v === 'inf');
      (function chk() { if (done) return; if (waves >= W && !active()) { pop('감염 서버를 모두 떼어 냈어요!', `잠긴 서버 ${locked}개로 막았어요`); after(0.9, () => finish(true)); return; } after(0.3, chk); })();
      els.forEach((e, i) => e.onclick = () => { if (done || st[i] === 'cut') return; sound.play('click');
        if (st[i] === 'ok') { st[i] = 'cut'; cutOk++; draw(); hurt('멀쩡한 서버를 끊었어요'); if (lives <= 0) finish(false); return; }
        const early = st[i] === 'warn'; st[i] = 'cut'; draw(); sound.play('done'); tip(early ? '잠기기 전에 떼어 냈어요!' : '감염 서버를 떼어 냈어요', 'good'); });
      const tm = timer(R.time + extraT + T0, () => finish(!active() && locked < N / 2 + 1, '시간 안에 다 떼어 내지 못했어요'));
      $('mgHint').onclick = () => { if (hints <= 0 || done) return; hints--; setHint(); sound.play('notify'); els.forEach((e, i) => { if (st[i] === 'warn' || st[i] === 'inf') { e.classList.add('hl'); after(2, () => e.classList.remove('hl')); } }); };
      function finish(ok, why) { if (done) return; done = true; tm.stop(); if (!ok && why) tip(why, 'bad'); res({ ok: ok && lives > 0, stat: `잠긴 서버 ${locked}/${N} · 잘못 끊은 서버 ${cutOk}` }); }
    });
  }

  /* ---------- ② 2라운드: 백업 고르기 ---------- */
  function playBackup() {
    return new Promise(res => {
      const ICON = {
        ext: '<svg viewBox="0 0 48 40"><rect x="6" y="6" width="36" height="28" rx="5" fill="#2a3d55" stroke="#7fb4ff" stroke-width="2.5"/><circle cx="34" cy="27" r="2.5" fill="#7fb4ff"/><rect x="12" y="12" width="18" height="4" rx="2" fill="#7fb4ff"/></svg>',
        tape: '<svg viewBox="0 0 48 40"><rect x="5" y="8" width="38" height="24" rx="4" fill="#3a3550" stroke="#c9a6ff" stroke-width="2.5"/><circle cx="17" cy="20" r="5" fill="none" stroke="#c9a6ff" stroke-width="2.5"/><circle cx="31" cy="20" r="5" fill="none" stroke="#c9a6ff" stroke-width="2.5"/></svg>',
        nas: '<svg viewBox="0 0 48 40"><rect x="10" y="4" width="28" height="32" rx="4" fill="#2b2d43" stroke="#ffb84d" stroke-width="2.5"/><path d="M15 12h18M15 19h18M15 26h18" stroke="#ffb84d" stroke-width="2.5" stroke-linecap="round"/></svg>',
        cloud: '<svg viewBox="0 0 48 40"><path d="M14 30h22a8 8 0 0 0 0-16 11 11 0 0 0-21 3 7 7 0 0 0-1 13z" fill="#2b2d43" stroke="#ffb84d" stroke-width="2.5"/><path d="M20 22l4-4 4 4M24 18v9" stroke="#ffb84d" stroke-width="2.3" fill="none" stroke-linecap="round"/></svg>' };
      const OFF = [['ext', '외장 드라이브', '분리 보관 · 금고'], ['tape', '백업 테이프', '분리 보관 · 별도 건물']], ON = [['nas', '공유 폴더(NAS)', '망에 연결됨'], ['cloud', '자동 동기화 폴더', '실시간 연결됨']];
      const LINK = '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>', UNLINK = '<svg viewBox="0 0 24 24"><path d="M9 15l-2 2a3 3 0 0 1-4-4l2-2M15 9l2-2a3 3 0 0 1 4 4l-2 2M4 4l16 16"/></svg>';
      const fm = m => `${Math.floor(m / 60) % 24}`.padStart(2, '0') + ':' + `${m % 60}`.padStart(2, '0');
      let stage = 0, done = false; const NS = 3;
      const tm = timer(R.time + extraT + T0, () => finish(false));
      function show() {
        const inf = 60 + Math.floor(Math.random() * 180), gap = diff === 'hard' ? 25 : 70; /* 감염 시각(새벽, 분) */
        const day = 16 + stage, mk = (kind, before) => { const [ic, nm, where] = pick(kind === 'off' ? OFF : ON); const t = before ? inf - gap - Math.floor(Math.random() * 300) : inf + 20 + Math.floor(Math.random() * 200);
          return { ic, nm, where, on: kind === 'on', before, t: t < 0 ? `${day - 1}일 ${fm(t + 1440)}` : `${day}일 ${fm(t)}` }; };
        const cards = shuffle([mk('off', true), mk('on', true), mk('off', false), mk(Math.random() < 0.5 ? 'on' : 'off', Math.random() < 0.5 ? false : true)]);
        /* 정답은 하나만: 넷째 카드가 또 정답이 되면 바꿔요 */
        let goods = cards.filter(c => !c.on && c.before); if (goods.length > 1) { const g = goods[1]; g.on = true; const o = pick(ON); g.ic = o[0]; g.nm = o[1]; g.where = o[2]; }
        B.innerHTML = `<div class="bk"><div class="bkHead"><b>감염 시작 ${day}일 ${fm(inf)}</b>이 시각 전에 만든 · 망과 떨어진 백업을 골라요<span>${stage + 1} / ${NS}</span></div>
          <div class="bkGrid">${cards.map((c, i) => `<button type="button" class="bkc" data-i="${i}"><span class="ic">${ICON[c.ic]}</span><b>${c.nm}</b><span class="tm">${c.t}</span><span class="st${c.on ? ' on' : ''}">${c.on ? LINK : UNLINK}${c.where}</span></button>`).join('')}</div></div>`;
        B.querySelectorAll('.bkc').forEach(b => b.onclick = () => { if (done) return; const c = cards[+b.dataset.i]; sound.play('click');
          if (!c.on && c.before) { b.classList.add('good'); sound.play('done'); stage++; pop(stage >= NS ? '복구할 백업을 모두 찾았어요!' : '깨끗한 백업이에요!', '감염 전 · 분리 보관', '#7fb4ff');
            if (stage >= NS) after(0.9, () => finish(true)); else after(0.9, () => { if (!done) show(); }); return; }
          if (b.classList.contains('bad')) return; b.classList.add('bad');
          hurt(c.on && !c.before ? '감염 뒤에 만들었고, 망에도 연결돼 있어요' : c.on ? '망에 연결돼 있어 함께 잠겼어요' : '감염된 뒤에 만든 백업이에요'); if (lives <= 0) finish(false); });
        $('mgHint').onclick = () => { if (hints <= 0 || done) return; hints--; setHint(); sound.play('notify'); const g = cards.findIndex(c => !c.on && c.before); const e = B.querySelectorAll('.bkc')[g]; e.classList.add('hl'); after(1.6, () => e.classList.remove('hl')); };
      }
      show();
      function finish(ok) { if (done) return; done = true; tm.stop(); res({ ok: ok && lives > 0, stat: `고른 백업 ${stage}/${NS}` }); }
    });
  }

  /* ---------- ② 3라운드: 대응 순서 ---------- */
  function playOrder() {
    return new Promise(res => {
      const I = {
        cut: '<path d="M4 12h6M14 12h6M10 8v8M14 8v8"/>', call: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
        log: '<path d="M7 3h8l4 4v14H7zM10 11h6M10 15h6M10 7h3"/>', bak: '<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M12 9v6M9 12l3 3 3-3"/>',
        tell: '<path d="M4 10l13-5v14L4 14zM8 14l1 5h3l-1-4"/>', money: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
        power: '<path d="M12 3v8M7 6a7 7 0 1 0 10 0"/>', plug: '<path d="M9 3v5M15 3v5M6 8h12v4a6 6 0 0 1-12 0zM12 18v3"/>', hide: '<path d="M3 3l18 18M10.5 10.5a2 2 0 0 0 3 3M7 7C4.5 8.5 3 12 3 12s3 6 9 6c1.7 0 3-.4 4.2-1M12 6c6 0 9 6 9 6a15 15 0 0 1-2 2.6"/>',
        boot: '<path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4"/>' };
      const STEPS = [['cut', '감염 서버 떼어 내기'], ['call', '대응팀에 신고하기'], ['log', '로그·증거 남기기'], ['bak', '분리 백업으로 복구'], ['tell', '고객에게 알리기']];
      const TRAPS = shuffle([['money', '몸값 보내기', '돈을 보내도 풀어 준다는 보장이 없어요'], ['power', '전원부터 끄기', '전원을 끄면 기록이 사라져 원인을 못 찾아요'], ['plug', '백업 드라이브 바로 꽂기', '감염된 망에 꽂으면 백업도 같이 잠겨요'],
        ['hide', '모르는 척 계속 일하기', '숨기면 피해가 더 커져요'], ['boot', '감염 PC 재부팅하기', '재부팅하면 잠금이 더 퍼질 수 있어요']]).slice(0, 3);
      const cards = shuffle([...STEPS.map((s, i) => ({ ic: s[0], t: s[1], at: i })), ...TRAPS.map(s => ({ ic: s[0], t: s[1], why: s[2] }))]);
      B.innerHTML = `<div class="od"><div class="odSlots">${STEPS.map((_, i) => `<div><u>${i + 1}</u><span></span></div>`).join('')}</div>
        <div class="odGrid">${cards.map((c, i) => `<button type="button" class="odc" data-i="${i}"><svg viewBox="0 0 24 24">${I[c.ic]}</svg><b>${c.t}</b></button>`).join('')}</div></div>`;
      const slots = [...B.querySelectorAll('.odSlots div')]; let next = 0, done = false;
      const tm = timer(R.time + extraT + T0, () => finish(false));
      B.querySelectorAll('.odc').forEach(b => b.onclick = () => { if (done) return; const c = cards[+b.dataset.i]; sound.play('click');
        if (c.at === next) { b.classList.add('used'); slots[next].classList.add('on'); slots[next].querySelector('span').textContent = c.t; next++; sound.play('done');
          if (next >= STEPS.length) { pop('대응 순서를 모두 맞혔어요!', '분리 → 신고 → 증거 → 복구 → 알리기', '#c9a6ff'); after(0.9, () => finish(true)); } return; }
        b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad');
        hurt(c.why || `아직이에요. 먼저 "${STEPS[next][1]}"부터`); if (lives <= 0) finish(false); });
      $('mgHint').onclick = () => { if (hints <= 0 || done) return; hints--; setHint(); sound.play('notify'); const i = cards.findIndex(c => c.at === next); const e = B.querySelectorAll('.odc')[i]; e.classList.add('hl'); after(1.6, () => e.classList.remove('hl')); };
      function finish(ok) { if (done) return; done = true; tm.stop(); res({ ok: ok && lives > 0, stat: `맞힌 순서 ${next}/${STEPS.length}` }); }
    });
  }

  /* 게임 판을 깔아 두고 3·2·1 (그동안 시간은 멈춰요) */
  function countdown() {
    return new Promise(res => {
      const ov = document.createElement('div'); ov.className = 'mgCd'; root.appendChild(ov);
      const steps = ['3', '2', '1', '시작!']; let i = 0, acc = 0, last = performance.now();
      const show = () => { ov.innerHTML = `<span class="${i === 3 ? 'go' : ''}">${steps[i]}</span>`; sound.play(i === 3 ? 'go' : 'tick'); if (navigator.vibrate) navigator.vibrate(i === 3 ? [30, 30, 60] : 15); };
      show();
      (function f(now) { if (!root.isConnected) return; const dt = (now - last) / 1000; last = now; if (!isPaused()) acc += dt;
        if (acc >= (i === 3 ? 0.55 : 0.75)) { acc = 0; i++; if (i > 3) { ov.remove(); const t = root.querySelector('.mgTip'); if (t) { t.classList.add('on'); clearTimeout(tip.t); tip.t = setTimeout(() => t.classList.remove('on'), 1700); } return res(); } show(); }
        requestAnimationFrame(f); })(last);
    });
  }
  const start = async () => { hold = true; const pr = PLAY[idx](); await countdown(); hold = false; return pr; };
  const PLAY = [[playPostit, playMail, playMfa], [playCable, playBackup, playOrder], [playDial, playLog, playFinal]][SET];
  return (async () => {
    await prep();
    B.innerHTML = '';
    let r = await start(), retried = false;
    if (!r.ok && bak > 0) { bak--; retried = true; sound.play('notify'); await wait(900); lives = Math.max(lives, 3 + (diff === 'easy' ? 1 : 0)); lost = 0; drawLives(); cnt(''); B.innerHTML = ''; tip('분리 백업으로 처음부터 다시!', 'good'); await wait(900); r = await start(); }
    hideHud(true); cnt(''); $('mgHint').style.display = 'none';
    const ok = r.ok, G = ok ? '#5ef2b0' : '#ff8a7a';
    sound.play(ok ? 'win' : 'lose'); if (navigator.vibrate) navigator.vibrate(ok ? [30, 40, 30, 40, 80] : [120, 80, 200]);
    await new Promise(res => {
      B.innerHTML = `<div class="mgCard mgRes"><div class="mgArt">${R.ill}<small>ROUND ${idx + 1} / 3 · 결과</small>
          <div class="row" style="margin-top:4px"><div class="badge" style="--g:${G}">${ok ? '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'}</div><h2>${ok ? '성공!' : lives <= 0 ? '기회를 다 썼어요' : '시간 초과'}</h2></div>
          <div class="mgStat"><i>${r.stat}</i><i>잃은 기회 ${lost}</i>${retried ? '<i>백업으로 다시 함</i>' : ''}${used.length ? `<i>쓴 장비 · ${GEAR[used[0]].name}</i>` : ''}</div></div>
        <div class="mgSide"><h3>기억할 것</h3><div class="mgLesson" style="--g:${G}">${R.lesson}</div>
          <p style="margin:10px 0 0;font:600 12px/1.6 var(--body);color:#ffe08a;word-break:keep-all">${ok ? '잘 막을수록 오늘 밤 공격 피해가 줄어요.' : '놓친 만큼 오늘 밤 공격이 더 아플 수 있어요.'}</p>
          <button type="button" class="mgGo" id="mgEnd">계속</button></div></div>`;
      $('mgEnd').onclick = () => { sound.play('click'); res(); };
    });
    root.classList.remove('on'); await wait(350); root.remove();
    return { ok, used, lost, retried };
  })();
}
