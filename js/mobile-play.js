/* 루프랩 보안팀 · 모바일판 플레이 화면
   PC판(game.html)과 같은 가구·조명·재질·캐릭터를 쓰고, 맵만 방 단위로 나눴어요.
   방마다 THREE.Group 하나 + 충돌 상자 목록. 한 번에 한 방만 보여요. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CAST, GEAR, CONCEPT, glyph, iconCanvas, rr, fetchGLB, sound, bgm, store } from './common.js';
import { DAY1, VERDICT, STAT_NAME, START, USE, pick, shuffle } from './day1.js';
import { DAY2 } from './day2.js';
import { DAY3 } from './day3.js';
import { DAY4 } from './day4.js';
import { DAY5 } from './day5.js';
import { DAY6 } from './day6.js';
import { DAY7 } from './day7.js';
import { ENDINGS } from './endings.js';
import { runRound } from './mg-account.js';
/* 처음 화면으로: 첫 화면 안(iframe)에서 열렸으면 첫 화면에 닫아 달라고 하고, 아니면 페이지를 옮겨요 */
const SHELL=new URLSearchParams(location.search).has('shell')&&window.parent!==window;
function goHome(q){if(SHELL){try{window.parent.postMessage({ll:'home',q:q||''},location.origin);return;}catch(_){}}location.href='index.html'+(q?'?'+q:'');}

(function(){const m=/[?&]sa=([\d,]+)/.exec(location.search);if(!m)return;const v=m[1].split(',').map(n=>n+'px'),r=document.documentElement.style;
  r.setProperty('--sat',v[0]||'0px');r.setProperty('--sar',v[1]||'0px');r.setProperty('--sab',v[2]||'0px');r.setProperty('--sal',v[3]||'0px');})();
const $=id=>document.getElementById(id);
const toast=t=>{const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2000);};
try{await Promise.race([Promise.all([document.fonts.load('54px Jua'),document.fonts.load('bold 30px "Noto Sans KR"')]),new Promise(r=>setTimeout(r,1500))]);}catch(e){}

/* ================= renderer / scene (PC판과 같은 설정) ================= */
const canvas=$('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
const DPR=Math.min(devicePixelRatio,1.75);renderer.setPixelRatio(DPR);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x1c1a2b);scene.fog=new THREE.Fog(0x1c1a2b,30,62);
const ENV=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),0.04).texture;
const camera=new THREE.PerspectiveCamera(34,1,0.1,200);
const composer=new EffectComposer(renderer);composer.setPixelRatio(DPR);
composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),0.8,0.5,0.86);composer.addPass(bloom);
composer.addPass(new OutputPass());
function resize(){renderer.setSize(innerWidth,innerHeight,false);composer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
addEventListener('resize',resize);resize();
scene.add(new THREE.HemisphereLight(0xffe6c8,0x2a2342,0.42));
const sun=new THREE.DirectionalLight(0xffd6a6,0.72);sun.position.set(-7,16,9);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-10,right:10,top:8,bottom:-8,near:2,far:40});sun.shadow.bias=-0.0006;sun.shadow.normalBias=0.03;scene.add(sun);

/* ================= helpers (PC판 그대로) ================= */
const C={wall:0xefe9df,wallSide:0xe2dbd0,cap:0x50566a,floor:0xe3d9cb,wood:0xd4b089,woodDark:0x9c7350,desk:0xe6cfa3,metal:0x8f97a5,dark:0x2f3442,darker:0x232733,
  auth:0x3d7fe0,crypto:0x1fc0ad,access:0xf0a23a,amberLight:0xffbf5a,plant:0x5d9e3f,plantDark:0x3f7a2f,pot:0xe8e3da,leather:0xa8643a,rug:0x3c4a74,paper:0xf7f5f0};
const mcache={};
function mat(color,o={}){const k=color+JSON.stringify(o);if(mcache[k])return mcache[k];
  return mcache[k]=new THREE.MeshStandardMaterial({color,roughness:o.r??0.82,metalness:o.m??0,emissive:o.e??0x000000,emissiveIntensity:o.ei??1,transparent:!!o.t,opacity:o.t??1});}
const glow=(c,k=3.2)=>mcache['g'+c+k]||(mcache['g'+c+k]=new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k)}));
let world=null,colliders=null;
function solid(x0,x1,z0,z1){colliders.push({x0:Math.min(x0,x1),x1:Math.max(x0,x1),z0:Math.min(z0,z1),z1:Math.max(z0,z1)});}
function box(w,h,d,color,x,y,z,o={}){
  const g=o.round?new RoundedBoxGeometry(w,h,d,2,Math.min(o.round,w/2,h/2,d/2)):new THREE.BoxGeometry(w,h,d);
  const m=new THREE.Mesh(g,typeof color==='object'?color:mat(color,o));
  m.position.set(x,y+h/2,z);m.castShadow=o.cast!==false;m.receiveShadow=true;(o.parent||world).add(m);
  if(o.solid)solid(x-w/2-(o.pad||0),x+w/2+(o.pad||0),z-d/2-(o.pad||0),z+d/2+(o.pad||0));
  return m;}
function cyl(rt,rb,h,color,x,y,z,o={}){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,o.seg||20),typeof color==='object'?color:mat(color,o));
  m.position.set(x,y+h/2,z);m.castShadow=o.cast!==false;m.receiveShadow=true;(o.parent||world).add(m);
  if(o.solid)solid(x-rb,x+rb,z-rb,z+rb);return m;}
let stairBar=null,stairHolo=null;
function openStairs(){if(stairBar){stairBar.x0=stairBar.x1=9999;}if(stairHolo)stairHolo.g.visible=false;}
function canvasTex(w,h,draw){const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
function plane(w,h,tex,x,y,z,ry=0,o={}){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),o.lit?new THREE.MeshStandardMaterial({map:tex,roughness:0.9}):new THREE.MeshBasicMaterial({map:tex,transparent:!!o.t,toneMapped:false,depthWrite:!o.t}));
  m.position.set(x,y,z);m.rotation.y=ry;(o.parent||world).add(m);return m;}

/* floor & shell */
const floorTex=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#a99a88';g.fillRect(0,0,w,h);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.fillStyle=(i+j)%2?'#b0a18f':'#b8aa98';g.fillRect(i*128+2,j*128+2,124,124);}
  g.strokeStyle='rgba(60,45,30,0.25)';g.lineWidth=2;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*128,0);g.lineTo(i*128,h);g.stroke();g.beginPath();g.moveTo(0,i*128);g.lineTo(w,i*128);g.stroke();}});
floorTex.wrapS=floorTex.wrapT=THREE.RepeatWrapping;
const floorMat=new THREE.MeshStandardMaterial({map:floorTex,roughness:0.5,metalness:0.05});
function floorRect(x0,x1,z0,z1,m=floorMat,y=0){
  const w=x1-x0,d=z1-z0;const geo=new THREE.BoxGeometry(w,0.5,d);
  const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/4,uv.getY(i)*d/4);
  const mm=[mat(0x585d6c),mat(0x585d6c),m,mat(0x585d6c),mat(0x4f5463),mat(0x4f5463)];
  const f=new THREE.Mesh(geo,mm);f.position.set((x0+x1)/2,y-0.25,(z0+z1)/2);f.receiveShadow=true;world.add(f);return f;}
const inlayMats={};function inlay(x0,x1,z0,z1,color){const mm=inlayMats[color]||(inlayMats[color]=new THREE.MeshStandardMaterial({color,roughness:0.35,metalness:0.1,envMap:ENV,envMapIntensity:0.35}));const m=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0),mm);m.rotation.x=-Math.PI/2;m.position.set((x0+x1)/2,0.006,(z0+z1)/2);m.receiveShadow=true;world.add(m);return m;}
function circuitTex(col,seed){return canvasTex(512,512,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle=col;g.fillStyle=col;g.lineCap='round';
  let r=seed*9301+49297;const rnd=()=>(r=(r*9301+49297)%233280)/233280;
  for(let i=0;i<26;i++){let x=Math.round(rnd()*16)*32,y=Math.round(rnd()*16)*32;g.lineWidth=rnd()<0.3?3:1.6;g.globalAlpha=0.35+rnd()*0.5;g.beginPath();g.moveTo(x,y);
    for(let k=0;k<4;k++){if(rnd()<0.5)x+=(rnd()<0.5?-1:1)*32*(1+Math.floor(rnd()*4));else y+=(rnd()<0.5?-1:1)*32*(1+Math.floor(rnd()*4));
      if(rnd()<0.35){const d=16;x+=d*(rnd()<0.5?-1:1);y+=d;}g.lineTo(x,y);}g.stroke();g.globalAlpha=0.9;g.beginPath();g.arc(x,y,4.5,0,7);g.fill();}
  g.globalAlpha=1;});}
function circuit(x0,x1,z0,z1,col,seed,op=0.55){const t=circuitTex(col,seed);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set((x1-x0)/4,(z1-z0)/4);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0),new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(1.4,1.4,1.4),transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false}));
  m.rotation.x=-Math.PI/2;m.position.set((x0+x1)/2,0.012,(z0+z1)/2);world.add(m);
  const c=new THREE.Color(col);[[x0,x1,z0,z0],[x0,x1,z1,z1],[x0,x0,z0,z1],[x1,x1,z0,z1]].forEach(([a,b,cc,d])=>{
    const len=Math.max(b-a,d-cc);const e=new THREE.Mesh(new THREE.BoxGeometry(a===b?0.04:len,0.015,a===b?len:0.04),glow(c.getHex(),2.6));e.position.set((a+b)/2,0.014,(cc+d)/2);world.add(e);});}
const poolTex=canvasTex(256,256,(g,w,h)=>{const gr=g.createRadialGradient(128,128,0,128,128,128);gr.addColorStop(0,'rgba(255,255,255,0.9)');gr.addColorStop(0.45,'rgba(255,255,255,0.32)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);});
function pool(x,z,r,col,op=0.5,y=0.02){const m=new THREE.Mesh(new THREE.PlaneGeometry(r*2,r*2),new THREE.MeshBasicMaterial({map:poolTex,color:col,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false}));
  m.rotation.x=-Math.PI/2;m.position.set(x,y,z);world.add(m);return m;}
const woodTex=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#cfa679';g.fillRect(0,0,w,h);for(let i=0;i<16;i++){g.fillStyle=i%2?'#c99f72':'#d3ab80';g.fillRect(0,i*32,w,31);
  g.fillStyle='rgba(90,55,25,0.18)';g.fillRect((i*97)%w,i*32,2,32);}});
woodTex.wrapS=woodTex.wrapT=THREE.RepeatWrapping;
function wall(x0,z0,x1,z1,h,o={}){
  const t=o.t||0.3,len=Math.hypot(x1-x0,z1-z0),horiz=Math.abs(z1-z0)<1e-6;
  const w=horiz?len+t:t,d=horiz?t:len+t,x=(x0+x1)/2,z=(z0+z1)/2;
  box(w,h,d,o.color||C.wall,x,o.y||0,z,{solid:o.solid!==false});
  box(w+0.04,0.12,d+0.04,C.cap,x,(o.y||0)+h,z,{cast:false});
  if(o.strips)o.strips.forEach(p=>{const sx=horiz?p:x,sz=horiz?z:p;box(horiz?0.08:t+0.04,h*0.55,horiz?t+0.04:0.08,glow(o.stripColor||C.amberLight),sx,h*0.2,sz,{cast:false});});}
function plant(x,z,s=1,o={}){
  const g=new THREE.Group();g.position.set(x,o.y||0,z);world.add(g);
  if(o.pot!==false){cyl(0.22*s,0.17*s,0.42*s,o.potColor||C.pot,0,0,0,{parent:g});cyl(0.2*s,0.2*s,0.02,0x5b4636,0,0.41*s,0,{parent:g,cast:false});}
  const base=o.pot===false?0:0.42*s;const n=o.n||9;
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2+(i%2)*0.3,t=0.35+0.45*((i*7)%5)/4;
    const leaf=new THREE.Mesh(new THREE.SphereGeometry(0.12*s,10,6),mat(i%3?C.plant:C.plantDark,{r:0.7}));
    leaf.scale.set(0.55,2.1,0.28);leaf.position.set(Math.cos(a)*0.13*s,base+0.2*s+t*0.25*s,Math.sin(a)*0.13*s);
    leaf.rotation.set(Math.sin(a)*0.7,0,-Math.cos(a)*0.7);leaf.rotation.order='YXZ';leaf.rotation.y=-a;leaf.castShadow=true;g.add(leaf);}
  if(o.solid!==false)solid(x-0.25*s,x+0.25*s,z-0.25*s,z+0.25*s);
  return g;}
function planterBox(x,z,w,d,o={}){
  box(w,0.55,d,o.color||0xe9e4dc,x,0,z,{solid:true,round:0.04});
  box(w+0.04,0.06,d+0.04,0x6b707e,x,0.55,z,{cast:false});
  const n=Math.max(2,Math.round(Math.max(w,d)/0.45));
  for(let i=0;i<n;i++){const t=(i+0.5)/n-0.5;plant(x+(w>d?t*w:0),z+(w>d?0:t*d),o.s||0.9,{pot:false,y:0.55,solid:false,n:7});}}
const screenTex=[0,1,2,3].map(v=>canvasTex(256,160,(g,w,h)=>{g.fillStyle='#141a2e';g.fillRect(0,0,w,h);
  const cols=['#7cc4ff','#ffd166','#8ef0c3','#ff8fa3','#c4b5fd'];for(let i=0;i<12;i++){let x=10+((i*3+v)%4)*12;
  for(let k=0;k<3;k++){const ww=14+((i*31+k*17+v*7)%60);g.fillStyle=cols[(i+k+v)%5];g.globalAlpha=0.85;g.fillRect(x,10+i*12.2,ww,5);x+=ww+6;}}
  g.globalAlpha=1;g.fillStyle='#2a3352';g.fillRect(0,0,w,8);}));
function monitor(x,y,z,ry,v=0,w=0.62){
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;world.add(g);
  box(w,0.4,0.04,C.darker,0,0.14,0,{parent:g,round:0.015});
  const s=new THREE.Mesh(new THREE.PlaneGeometry(w-0.06,0.34),new THREE.MeshBasicMaterial({map:screenTex[v%4],color:new THREE.Color(1.6,1.6,1.7)}));s.position.set(0,0.34,0.022);g.add(s);
  box(0.05,0.14,0.05,C.dark,0,0,-0.02,{parent:g});box(0.22,0.02,0.16,C.dark,0,0,-0.02,{parent:g});
  return g;}
function keyboard(x,y,z,ry){const k=box(0.44,0.025,0.15,0x30343f,x,y,z,{round:0.01});k.rotation.y=ry;box(0.07,0.02,0.1,0x30343f,x+Math.cos(ry)*0.33,y,z-Math.sin(ry)*0.33,{round:0.01});}
function chair(x,z,ry,color=0x2d3a5a,noSolid){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;world.add(g);if(!noSolid)solid(x-0.2,x+0.2,z-0.2,z+0.2);
  cyl(0.26,0.26,0.03,0x2a2d36,0,0.03,0,{parent:g,seg:5});cyl(0.03,0.03,0.38,0x6c7280,0,0.03,0,{parent:g});
  box(0.46,0.09,0.44,color,0,0.42,0,{parent:g,round:0.04});box(0.44,0.5,0.08,color,0,0.52,-0.22,{parent:g,round:0.04});
  return g;}
function deskCluster(cx,cz,plantSide){
  box(3.0,0.06,1.7,C.desk,cx,0.72,cz,{solid:true,round:0.02});
  [-1.4,1.4].forEach(dx=>[-0.75,0.75].forEach(dz=>box(0.06,0.72,0.06,0xb7bcc6,cx+dx,0,cz+dz)));
  box(2.9,0.34,0.05,0xd9d4cc,cx,0.78,cz,{cast:false});
  [-0.7,0.7].forEach((dx,i)=>{monitor(cx+dx,0.78,cz+0.3,0,i,0.6);monitor(cx+dx,0.78,cz-0.3,Math.PI,i+2,0.6);
    keyboard(cx+dx,0.78,cz+0.62,0);keyboard(cx+dx,0.78,cz-0.62,Math.PI);
    chair(cx+dx,cz+1.15,Math.PI);chair(cx+dx,cz-1.15,0);
    box(0.4,0.6,0.5,0xe7e2da,cx+dx+(dx<0?-0.62:0.62),0,cz+0.5,{round:0.03});});
  solid(cx-1.6,cx+1.6,cz-1.45,cz+1.45);
  [[-0.95,0.08],[0.95,-0.12]].forEach(([dx,dz])=>{box(0.26,0.03,0.2,0x3a5a8c,cx+dx,0.78,cz+dz);});
  plant(cx-1.15,cz-0.05,0.55,{y:0.78,solid:false,n:7});
  if(plantSide)planterBox(cx+plantSide*1.85,cz,0.55,2.6,{s:1.05});}
function rack(x,z,ry=0,h=1.9){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;world.add(g);
  box(0.7,h,0.7,C.darker,0,0,0,{parent:g,round:0.03,r:0.5,m:0.2});
  const t=canvasTex(128,256,(c,w,hh)=>{c.fillStyle='#10131d';c.fillRect(0,0,w,hh);for(let i=0;i<12;i++){c.fillStyle='#262b3a';c.fillRect(8,10+i*20,w-16,15);
    for(let k=0;k<5;k++){c.fillStyle=(i*5+k)%7===0?'#ffb84d':((i+k)%3?'#4da3ff':'#5ef2b0');c.fillRect(70+k*9,15+i*20,4,4);}}});
  plane(0.6,h-0.12,t,0,h/2,0.356,0,{parent:g});
  solid(x-0.4,x+0.4,z-0.4,z+0.4);return g;}
function shelf(x,z,ry,w=1.4,h=1.8,boxes=true,color=0x8e7a66){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;world.add(g);
  [-w/2,w/2].forEach(dx=>box(0.05,h,0.42,color,dx,0,0,{parent:g}));
  const rows=4;for(let i=0;i<=rows;i++)box(w,0.04,0.42,color,0,i*h/rows*0.97,0,{parent:g});
  for(let i=0;i<rows;i++)for(let k=0;k<3;k++){const bx=-w/2+0.25+k*(w-0.5)/2;
    if(boxes)box(0.36,0.26,0.32,[0xd9d4cb,0xbfc8cf,0xc9d6d2][(i+k)%3],bx,i*h/rows*0.97+0.04,0,{parent:g,round:0.02});
    else for(let b=0;b<4;b++)box(0.07,0.3-((b*7+i)%3)*0.04,0.26,[0x5774a8,0xd2643f,0x5e8d5a,0xe0b04a][(b+k+i)%4],bx-0.12+b*0.08,i*h/rows*0.97+0.04,0,{parent:g});}
  const c=Math.cos(ry);const hw=c*c>0.5?w/2:0.22,hd=c*c>0.5?0.22:w/2;solid(x-hw,x+hw,z-hd,z+hd);return g;}
function board(x,y,z,ry,w,h,draw){
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;world.add(g);
  box(w+0.12,h+0.12,0.05,0x5a6070,0,-h/2-0.06,0,{parent:g,cast:false});
  const t=canvasTex(512,Math.round(512*h/w),draw);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,roughness:0.6,emissive:0xffffff,emissiveMap:t,emissiveIntensity:0.18}));m.position.z=0.03;g.add(m);
  return g;}
function deskWithChair(x,z,ry,w=1.6,mons=1){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;world.add(g);
  box(w,0.06,0.75,C.desk,0,0.72,0,{parent:g,round:0.02});box(0.45,0.72,0.7,0xe4ded4,w/2-0.25,0,0,{parent:g});box(0.05,0.72,0.7,0xb7bcc6,-w/2+0.05,0,0,{parent:g});
  for(let i=0;i<mons;i++){const dx=(i-(mons-1)/2)*0.66;const m=monitor(0,0,0,0,i+1,0.6);g.add(m);m.position.set(dx,0.78,-0.18);}
  box(0.44,0.025,0.15,0x30343f,0,0.78,0.12,{parent:g,round:0.01});
  const ch=chair(0,0,0,undefined,true);g.add(ch);{const cx=x+Math.sin(ry)*0.7,cz=z+Math.cos(ry)*0.7;solid(cx-0.2,cx+0.2,cz-0.2,cz+0.2);}ch.position.set(0,0,0.7);ch.rotation.y=Math.PI;
  const c=Math.abs(Math.cos(ry))>0.5;solid(x-(c?w/2:0.45),x+(c?w/2:0.45),z-(c?0.45:w/2),z+(c?0.45:w/2));}
const glassMat=new THREE.MeshStandardMaterial({color:0x9cc7ff,transparent:true,opacity:0.18,roughness:0.08,metalness:0.1,depthWrite:false,envMap:ENV,envMapIntensity:0.6});
function glassWall(x0,z0,x1,z1,col=0x5ea2ff){
  const horiz=Math.abs(z1-z0)<1e-6,len=Math.hypot(x1-x0,z1-z0),x=(x0+x1)/2,z=(z0+z1)/2,t=0.3;
  box(horiz?len:t,0.5,horiz?t:len,0x343a52,x,0,z,{solid:true});
  const g=new THREE.Mesh(new THREE.BoxGeometry(horiz?len:0.05,1.45,horiz?0.05:len),glassMat);g.position.set(x,0.5+0.725,z);g.renderOrder=2;world.add(g);
  box(horiz?len+0.06:t+0.04,0.08,horiz?t+0.04:len+0.06,0x2a2f44,x,1.95,z,{cast:false});
  box(horiz?len:0.05,0.025,horiz?0.05:len,glow(col,2.8),x,1.9,z,{cast:false});
  box(horiz?len:0.05,0.025,horiz?0.05:len,glow(col,2.0),x,0.52,z,{cast:false});
  const n=Math.max(1,Math.round(len/1.4));for(let i=0;i<=n;i++){const u=i/n-0.5;const px=horiz?x+u*len:x,pz=horiz?z:z+u*len;
    box(0.12,1.95,0.12,0x2a2f44,px,0,pz,{cast:false});box(0.03,1.3,0.13,glow(col,2.2),px,0.55,pz,{cast:false});}}
function pedestal(x,z,w,d,col){
  box(w,0.78,d,0xe9e6e1,x,0,z,{solid:true,round:0.04});
  box(w+0.03,0.04,d+0.03,0x5c6272,x,0.78,z,{cast:false});
  box(w*0.86,0.04,0.05,glow(col),x,0.12,z+d/2+0.005,{cast:false});}
function signSprite(title,sub,col,x,y,z,sc=1){
  const t=canvasTex(512,160,(g,w,h)=>{g.fillStyle='rgba(18,20,36,0.82)';rr(g,6,6,w-12,h-12,40);g.fill();g.lineWidth=4;g.strokeStyle=col;g.globalAlpha=0.9;g.stroke();g.globalAlpha=1;
    g.shadowColor=col;g.shadowBlur=18;g.fillStyle=col;g.beginPath();g.arc(70,h/2,20,0,7);g.fill();g.shadowBlur=0;
    g.fillStyle='#f4f1ff';g.font='52px Jua, sans-serif';g.fillText(title,112,76);g.fillStyle=col;let fs=28;do{g.font='bold '+fs+'px "Noto Sans KR", sans-serif';fs--;}while(g.measureText(sub).width>w-140&&fs>16);g.fillText(sub,114,120);});
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false}));s.scale.set(2.4*sc,0.75*sc,1);s.position.set(x,y,z);s.renderOrder=5;world.add(s);return s;}
/* 남은 장비 수 배지 (간판 오른쪽 위) */
function countBadge(){const cv=document.createElement('canvas');cv.width=cv.height=96;const g=cv.getContext('2d');const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false}));sp.scale.set(0.42,0.42,1);sp.renderOrder=6;
  sp.userData.set=n=>{sp.visible=n>0;g.clearRect(0,0,96,96);g.fillStyle='#ffcf6a';g.beginPath();g.arc(48,48,40,0,7);g.fill();g.fillStyle='#3a2a00';g.font='bold 52px "Noto Sans KR", sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(n,48,52);t.needsUpdate=true;};return sp;}

/* 비상 경광등 (PC판 그대로) */
const beamMat=new THREE.ShaderMaterial({uniforms:{uC:{value:new THREE.Color(1,0.08,0.05)},uK:{value:1.0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
  vertexShader:`varying float vD;void main(){vD=length(position)/3.0;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`uniform vec3 uC;uniform float uK;varying float vD;void main(){float a=pow(max(0.0,1.0-vD),1.8)*0.9*uK;gl_FragColor=vec4(uC*a*2.2,a);}`});
const beamGeo=new THREE.ConeGeometry(0.85,3.0,28,1,true);beamGeo.translate(0,-1.5,0);beamGeo.rotateZ(Math.PI/2);
function siren(x,y,z,ry=0,sc=1.7){
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;g.scale.setScalar(sc);world.add(g);
  cyl(0.11,0.13,0.07,0x23262f,0,0,0,{parent:g,cast:false});
  const domeMat=new THREE.MeshBasicMaterial({color:new THREE.Color(0xff2a1a).multiplyScalar(3)});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(0.1,20,12,0,Math.PI*2,0,Math.PI/2),domeMat);dome.position.y=0.07;dome.scale.y=1.25;g.add(dome);
  const spin=new THREE.Group();spin.position.y=0.13;g.add(spin);
  [0,Math.PI].forEach(a=>{const b=new THREE.Mesh(beamGeo,beamMat);b.rotation.y=a;b.rotation.z=-0.22;spin.add(b);});
  const fl=pool(x,z,2.0,0xff2a1a,0.0,0.025);
  B.sirens.push({g,spin,domeMat,fl,ph:B.sirens.length*0.9});}

/* ================= 장비 (PC판 gearMesh 그대로) ================= */
const ringTex=canvasTex(256,256,(g,w,h)=>{const gr=g.createRadialGradient(128,128,60,128,128,126);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(0.55,'rgba(255,255,255,0.95)');gr.addColorStop(0.7,'rgba(255,255,255,0.5)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);});
function gearMesh(id){
  const g=new THREE.Group();
  if(id==='otp'){box(0.26,0.06,0.4,0x2a2f3c,0,0,0,{parent:g,round:0.03,r:0.4,m:0.3});
    const t=canvasTex(128,64,(c,w,h)=>{c.fillStyle='#0e2a2a';c.fillRect(0,0,w,h);c.fillStyle='#6ff7d0';c.font='bold 36px monospace';c.fillText('482 913'.slice(0,6),8,46);});
    const s=new THREE.Mesh(new THREE.PlaneGeometry(0.2,0.1),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));s.rotation.x=-Math.PI/2;s.position.set(0,0.062,-0.05);g.add(s);
    const ringM=new THREE.Mesh(new THREE.TorusGeometry(0.07,0.015,8,20),mat(0xb8bec8,{m:0.8,r:0.3}));ringM.rotation.x=Math.PI/2;ringM.position.set(0,0.03,0.24);g.add(ringM);
    cyl(0.035,0.035,0.02,0x3d7fe0,0,0.06,0.1,{parent:g});}
  if(id==='bio'){box(0.42,0.08,0.34,0x2a2f3c,0,0,0,{parent:g,round:0.03,r:0.4,m:0.3});
    const p=new THREE.Mesh(new THREE.CircleGeometry(0.1,32),glow(0x5ac8ff));p.rotation.x=-Math.PI/2;p.position.y=0.082;g.add(p);
    [0.03,0.055,0.08].forEach(r=>{const t=new THREE.Mesh(new THREE.TorusGeometry(r,0.005,6,32),glow(0x1a6aa8));t.rotation.x=Math.PI/2;t.position.y=0.085;g.add(t);});}
  if(id==='acl'){const tab=new THREE.Group();tab.position.set(0,0.12,0);tab.rotation.x=-0.55;g.add(tab);box(0.06,0.14,0.08,0x30343f,0,0,-0.06,{parent:g});
    box(0.42,0.3,0.025,0x20242f,0,-0.15,0,{parent:tab,round:0.012});
    const t=canvasTex(256,180,(c,w,h)=>{c.fillStyle='#14182a';c.fillRect(0,0,w,h);c.fillStyle='#e08a1e';c.fillRect(0,0,w,26);c.fillStyle='#fff';c.font='bold 18px sans-serif';c.fillText('ACCESS POLICY',10,19);
      ['인턴','개발','관리'].forEach((r,i)=>{c.fillStyle='#e9e3f2';c.font='bold 18px sans-serif';c.fillText(r,12,62+i*40);[0,1,2].forEach(k=>{c.fillStyle=(i+k)%3===0||i===2?'#5ef2b0':'#3a3f55';c.fillRect(92+k*52,46+i*40,40,20);});});});
    const s=new THREE.Mesh(new THREE.PlaneGeometry(0.38,0.26),new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(1.5,1.5,1.5)}));s.position.set(0,0,0.014);tab.add(s);}
  if(id==='log'){box(0.4,0.16,0.3,0x2a2f3c,0,0,0,{parent:g,round:0.03,r:0.4,m:0.3});
    for(let i=0;i<6;i++)box(0.03,0.02+((i*5)%4)*0.02,0.012,glow(i<4?0x5ef2b0:0xffb84d,2.5),-0.12+i*0.045,0.04,0.152,{parent:g,cast:false});
    cyl(0.008,0.008,0.22,0x8f97a5,0.14,0.16,-0.08,{parent:g});const tip=new THREE.Mesh(new THREE.SphereGeometry(0.02,10,8),glow(0xff5a4a,3));tip.position.set(0.14,0.39,-0.08);g.add(tip);}
  if(id==='bak'){box(0.36,0.1,0.48,0x252a35,0,0,0,{parent:g,round:0.035,r:0.35,m:0.4});box(0.24,0.012,0.03,glow(0x4ff0d6),0,0.1,0.18,{parent:g,cast:false});
    cyl(0.02,0.02,0.01,glow(0xffffff),0.13,0.1,-0.18,{parent:g,cast:false});}
  if(id==='enc'){box(0.46,0.12,0.32,0x1f5f5a,0,0,0,{parent:g,round:0.03,r:0.4,m:0.2});box(0.46,0.02,0.33,0x0f2f2c,0,0.06,0,{parent:g,cast:false});
    box(0.12,0.04,0.03,0xc8ccd3,0,0.04,0.17,{parent:g,m:0.9,r:0.3});
    const t=canvasTex(128,128,(c)=>{c.drawImage(iconCanvas('lock','#4ff0d6',128,false),0,0);});
    const s=new THREE.Mesh(new THREE.PlaneGeometry(0.16,0.16),new THREE.MeshBasicMaterial({map:t,transparent:true,color:new THREE.Color(2,2,2)}));s.rotation.x=-Math.PI/2;s.position.y=0.125;g.add(s);
    const card=box(0.16,0.012,0.1,0xf3c860,0.12,0.13,-0.04,{parent:g,m:0.5,r:0.35});card.rotation.y=0.4;}
  if(id==='coffee'){cyl(0.05,0.045,0.12,0xf4efe6,-0.08,0,0,{parent:g});cyl(0.047,0.047,0.005,0x4a2f1e,-0.08,0.11,0,{parent:g,cast:false});
    const h=new THREE.Mesh(new THREE.TorusGeometry(0.03,0.01,6,14),mat(0xf4efe6));h.position.set(-0.025,0.06,0);g.add(h);
    box(0.16,0.1,0.12,0xd2643f,0.1,0,0.02,{parent:g,round:0.015});box(0.12,0.05,0.09,0xf0b84a,0.1,0.1,0.02,{parent:g,round:0.01});}
  if(id==='blanket'){box(0.46,0.12,0.34,0x8a6fb4,0,0,0,{parent:g,round:0.05,r:0.95});box(0.46,0.03,0.05,0xe9e1f2,0,0.05,0.16,{parent:g,cast:false});
    for(let i=0;i<6;i++)box(0.01,0.01,0.05,0xe9e1f2,-0.2+i*0.08,0.0,0.19,{parent:g,cast:false});}
  if(id==='food'){box(0.46,0.24,0.34,0xc9a26a,0,0,0,{parent:g,round:0.02});box(0.47,0.03,0.35,0xa98552,0,0.22,0,{parent:g,cast:false});
    const t=canvasTex(128,64,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.fillStyle='#d9473a';c.fillRect(54,8,20,48);c.fillRect(40,22,48,20);});
    const s=new THREE.Mesh(new THREE.PlaneGeometry(0.16,0.08),new THREE.MeshBasicMaterial({map:t}));s.position.set(0,0.13,0.172);g.add(s);}
  if(id==='memo'){box(0.2,0.025,0.28,0x7a2f3a,0,0,0,{parent:g,round:0.01});box(0.18,0.02,0.26,0xfbf7ee,0.005,0.01,0,{parent:g,cast:false});
    const t=canvasTex(64,96,(c,w,h)=>{c.fillStyle='#fbf7ee';c.fillRect(0,0,w,h);c.fillStyle='#2c3e70';c.font='bold 12px monospace';['admin','P@ss','w0rd!'].forEach((x,i)=>c.fillText(x,6,26+i*20));});
    const s=new THREE.Mesh(new THREE.PlaneGeometry(0.16,0.24),new THREE.MeshBasicMaterial({map:t}));s.rotation.x=-Math.PI/2;s.position.set(0.005,0.032,0);g.add(s);}
  if(id==='lostusb'){box(0.08,0.035,0.2,0xd2643f,0,0,0,{parent:g,round:0.015,r:0.35});box(0.055,0.022,0.07,0xc8ccd3,0,0.006,0.13,{parent:g,m:0.9,r:0.25});
    box(0.06,0.006,0.08,0xffffff,0,0.036,-0.03,{parent:g,cast:false});}
  return g;}
function gearAt(id,x,z,y){
  const it={...GEAR[id],id,x,z,y};const colCss=CONCEPT[it.concept].color,col=new THREE.Color(colCss);
  const g=new THREE.Group();g.position.set(x,y,z);world.add(g);
  const ring=new THREE.Mesh(new THREE.PlaneGeometry(0.95,0.95),new THREE.MeshBasicMaterial({map:ringTex,color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
  ring.rotation.x=-Math.PI/2;ring.position.y=0.005;ring.material.color.multiplyScalar(1.8);g.add(ring);
  const obj=gearMesh(id);obj.position.y=0.03;g.add(obj);
  const holo=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(iconCanvas(it.icon,colCss,256,true)),transparent:true,depthWrite:false,color:new THREE.Color(1.7,1.7,1.7)}));
  holo.material.map.colorSpace=THREE.SRGBColorSpace;holo.scale.set(0.62,0.62,1);holo.position.y=1.05;g.add(holo);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.16,0.75,16,1,true),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.16,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
  beam.position.y=0.5;g.add(beam);
  const halo=new THREE.Mesh(new THREE.TorusGeometry(0.42,0.008,6,64),new THREE.MeshBasicMaterial({color:col.clone().multiplyScalar(2.6),transparent:true,opacity:0.8,depthWrite:false}));halo.position.y=1.05;g.add(halo);
  const halo2=new THREE.Mesh(new THREE.TorusGeometry(0.34,0.005,6,48,Math.PI*1.3),halo.material);halo2.position.y=1.05;g.add(halo2);
  Object.assign(it,{g,ring,obj,holo,beam,halo,halo2,taken:false});B.gear.push(it);return it;}

/* ================= 방 만들기 ================= */
const ROOMS={};let B=null;
function room(id,o){const r={id,g:new THREE.Group(),coll:[],doors:[],gear:[],sirens:[],tick:[],...o};r.g.visible=false;scene.add(r.g);ROOMS[id]=r;B=r;world=r.g;colliders=r.coll;return r;}
/* 문: 벽 틈 + PC판 문기둥(빛 띠) + 간판. face = 문이 붙은 벽 */
function door(d){B.doors.push(d);const col=new THREE.Color(d.col).getHex();
  const inx=d.face==='e'?-1:d.face==='w'?1:0,inz=d.face==='n'?1:d.face==='s'?-1:0,side=d.face==='e'||d.face==='w';
  const low=d.face==='s',ph=low?0.95:2.3;
  for(const s of [-1,1]){const px=d.x+(side?0:s*0.95),pz=d.z+(side?s*0.95:0);
    box(0.24,ph,0.28,C.wall,px,0,pz,{solid:true});box(0.28,0.06,0.32,C.cap,px,ph,pz,{cast:false});box(side?0.3:0.06,ph*0.6,side?0.06:0.3,glow(col,2.6),px,ph*0.2,pz,{cast:false});}
  if(!low){box(side?0.3:2.14,0.3,side?2.14:0.3,C.wall,d.x,ph,d.z,{cast:false});box(side?0.06:1.6,0.04,side?1.6:0.06,glow(col,3),d.x+inx*0.17,ph+0.05,d.z+inz*0.17,{cast:false});}
  const lit=new THREE.Mesh(new THREE.PlaneGeometry(1.66,ph),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(0.9),transparent:true,opacity:0.22,depthWrite:false,side:THREE.DoubleSide}));
  lit.position.set(d.x,ph/2,d.z);if(side)lit.rotation.y=Math.PI/2;world.add(lit);d.lit=lit;
  d.px=d.x+inx*1.05;d.pz=d.z+inz*1.05;
  d.pool=pool(d.px,d.pz,0.95,col,0.35);
  const sx=d.x+inx*(side?1.5:0),sz=low?d.z+0.35:d.z+inz*(side?0:1.9),sy=low?1.3:side?3.0:2.25;
  d.sign=signSprite(d.name,d.sub,d.col,sx,sy,sz,low?0.7:0.95);
  if(!low&&d.to!=='lobby'){d.badge=countBadge();d.badge.position.set(sx+1.08,sy+0.3,sz);world.add(d.badge);}}

/* ================= 메인 로비 (16 × 11) ================= */
{const r=room('lobby',{name:'메인 로비',W:16,D:11,quest:'60초 안에 장비를 챙겨요',cam:{h:10.4,d:10.6},clampX:2.6,clampZ:1.0});
 const W=8,D=5.5;
 floorRect(-W-.2,W+.2,-D-.2,D+.2);
 /* 벽: 뒤쪽 높게(문 3), 옆 중간, 앞쪽 낮게(가운데 출입구) */
 wall(-W,-D,-5.95,-D,2.6);wall(-4.05,-D,-0.95,-D,2.6);wall(0.95,-D,4.05,-D,2.6);wall(5.95,-D,W,-D,2.6);
 box(15.8,0.04,0.05,glow(0xffc98a,2.0),0,2.5,-D+0.17,{cast:false});
 wall(W,-D,W,-0.95,2.3,{color:C.wallSide});wall(W,0.95,W,D,2.3,{color:C.wallSide});
 wall(-W,-D,-W,0.55,2.3,{color:C.wallSide});wall(-W,2.45,-W,D,2.3,{color:C.wallSide});
 wall(-W,D,-1.4,D,0.95,{strips:[-6.2,-3.4]});wall(1.4,D,W,D,0.95,{strips:[3.4,6.2]});solid(-1.4,1.4,D+0.1,D+0.4);
 door({id:'auth',to:'auth',name:'인증실',sub:'사용자 인증',col:'#6aa7ff',x:-5,z:-D,face:'n'});
 door({id:'vault',to:'vault',name:'데이터 보관실',sub:'암호화',col:'#38e0cc',x:0,z:-D,face:'n'});
 door({id:'server',to:'server',name:'서버실',sub:'ADMIN 전용',col:'#ff8a7a',x:5,z:-D,face:'n',lock:true});
 door({id:'ctrl',to:'ctrl',name:'관제실',sub:'접근 제어',col:'#ffb85a',x:W,z:0,face:'e'});
 door({id:'stairs',to:'bunker',name:'계단',sub:'지하 벙커로',col:'#b39cff',x:-W,z:1.5,face:'w'});
 /* 계단실: 서쪽 문 밖으로 지하까지 내려가는 계단 */
 {const sx=-W-0.15;for(let i=0;i<8;i++){const top=-0.2*(i+1);box(0.4,0.3,1.62,i%2?0x8c8378:0x7a7268,sx-0.2-i*0.4,top-0.3,1.5,{round:0.01,solid:false});box(0.4,0.03,1.62,0xffcc1f,sx-0.2-i*0.4,top,1.5,{cast:false,solid:false});}
  wall(-W,0.62,-W-3.6,0.62,2.3,{color:C.wallSide,solid:false,y:-1.9});wall(-W,2.38,-W-3.6,2.38,1.9,{color:C.wallSide,solid:false,y:-1.9});
  {const sh=new THREE.Mesh(new THREE.PlaneGeometry(3.4,1.7),new THREE.MeshBasicMaterial({map:canvasTex(256,64,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'rgba(10,8,24,0)');gr.addColorStop(1,'rgba(10,8,24,.95)');g.fillStyle=gr;g.fillRect(0,0,w,h);}),transparent:true,depthWrite:false}));
   sh.rotation.x=-Math.PI/2;sh.position.set(-W-1.9,-1.0,1.5);world.add(sh);}
  {const p=new THREE.PointLight(0xb39cff,9,5,1.4);p.position.set(-W-1.2,1.2,1.5);world.add(p);}}
 /* 60초 동안 계단 봉쇄: 홀로그램 X + 보이지 않는 막이 */
 solid(-W,-W+0.62,0.5,2.5);stairBar=colliders[colliders.length-1];
 {const g=new THREE.Group();g.position.set(-W+0.62,0,1.5);world.add(g);
  const tx=canvasTex(256,288,(c,w,h)=>{c.lineCap='round';
    c.strokeStyle='rgba(255,77,109,.35)';c.lineWidth=10;c.strokeRect(14,14,w-28,212);
    c.shadowColor='#ff4d6d';c.shadowBlur=26;c.strokeStyle='#ff6a86';c.lineWidth=26;c.beginPath();c.moveTo(62,50);c.lineTo(194,182);c.moveTo(194,50);c.lineTo(62,182);c.stroke();
    c.shadowBlur=0;c.strokeStyle='#ffd0da';c.lineWidth=7;c.stroke();
    for(let y=20;y<226;y+=8){c.fillStyle='rgba(255,120,150,.07)';c.fillRect(14,y,w-28,3);}
    c.shadowColor='#ff4d6d';c.shadowBlur=12;c.fillStyle='#ffe3e9';c.font='bold 30px "Noto Sans KR",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('60초 뒤 개방',w/2,258);});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(1.62,1.82),new THREE.MeshBasicMaterial({map:tx,transparent:true,opacity:0.9,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false}));
  m.position.y=1.12;m.rotation.y=0.62;m.scale.setScalar(1.12);g.add(m);
  const ln=new THREE.Mesh(new THREE.PlaneGeometry(0.08,1.9),new THREE.MeshBasicMaterial({color:new THREE.Color(1.8,0.35,0.5),transparent:true,opacity:0.8,depthWrite:false,toneMapped:false}));
  ln.rotation.x=-Math.PI/2;ln.position.set(-0.1,0.02,0);g.add(ln);
  const sc=new THREE.Mesh(new THREE.PlaneGeometry(1.62,0.05),new THREE.MeshBasicMaterial({color:new THREE.Color(2,0.6,0.8),transparent:true,opacity:0.7,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
  sc.position.set(0,1.12,0.01);m.add(sc);sc.position.set(0,0,0.01);
  stairHolo={g,m,sc};}
 /* 출입구 */
 box(2.6,0.03,1.0,0xa9a39c,0,0,4.85,{cast:false,r:1});
 box(0.72,0.48,0.56,0x8a6b4a,2.05,0,4.75,{solid:true,round:0.03});box(0.74,0.04,0.58,0x5d4630,2.05,0.24,4.75,{cast:false});
 gearAt('food',2.05,4.75,0.5);
 signSprite('출입구','비상 물품을 챙겨요','#9fdcff',0,1.35,D+0.35,0.7);
 /* 라운지 (왼쪽 아래) */
 {const m=new THREE.Mesh(new THREE.PlaneGeometry(4.8,3.0),new THREE.MeshStandardMaterial({map:woodTex,roughness:0.7}));woodTex.repeat.set(1.6,1);m.rotation.x=-Math.PI/2;m.position.set(-5.6,0.008,3.95);m.receiveShadow=true;world.add(m);}
 {const rug=new THREE.Mesh(new THREE.CircleGeometry(1.25,48),mat(C.rug,{r:0.95}));rug.rotation.x=-Math.PI/2;rug.position.set(-5.4,0.012,3.7);rug.receiveShadow=true;world.add(rug);
  const ring=new THREE.Mesh(new THREE.RingGeometry(1.1,1.17,48),mat(0x55639a));ring.rotation.x=-Math.PI/2;ring.position.set(-5.4,0.014,3.7);world.add(ring);}
 box(0.85,0.42,2.2,C.leather,-7.4,0,3.85,{solid:true,round:0.08,r:0.55});box(0.3,0.5,2.2,C.leather,-7.7,0.42,3.85,{round:0.1,r:0.55});
 box(2.4,0.42,0.85,C.leather,-5.3,0,5.0,{solid:true,round:0.08,r:0.55});box(2.4,0.5,0.3,C.leather,-5.3,0.42,5.3,{round:0.1,r:0.55});
 box(0.35,0.35,0.15,0x2e4f9a,-7.1,0.42,3.1,{round:0.06});box(0.4,0.35,0.14,0x2e4f9a,-4.6,0.42,4.75,{round:0.06});
 cyl(0.55,0.55,0.06,C.woodDark,-5.4,0.36,3.7,{solid:true});cyl(0.08,0.2,0.36,C.woodDark,-5.4,0,3.7);
 box(0.3,0.04,0.22,0x2c3e70,-5.15,0.42,3.85);plant(-5.65,3.95,0.35,{y:0.42,solid:false,n:6});
 gearAt('coffee',-5.35,3.5,0.42);
 gearAt('blanket',-7.3,4.35,0.44);
 cyl(0.02,0.02,1.4,0x3b3f48,-7.55,0,5.0);cyl(0.2,0.28,0.32,glow(0xffc98a,1.5),-7.55,1.3,5.0,{cast:false});cyl(0.22,0.22,0.02,0x3b3f48,-7.55,0,5.0);
 box(1.2,0.9,0.6,0x9c7350,-3.2,0,5.0,{solid:true,round:0.03});box(0.38,0.42,0.32,0x30343f,-3.45,0.9,5.05,{round:0.04});cyl(0.05,0.045,0.12,0xf4efe6,-2.95,0.9,4.95);
 wall(-2.55,3.0,-2.55,D,0.95,{strips:[3.6]});
 signSprite('라운지','캐릭터를 적절히 바꾸세요!','#e7a868',-5.4,2.25,4.3,0.9);
 {const p=new THREE.PointLight(0xffb066,7,6,1.6);p.position.set(-6.8,1.6,4.3);world.add(p);}
 pool(-7.55,5.0,1.4,0xffc27a,0.55);pool(-5.4,3.8,2.2,0xffb066,0.18);
 /* 사무 공간 (가운데) */
 deskCluster(-2.9,-0.7,1);deskCluster(2.9,-0.7,-1);
 gearAt('memo',-4.0,-0.05,0.81);gearAt('lostusb',4.0,-0.05,0.81);
 [-2.9,2.9].forEach(x=>pool(x,-0.7,2.3,0xffc98a,0.1));
 /* 벽 장식 */
 board(-W+0.18,1.6,-2.6,Math.PI/2,2.2,1.15,(g,w,h)=>{g.fillStyle='#f7f7f4';g.fillRect(0,0,w,h);g.strokeStyle='#4a6fb0';g.lineWidth=5;g.fillStyle='#e6eefc';
   const bx=[[40,40],[200,40],[360,40],[120,170],[300,170]];bx.forEach(([x,y])=>{g.fillRect(x,y,110,60);g.strokeRect(x,y,110,60);});
   [[150,70,200,70],[310,70,360,70],[255,100,175,170],[415,100,355,170]].forEach(([a,b,c,d])=>{g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke();});
   g.fillStyle='#4a6fb0';g.font='bold 22px sans-serif';['요청','인증','권한','기록','승인'].forEach((t,i)=>g.fillText(t,bx[i][0]+30,bx[i][1]+38));});
 board(W-0.18,1.5,-2.8,-Math.PI/2,0.9,1.1,(g,w,h)=>{g.fillStyle='#f3d9a8';g.fillRect(0,0,w,h);g.fillStyle='#e2553f';g.fillRect(40,40,w-80,90);g.fillStyle='#fff';g.font='bold 54px sans-serif';g.fillText('보안 수칙',w/2-112,104);
   g.fillStyle='#3b2a26';g.font='30px sans-serif';['1. 비밀번호 공유 금지','2. 자리 비우면 화면 잠금','3. 출입증 항상 착용','4. 수상한 메일 신고'].forEach((t,i)=>g.fillText(t,46,200+i*62));});
 shelf(W-0.35,3.6,-Math.PI/2,1.2,1.6,false,0x8a6a4c);
 plant(-W+0.5,-D+0.5,0.9);plant(W-0.5,-D+0.5,0.9);plant(W-0.5,2.1,0.85);plant(-2.55,-4.9,0.75);plant(2.55,-4.9,0.75);
 /* 조명: 뒤쪽 문 빛, 앞쪽 벽 띠 */
 [[-5,-4.6,C.auth],[0,-4.6,C.crypto],[5,-4.6,0xff6a5a]].forEach(([x,z,c])=>{const p=new THREE.PointLight(c,7,6,1.6);p.position.set(x,2.0,z);world.add(p);});
 [[-6.2,5.25],[-3.4,5.25],[3.4,5.25],[6.2,5.25]].forEach(([x,z])=>pool(x,z,0.75,0xffb04d,0.45));
 siren(-2.5,2.73,-D-0.05);siren(2.5,2.73,-D-0.05);siren(-W,2.43,-2.6,Math.PI/2);siren(W,2.43,2.6,-Math.PI/2);
 r.spawn=[0,3.5,Math.PI];r.partner=[-4.6,2.6,Math.PI*0.75];
 r.motes=[[-7.5,-2.6,1.2,5.2,0xffc27a],[-6,6,-4.8,1.5,0xffe0b0]];}

/* ================= 데이터 보관실 (13 × 9) =================
   PC판 보관실 소품 + 두 구역: 왼쪽 운영 서버 · 가운데 암호화 게이트(유리벽) · 오른쪽 분리 보관 금고 */
{const r=room('vault',{mus:'bunker',name:'데이터 보관실',W:13,D:9,quest:'암호화 키와 백업 드라이브를 챙겨요',cam:{h:9.4,d:9.6},clampX:1.6,clampZ:0.6});
 const W=6.5,D=4.5,GX=1.2;
 floorRect(-W-.2,W+.2,-D-.2,D+.2);
 inlay(-W+0.3,GX-0.2,-D+0.3,D-1.2,0x1f3a3b);inlay(GX+0.2,W-0.3,-D+0.3,D-1.2,0x241f3a);
 circuit(-W+0.3,GX-0.2,-D+0.3,D-1.2,'#38f0d8',7);circuit(GX+0.2,W-0.3,-D+0.3,D-1.2,'#9b7bff',13,0.5);
 wall(-W,-D,W,-D,2.6);wall(-W,-D,-W,D,2.3,{color:C.wallSide});wall(W,-D,W,D,2.3,{color:C.wallSide});
 wall(-W,D,-1.05,D,0.95,{strips:[-4.6,-2.2]});wall(1.05,D,W,D,0.95,{strips:[2.2,4.6]});
 box(7.4,0.05,0.06,glow(0x55f0dc,3),-2.6,2.4,-D+0.2,{cast:false});box(5.0,0.05,0.06,glow(0x9b7bff,3),3.9,2.4,-D+0.2,{cast:false});
 door({id:'out',to:'lobby',name:'메인 로비',sub:'나가기',col:'#9fdcff',x:0,z:D,face:'s'});
 /* 왼쪽: 운영 서버 구역 (PC판 보관실의 선반·관리 단말 + 랙) */
 [-5.7,-4.85,-4.0].forEach((x,i)=>rack(x,-3.95,0,i%2?1.75:1.9));
 shelf(-2.3,-4.05,0,1.7,1.9,true,0x8c8f96);
 deskWithChair(-4.9,-1.6,Math.PI/2,1.5,2);
 {const t=canvasTex(256,64,(c,w,h)=>{c.fillStyle='#0d2a2a';c.fillRect(0,0,w,h);c.fillStyle='#38e0cc';c.font='bold 26px "Noto Sans KR",sans-serif';c.fillText('서버 관리 단말',14,42);});plane(1.0,0.25,t,-W+0.17,1.75,-1.6,Math.PI/2);}
 box(0.5,0.9,0.5,0x9aa0aa,-W+0.45,0,1.4,{solid:true,round:0.03});plant(-W+0.45,1.4,0.6,{y:0.9,solid:false});
 signSprite('운영 서버 구역','매일 쓰는 원본 자료','#38e0cc',-2.6,2.2,-1.9,0.8);
 /* 가운데: 유리벽 + 암호화 게이트 (넓은 아치 + 바닥 통로로 두 구역이 이어진 게 보이게) */
 const GW=1.15; /* 게이트 절반 폭 */
 glassWall(GX,-D,GX,-GW-0.05,0x38e0cc);
 /* 앞쪽(카메라 쪽)은 낮은 난간만 → 통로가 게이트를 지나는 모습이 가려지지 않게 */
 box(0.3,0.5,2.4-GW-0.05,0x343a52,GX,0,(GW+0.05+2.4)/2,{solid:true});box(0.32,0.03,2.4-GW-0.05,glow(0x55f0dc,2.6),GX,0.5,(GW+0.05+2.4)/2,{cast:false});
 [-GW,GW].forEach(z=>{box(0.36,2.0,0.3,0x2a2f44,GX,0,z,{solid:true,round:0.04});
   box(0.06,1.7,0.08,glow(0x55f0dc,2.8),GX-0.19,0.15,z-Math.sign(z)*0.16,{cast:false});box(0.06,1.7,0.08,glow(0x9b7bff,2.8),GX+0.19,0.15,z-Math.sign(z)*0.16,{cast:false});});
 {const arch=new THREE.Mesh(new THREE.TorusGeometry(GW,0.11,14,48,Math.PI),mat(0x2a2f44,{r:0.5,m:0.3}));arch.rotation.y=Math.PI/2;arch.position.set(GX,2.0,0);arch.castShadow=true;world.add(arch);
  const archG=new THREE.Mesh(new THREE.TorusGeometry(GW-0.13,0.025,8,48,Math.PI),glow(0x55f0dc,3));archG.rotation.y=Math.PI/2;archG.position.set(GX,2.0,0);world.add(archG);
  const lock=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTex(128,128,(g)=>{g.drawImage(iconCanvas('lock','#55f0dc',128,true),0,0);}),transparent:true,depthWrite:false,color:new THREE.Color(1.6,1.6,1.6)}));lock.scale.set(0.55,0.55,1);lock.position.set(GX,2.62,0);world.add(lock);}
 /* 문틀 사이를 오르내리는 스캔 빛(벽처럼 막히지 않게 얇은 선만) */
 const scanLine=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.035,GW*2-0.3),glow(0xbffcf2,3));scanLine.position.set(GX,1,0);world.add(scanLine);
 const scan={material:{opacity:0}};
 /* 바닥 통로: 운영 서버 구역(청록) → 게이트 → 금고(보라), 화살표가 흘러감 */
 const chevTex=canvasTex(128,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=9;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(44,14);g.lineTo(72,32);g.lineTo(44,50);g.stroke();});
 chevTex.wrapS=THREE.RepeatWrapping;
 const walk=(x0,x1,col)=>{const len=x1-x0,cx=(x0+x1)/2;
   const base=new THREE.Mesh(new THREE.PlaneGeometry(len,1.25),new THREE.MeshStandardMaterial({color:0x2b3346,roughness:0.4,metalness:0.5,envMap:ENV,envMapIntensity:0.5}));base.rotation.x=-Math.PI/2;base.position.set(cx,0.016,0);base.receiveShadow=true;world.add(base);
   [-0.62,0.62].forEach(z=>box(len,0.02,0.05,glow(col,2.6),cx,0.01,z,{cast:false}));
   const t=chevTex.clone();t.needsUpdate=true;t.repeat.set(len/0.75,1);
   const ar=new THREE.Mesh(new THREE.PlaneGeometry(len,0.62),new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(col).multiplyScalar(1.6),transparent:true,opacity:0.85,blending:THREE.AdditiveBlending,depthWrite:false}));
   ar.rotation.x=-Math.PI/2;ar.position.set(cx,0.022,0);world.add(ar);r.tick.push(dt=>{t.offset.x-=dt*0.9;});};
 walk(-3.3,GX-0.2,0x38e0cc);walk(GX+0.2,3.6,0x9b7bff);
 box(0.5,0.03,GW*2-0.3,0x6b7186,GX,0,0,{cast:false,m:0.7,r:0.3});box(0.08,0.035,GW*2-0.3,glow(0xbffcf2,2.4),GX,0.01,0,{cast:false});
 /* 통로 끝: 금고 앞으로 꺾여 올라감 */
 {const len=1.4,cz=-0.8;const base=new THREE.Mesh(new THREE.PlaneGeometry(1.25,len),new THREE.MeshStandardMaterial({color:0x2b3346,roughness:0.4,metalness:0.5}));base.rotation.x=-Math.PI/2;base.position.set(4.1,0.016,cz);world.add(base);
  [3.48,4.72].forEach(x=>box(0.05,0.02,len,glow(0x9b7bff,2.6),x,0.01,cz,{cast:false}));}
 pool(GX,0,1.4,0x38e0cc,0.4);
 signSprite('암호화 게이트','이 길로 금고까지 · 지나면 암호문','#38e0cc',GX,3.45,0,0.8);
 pedestal(-2.3,2.2,0.9,0.7,C.crypto);gearAt('enc',-2.3,2.2,0.82);
 /* 오른쪽: 분리 보관 금고 */
 {const g=new THREE.Group();g.position.set(4.1,0,-3.85);world.add(g);
  box(2.4,2.1,0.9,0x4a5066,0,0,0,{parent:g,round:0.05,r:0.4,m:0.55});
  box(1.5,1.5,0.06,0x5c6378,0,0.3,0.46,{parent:g,round:0.03,r:0.3,m:0.7});
  const wh=new THREE.Mesh(new THREE.TorusGeometry(0.32,0.045,10,32),mat(0xc9cfe0,{m:0.85,r:0.25}));wh.position.set(0,1.05,0.52);g.add(wh);
  for(let i=0;i<4;i++){const sp=new THREE.Mesh(new THREE.BoxGeometry(0.6,0.035,0.035),mat(0xc9cfe0,{m:0.85,r:0.25}));sp.rotation.z=i*Math.PI/4;wh.add(sp);}
  box(0.5,0.05,0.04,glow(0x9b7bff,2.6),0,1.75,0.47,{parent:g,cast:false});
  r.tick.push(dt=>{wh.rotation.z+=dt*0.25;});solid(4.1-1.25,4.1+1.25,-3.85-0.5,-3.85+0.5);}
 shelf(W-0.35,-1.4,-Math.PI/2,1.5,1.7,true,0x6c6480);
 pedestal(4.1,-2.2,1.2,0.7,0x9b7bff);gearAt('bak',4.1,-2.2,0.82);
 signSprite('분리 보관 금고','떨어진 곳의 사본','#b39cff',4.9,1.95,-0.4,0.8);
 plant(W-0.5,1.9,0.8);
 /* 자료 흐름: 서버 → 게이트 → 금고. 게이트 전엔 글자, 지난 뒤엔 자물쇠 */
 const path=[[-4.0,-3.2],[-3.0,0],[GX,0],[4.1,0],[4.1,-1.7]];
 /* 서류 아이콘: 게이트 전엔 내용이 보이는 파란 서류, 지난 뒤엔 자물쇠가 걸린 보라 서류 */
 const docShape=(g,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(14,6);g.lineTo(40,6);g.lineTo(52,18);g.lineTo(52,58);g.lineTo(14,58);g.closePath();g.fill();g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.moveTo(40,6);g.lineTo(52,18);g.lineTo(40,18);g.closePath();g.fill();};
 const plainTex=canvasTex(64,64,(g)=>{docShape(g,'#4da3ff');g.fillStyle='#fff';[24,32,40,48].forEach((y,i)=>g.fillRect(20,y,i===3?16:26,3));});
 const lockTex=canvasTex(64,64,(g)=>{docShape(g,'#8a6cf0');g.strokeStyle='#fff';g.lineWidth=4;g.beginPath();g.arc(33,32,7,Math.PI,0);g.stroke();g.fillStyle='#fff';rr(g,22,32,22,17,3);g.fill();g.fillStyle='#8a6cf0';g.fillRect(32,37,3,7);});
 const seg=[];let tot=0;for(let i=0;i<path.length-1;i++){const l=Math.hypot(path[i+1][0]-path[i][0],path[i+1][1]-path[i][1]);seg.push(l);tot+=l;}const gateAt=seg[0]+seg[1];
 const bits=[];for(let i=0;i<8;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:plainTex,transparent:true,depthWrite:false}));sp.scale.set(0.36,0.36,1);world.add(sp);bits.push({sp,u:i*tot/8});}
 r.tick.push((dt,t)=>{for(const b of bits){b.u=(b.u+dt*0.9)%tot;let u=b.u,i=0;while(i<seg.length-1&&u>seg[i]){u-=seg[i];i++;}const k=Math.min(1,u/seg[i]);
     b.sp.position.set(path[i][0]+(path[i+1][0]-path[i][0])*k,0.32+Math.sin(t*4+b.u)*0.05,path[i][1]+(path[i+1][1]-path[i][1])*k);
     const enc=b.u>gateAt;const want=enc?lockTex:plainTex;if(b.sp.material.map!==want){b.sp.material.map=want;b.sp.material.needsUpdate=true;}}
   scanLine.position.y=0.15+((t*0.8)%1)*2.0;scan.material.opacity=0.1+0.06*Math.sin(t*3);});
 {const p=new THREE.PointLight(C.crypto,11,8,1.5);p.position.set(-2.6,2.2,-2.4);world.add(p);pool(-2.6,-2.0,2.8,C.crypto,0.3);}
 {const p=new THREE.PointLight(0x8a6cf0,10,7,1.5);p.position.set(4.1,2.2,-1.8);world.add(p);pool(4.1,-1.6,2.4,0x8a6cf0,0.3);}
 [[-4.6,4.25],[-2.2,4.25],[2.2,4.25],[4.6,4.25]].forEach(([x,z])=>pool(x,z,0.7,0xffb04d,0.4));
 siren(-1.2,2.73,-D-0.05);
 r.spawn=[0,3.3,Math.PI];
 r.motes=[[-6,1,-4,2.5,0x46f0dc],[1.5,6,-4,2.5,0xb39cff]];}



/* 꾸밈 소품: 돔 CCTV · 벽 표지판 */
function domeCam(x,y,z,ry=0){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;world.add(g);
  box(0.22,0.06,0.22,0xe9e6e1,0,0,0,{parent:g,cast:false});const d=new THREE.Mesh(new THREE.SphereGeometry(0.1,16,10,0,Math.PI*2,Math.PI/2,Math.PI/2),mat(0x1b1f2c,{r:0.2,m:0.4}));g.add(d);
  const led=new THREE.Mesh(new THREE.SphereGeometry(0.015,8,6),glow(0xff3b30,3));led.position.set(0,-0.05,0.08);g.add(led);return g;}
function wallSign(x,y,z,ry,w,h,draw){const t=canvasTex(512,Math.round(512*h/w),draw);const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,roughness:0.6,emissive:0xffffff,emissiveMap:t,emissiveIntensity:0.25}));m.position.set(x,y,z);m.rotation.y=ry;world.add(m);return m;}
/* 공통: 작은 방 껍데기 (뒤 높은 벽, 옆 벽, 앞 낮은 벽 + 가운데 나가는 문) */
function shell(W,D,col,o={}){floorRect(-W-.2,W+.2,-D-.2,D+.2,o.floor);
  wall(-W,-D,W,-D,2.6,{color:o.wall});wall(-W,-D,-W,D,2.3,{color:o.side||C.wallSide});wall(W,-D,W,D,2.3,{color:o.side||C.wallSide});
  if(o.frontDoor!==false){wall(-W,D,-1.05,D,0.95,{strips:[-W+1.6,-W/2],color:o.wall});wall(1.05,D,W,D,0.95,{strips:[W/2,W-1.6],color:o.wall});
    door({id:'out',to:'lobby',name:'메인 로비',sub:'나가기',col:'#9fdcff',x:0,z:D,face:'s'});}
  else wall(-W,D,W,D,0.95,{strips:[-W/2,0,W/2],color:o.wall});
  box(W*2-0.4,0.05,0.06,glow(col,3),0,2.4,-D+0.2,{cast:false});}

/* ================= 인증실 (12 × 8, 파랑) ================= */
{const r=room('auth',{name:'인증실',W:12,D:8,quest:'OTP 생성기와 생체 인증 키트를 챙겨요',cam:{h:9.2,d:9.4},clampX:1.4,clampZ:0.5});
 const W=6,D=4;shell(W,D,0x6aa7ff);
 inlay(-W+0.3,W-0.3,-D+0.3,D-1.2,0x1b2a44);circuit(-W+0.3,W-0.3,-D+0.3,D-1.2,'#5a9bff',5,0.5);
 board(-1.2,2.15,-D+0.17,0,2.8,1.45,(g,w,h)=>{g.fillStyle='#f6f8fb';g.fillRect(0,0,w,h);g.strokeStyle='#3d7fe0';g.lineWidth=5;
   const nodes=[[90,70],[90,200],[220,60],[300,200],[420,80],[420,190],[60,140],[470,135]];
   [[0,2],[1,3],[2,4],[3,5],[0,6],[1,6],[4,7],[5,7],[2,3]].forEach(([a,b])=>{g.beginPath();g.moveTo(...nodes[a]);g.lineTo(...nodes[b]);g.stroke();});
   nodes.forEach(([x,y])=>{g.fillStyle='#fff';g.beginPath();g.arc(x,y,13,0,7);g.fill();g.stroke();});
   g.fillStyle='#fff';rr(g,w/2-50,h/2-50,100,100,16);g.fill();g.stroke();g.translate(w/2-44,h/2-44);glyph(g,'lock','#3d7fe0',88);});
 rack(-5.3,-3.45);rack(-4.45,-3.45);
 deskWithChair(-4.9,-0.9,Math.PI/2,1.5,1);
 shelf(W-0.35,-2.4,-Math.PI/2,1.1,1.2,false,0x6b5a4c);
 /* 2단계 인증 안내판 (오른쪽 벽) */
 board(W-0.18,1.75,0.4,-Math.PI/2,1.5,1.0,(g,w,h)=>{g.fillStyle='#eef4ff';g.fillRect(0,0,w,h);g.fillStyle='#3d7fe0';g.fillRect(0,0,w,70);g.fillStyle='#fff';g.font='bold 40px "Noto Sans KR",sans-serif';g.fillText('2단계 인증',26,50);
   g.fillStyle='#2c3e70';g.font='bold 30px "Noto Sans KR",sans-serif';['① 아는 것  비밀번호','② 가진 것  OTP','③ 나 자신  지문·얼굴'].forEach((t,i)=>g.fillText(t,28,130+i*62));});
 /* 지문 인식 단말 */
 box(0.16,1.2,0.16,0x2a2f3c,4.6,0,1.9,{solid:true});box(0.34,0.44,0.1,0x1b1f2c,4.6,1.1,1.97,{round:0.02});
 {const pad=new THREE.Mesh(new THREE.CircleGeometry(0.1,24),glow(0x5ac8ff,2.4));pad.position.set(4.6,1.32,2.03);world.add(pad);r.tick.push((dt,t)=>{pad.material.color.setRGB(0.35,0.78,1).multiplyScalar(1.6+Math.sin(t*3)*0.8);});}
 pedestal(0.6,-1.9,1.15,0.8,C.auth);gearAt('otp',0.6,-1.9,0.82);
 pedestal(2.8,-1.9,1.15,0.8,C.auth);gearAt('bio',2.8,-1.9,0.82);
 signSprite('인증 장비','내가 나임을 증명해요','#6aa7ff',1.7,2.25,-1.2,0.8);
 plant(-W+0.5,D-1.6,0.85);plant(1.0,-D+0.5,0.8);plant(W-0.5,D-1.4,0.8);
 {const p=new THREE.PointLight(0x4d8bff,13,9,1.5);p.position.set(1.6,2.2,-1.6);world.add(p);}pool(1.7,-1.8,2.8,0x3d7fe0,0.35);
 [[-4.3,3.75],[-3,3.75],[3,3.75],[4.3,3.75]].forEach(([x,z])=>pool(x,z,0.7,0xffb04d,0.4));
 /* --- 꾸밈: 출입 게이트(스피드 게이트) · 얼굴 인식 키오스크 · 사원증 발급기 · 열쇠함 · 대기선 --- */
 [-1.95,-0.65,0.65,1.95].forEach(x=>{box(0.26,1.0,1.0,0xdfe3ec,x,0,0.9,{solid:true,round:0.05});box(0.28,0.03,1.02,glow(0x6aa7ff,1.3),x,1.0,0.9,{cast:false});
   box(0.27,0.18,0.3,0x1b1f2c,x,0.82,1.25,{cast:false});
   [-1,1].forEach(sd=>{if((x===-1.95&&sd<0)||(x===1.95&&sd>0))return;const f=new THREE.Mesh(new THREE.BoxGeometry(0.32,0.5,0.03),glassMat);f.position.set(x+sd*0.29,0.72,0.75);f.rotation.y=sd*1.2;f.renderOrder=2;world.add(f);});});
 {const t=canvasTex(256,64,(c,w,h)=>{c.fillStyle='#0d1830';c.fillRect(0,0,w,h);c.fillStyle='#7fb0ff';c.font='bold 30px "Noto Sans KR",sans-serif';c.fillText('사원증을 대 주세요',14,44);});
  [-1.95,-0.65,0.65,1.95].forEach(x=>plane(0.25,0.07,t,x,0.93,1.405,0));}
 {const y0=0.02;for(let x=-2.6;x<2.6;x+=0.36)box(0.2,0.005,0.05,0xffcc1f,x+0.1,y0,2.05,{cast:false});}
 /* 얼굴 인식 키오스크 */
 {const g=new THREE.Group();g.position.set(-3.3,0,0.2);g.rotation.y=0.5;world.add(g);cyl(0.05,0.05,1.25,0x3a3f4b,0,0,0,{parent:g});cyl(0.22,0.26,0.04,0x3a3f4b,0,0,0,{parent:g});
  box(0.5,0.68,0.05,0x1b1f2c,0,1.18,0,{parent:g,round:0.03});
  const t=canvasTex(160,220,(c,w,h)=>{c.fillStyle='#0b1428';c.fillRect(0,0,w,h);c.strokeStyle='#5ac8ff';c.lineWidth=5;c.beginPath();c.ellipse(80,98,46,58,0,0,7);c.stroke();
    c.lineWidth=4;[[22,26,1,1],[138,26,-1,1],[22,176,1,-1],[138,176,-1,-1]].forEach(([x,y,a,b])=>{c.beginPath();c.moveTo(x,y+b*24);c.lineTo(x,y);c.lineTo(x+a*24,y);c.stroke();});
    c.fillStyle='#5ac8ff';c.font='bold 22px "Noto Sans KR",sans-serif';c.fillText('얼굴 인식',30,206);});
  const sc=new THREE.Mesh(new THREE.PlaneGeometry(0.44,0.6),new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(1.4,1.4,1.5)}));sc.position.set(0,1.52,0.03);g.add(sc);
  const cam=new THREE.Mesh(new THREE.SphereGeometry(0.025,10,8),glow(0x5ac8ff,3));cam.position.set(0,1.88,0.03);g.add(cam);solid(-3.5,-3.1,0,0.4);}
 /* 사원증 발급 책상 */
 box(1.3,0.75,0.6,0xe6cfa3,-4.6,0,2.4,{solid:true,round:0.02});box(0.42,0.26,0.36,0xe9e6e1,-4.85,0.75,2.35,{round:0.04});box(0.3,0.02,0.04,0x1b1f2c,-4.85,0.88,2.54,{cast:false});
 for(let i=0;i<5;i++)box(0.16,0.006,0.1,i%2?0xf3f0ff:0xdfe9ff,-4.3,0.76+i*0.008,2.35,{cast:false});box(0.14,0.03,0.09,0x6aa7ff,-4.12,0.76,2.48,{cast:false});
 chair(-4.6,3.1,Math.PI,0x2d3a5a);
 /* 열쇠 보관함 (왼쪽 벽) */
 {const g=new THREE.Group();g.position.set(-W+0.2,1.25,-2.7);g.rotation.y=Math.PI/2;world.add(g);box(0.9,0.7,0.12,0x3a3f52,0,-0.35,0,{parent:g,round:0.02});
  for(let i=0;i<8;i++){const k=box(0.035,0.12,0.02,[0xffcf6a,0x6aa7ff,0xff8a7a,0x5ef2b0][i%4],-0.33+(i%4)*0.22,i<4?0.12:-0.16,0.08,{parent:g,cast:false});}
  box(0.86,0.03,0.04,glow(0x6aa7ff,2),0,0.33,0.07,{parent:g,cast:false});}
 /* 벽 포스터 · 대기 의자 · CCTV */
 wallSign(3.4,1.6,-D+0.17,0,1.1,0.8,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#e2553f';g.fillRect(0,0,w,84);g.fillStyle='#fff';g.font='bold 46px "Noto Sans KR",sans-serif';g.fillText('비밀번호 수칙',30,58);
   g.fillStyle='#2c2733';g.font='bold 30px "Noto Sans KR",sans-serif';['12자 이상, 길게','다른 사이트와 같게 X','메모·공유 금지'].forEach((t,i)=>g.fillText('· '+t,30,140+i*56));});
 box(1.5,0.42,0.48,0x2e4f9a,3.4,0,3.35,{solid:true,round:0.06,r:0.6});box(1.5,0.4,0.12,0x2e4f9a,3.4,0.42,3.55,{round:0.05,r:0.6});
 domeCam(-W+0.35,2.55,-D+0.35,Math.PI/4);domeCam(W-0.35,2.55,-D+0.35,-Math.PI/4);
 plant(5.4,-3.4,0.7);
 siren(-2.8,2.73,-D-0.05);
 r.spawn=[0,2.9,Math.PI];r.motes=[[-W,W,-D,D-1,0x7fb0ff]];}

/* ================= 서버실 (12 × 8, ADMIN 전용) ================= */
{const r=room('server',{name:'서버실',W:12,D:8,quest:'관리자만 들어와요 · 로그 수집기를 챙겨요',cam:{h:9.2,d:9.4},clampX:1.4,clampZ:0.5,mus:'bunker'});
 const W=6,D=4;shell(W,D,0x5ea2ff,{wall:0xdfe3ec});
 inlay(-W+0.3,W-0.3,-D+0.3,D-1.2,0x16203a);
 /* 바닥 타일 줄눈 + 찬 공기 통로 */
 for(let x=-W+1;x<W;x+=1)box(0.02,0.01,D*2-1.5,glow(0x2b5cc8,1.4),x,0.008,-0.35,{cast:false});
 [-4.6,-3.75,-2.9,2.9,3.75,4.6].forEach((x,i)=>rack(x,-3.45,0,i%2?1.75:1.95));
 rack(W-0.45,-1.7,-Math.PI/2);rack(W-0.45,-0.85,-Math.PI/2,1.6);
 /* 천장 케이블 트레이 */
 box(W*2-0.6,0.08,0.4,0x3a3f52,0,2.3,-3.0,{cast:false});for(let i=0;i<6;i++)box(0.03,0.04,0.38,[0xffb84d,0x5ef2b0,0x4da3ff][i%3],-4.5+i*1.8,2.38,-3.0,{cast:false});
 {const t=canvasTex(512,128,(g,w,h)=>{g.fillStyle='#121728';g.fillRect(0,0,w,h);g.drawImage(iconCanvas('server','#5ea2ff',112,false),8,8);
   g.fillStyle='#e9f1ff';g.font='50px Jua, sans-serif';g.fillText('서버실',132,64);g.fillStyle='#8fb6ff';g.font='bold 24px "Noto Sans KR", sans-serif';g.fillText('ADMIN · LV.3 전용',134,104);});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(2.0,0.5),new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(1.25,1.25,1.3)}));m.position.set(0,1.85,-D+0.17);world.add(m);}
 deskWithChair(-4.9,-0.6,Math.PI/2,1.2,1);
 pedestal(0,-1.6,1.0,0.8,0x5ea2ff);gearAt('log',0,-1.6,0.82);
 /* 관리자 콘솔 */
 box(1.2,0.9,0.6,0x2a2f3c,3.2,0,0.9,{solid:true,round:0.03});monitor(3.2,0.9,0.85,0,2,0.7);
 signSprite('관리자 전용 구역','최소 권한만 들어와요','#ff8a7a',0,2.4,-0.6,0.8);
 pool(0,-1.8,2.6,0x3d7fff,0.45);
 {const p=new THREE.PointLight(0x4d8bff,14,9,1.6);p.position.set(0,1.9,-1.8);world.add(p);}
 {const p=new THREE.PointLight(0x4d8bff,8,7,1.6);p.position.set(-4,2,-2.6);world.add(p);}
 /* --- 꾸밈: 가운데 랙 줄 · 통풍 바닥 · 배선반 · 냉각기 · 소화 설비 · UPS · 늘어진 케이블 · 깜빡이는 LED --- */
 const LED=[];
 [-2.6,-1.75,1.75,2.6].forEach((x,i)=>{rack(x,-1.2,0,i%2?1.6:1.75);for(let k=0;k<5;k++){const l=new THREE.Mesh(new THREE.PlaneGeometry(0.06,0.03),glow([0x5ef2b0,0x4da3ff,0xffb84d][(i+k)%3],3));l.position.set(x-0.2+k*0.1,0.35+k*0.24,-0.84);world.add(l);LED.push(l);}});
 const grille=canvasTex(128,128,(c,w,h)=>{c.fillStyle='#0d1830';c.fillRect(0,0,w,h);c.fillStyle='#3d7fff';for(let i=0;i<8;i++)for(let j=0;j<8;j++){c.beginPath();c.arc(8+i*16,8+j*16,4,0,7);c.fill();}});
 [-3.75,-1.9,0,1.9,3.75].forEach(x=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(0.9,0.9),new THREE.MeshBasicMaterial({map:grille,color:new THREE.Color(1.4,1.4,1.6),transparent:true,opacity:0.85}));m.rotation.x=-Math.PI/2;m.position.set(x,0.014,-2.35);world.add(m);});
 /* 찬 공기 입자 */
 {const n=40,pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=-4.5+Math.random()*9;pos[i*3+1]=Math.random()*1.6;pos[i*3+2]=-2.35+(Math.random()-0.5)*0.8;}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const pts=new THREE.Points(geo,new THREE.PointsMaterial({size:0.05,color:0x9fd0ff,transparent:true,opacity:0.6,depthWrite:false,blending:THREE.AdditiveBlending}));world.add(pts);
  r.tick.push(dt=>{for(let i=0;i<n;i++){let y=pos[i*3+1]+dt*0.5;if(y>1.8)y=0;pos[i*3+1]=y;}geo.attributes.position.needsUpdate=true;});}
 r.tick.push((dt,t)=>{LED.forEach((l,i)=>{l.visible=Math.sin(t*(3+i%5)+i*1.7)>-0.3;});});
 /* 배선반(뒤 벽 가운데) */
 wallSign(0,0.95,-D+0.17,0,2.6,0.9,(g,w,h)=>{g.fillStyle='#1b1f2c';g.fillRect(0,0,w,h);for(let r0=0;r0<4;r0++){g.fillStyle='#2a2f3c';g.fillRect(16,14+r0*42,w-32,32);
   for(let k=0;k<22;k++){g.fillStyle='#0b0d14';g.fillRect(26+k*21,22+r0*42,13,14);g.strokeStyle=['#ffcf6a','#4da3ff','#5ef2b0','#ff7a6a','#c9b8ff'][(k+r0)%5];g.lineWidth=3;g.beginPath();g.moveTo(32+k*21,36+r0*42);g.quadraticCurveTo(32+k*21+(k%3-1)*10,46+r0*42,34+k*21,56+r0*42);g.stroke();}}});
 /* 천장 트레이에서 랙으로 늘어진 케이블 */
 [-4.6,-3.75,-2.9,2.9,3.75,4.6].forEach((x,i)=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.4,8),mat([0x4da3ff,0xffb84d,0x5ef2b0][i%3],{r:0.6}));c.position.set(x,2.12,-3.1);world.add(c);});
 /* 항온항습기(냉각기) */
 {box(0.85,2.0,0.8,0xe9ecf2,-5.35,0,2.1,{solid:true,round:0.03});const t=canvasTex(128,256,(c,w,h)=>{c.fillStyle='#d7dbe4';c.fillRect(0,0,w,h);c.fillStyle='#9aa3b2';for(let i=0;i<14;i++)c.fillRect(14,70+i*12,w-28,5);
   c.fillStyle='#0d1830';c.fillRect(24,16,80,40);c.fillStyle='#5ac8ff';c.font='bold 22px monospace';c.fillText('18°C',34,44);});
  plane(0.62,1.6,t,-4.92,1.05,2.1,Math.PI/2,{lit:true});}
 /* 소화 설비 (가스 실린더) */
 [[5.15,2.3],[5.45,2.6],[5.15,2.9]].forEach(([x,z])=>{cyl(0.15,0.15,1.25,0xd9473a,x,0,z,{solid:true,r:0.5,m:0.3});cyl(0.05,0.07,0.14,0x8f97a5,x,1.25,z,{m:0.8});});
 wallSign(W-0.17,1.7,2.6,-Math.PI/2,0.9,0.5,(g,w,h)=>{g.fillStyle='#d9473a';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='bold 52px "Noto Sans KR",sans-serif';g.fillText('소화 설비',120,110);g.font='bold 30px "Noto Sans KR",sans-serif';g.fillText('가스 방출 시 대피',150,170);});
 /* UPS */
 box(0.7,1.25,0.6,0x2a2f3c,4.5,0,0.9,{solid:true,round:0.03,m:0.3,r:0.45});
 {const t=canvasTex(128,64,(c,w,h)=>{c.fillStyle='#0d1a14';c.fillRect(0,0,w,h);c.fillStyle='#5ef2b0';c.font='bold 26px monospace';c.fillText('UPS',10,30);c.font='bold 18px monospace';c.fillText('100%',10,54);});plane(0.3,0.15,t,4.5,1.0,1.205,0);}
 /* 출입 금지 표지 · CCTV */
 wallSign(-W+0.17,1.6,-2.3,Math.PI/2,0.9,0.6,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.strokeStyle='#d9473a';g.lineWidth=18;g.strokeRect(9,9,w-18,h-18);g.fillStyle='#d9473a';g.font='bold 56px "Noto Sans KR",sans-serif';g.fillText('관계자 외',125,140);g.fillText('출입 금지',125,215);});
 domeCam(-W+0.35,2.55,-D+0.35,Math.PI/4);domeCam(W-0.35,2.55,-D+0.35,-Math.PI/4);
 siren(3.0,2.73,-D-0.05);
 r.spawn=[0,2.9,Math.PI];r.motes=[[-W,W,-D,D-1,0x6aa7ff]];}

/* ================= 관제실 (12 × 8, 주황 · 문은 왼쪽 벽) ================= */
{const r=room('ctrl',{name:'관제실',W:12,D:8,quest:'접근 권한 정책 콘솔을 챙겨요',cam:{h:9.2,d:9.4},clampX:1.4,clampZ:0.5});
 const W=6,D=4;floorRect(-W-.2,W+.2,-D-.2,D+.2);
 wall(-W,-D,W,-D,2.6);wall(W,-D,W,D,2.3,{color:C.wallSide});
 wall(-W,-D,-W,-0.95,2.3,{color:C.wallSide});wall(-W,0.95,-W,D,2.3,{color:C.wallSide});
 wall(-W,D,W,D,0.95,{strips:[-3.5,0,3.5]});box(W*2-0.4,0.05,0.06,glow(0xffb85a,3),0,2.4,-D+0.2,{cast:false});
 door({id:'out',to:'lobby',name:'메인 로비',sub:'나가기',col:'#9fdcff',x:-W,z:0,face:'w'});
 inlay(-W+0.3,W-0.3,-D+0.3,D-1.2,0x2e2618);circuit(-W+0.3,W-0.3,-D+0.3,D-1.2,'#ffc04d',33,0.26);
 /* CCTV 모니터 벽 */
 {const g=new THREE.Group();g.position.set(0.6,0,-D+0.4);world.add(g);
  [-1.85,1.85].forEach(x=>box(0.08,1.85,0.08,0x2a2f44,x,0,0,{parent:g}));
  box(3.9,1.6,0.08,0x1b1f2c,0,0.5,0,{parent:g,round:0.02});
  const t=canvasTex(1024,448,(c,w,h)=>{c.fillStyle='#0b0f1a';c.fillRect(0,0,w,h);
    const cams=['인증실 CAM-1','보관실 CAM-2','서버실 CAM-3','라운지 CAM-4','복도 CAM-5'];
    for(let i=0;i<6;i++){const x=12+(i%3)*336,y=12+Math.floor(i/3)*214,cw=320,ch=200;
      if(i===5){c.fillStyle='#14203a';c.fillRect(x,y,cw,ch);c.strokeStyle='rgba(255,200,120,0.9)';c.lineWidth=3;c.strokeRect(x+14,y+14,cw-28,ch-28);
        [[x+14,y+90,x+180,y+90],[x+180,y+14,x+180,y+186],[x+180,y+120,x+306,y+120]].forEach(([a,b,d,e])=>{c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke();});
        c.fillStyle='#ffb85a';c.font='bold 22px sans-serif';c.fillText('LV.1',x+40,y+60);c.fillText('LV.2',x+210,y+70);c.fillText('LV.3',x+210,y+160);continue;}
      const gr=c.createLinearGradient(x,y,x,y+ch);gr.addColorStop(0,'#26324d');gr.addColorStop(1,'#141b2c');c.fillStyle=gr;c.fillRect(x,y,cw,ch);
      c.strokeStyle='rgba(140,170,220,0.35)';c.lineWidth=2;for(let k=0;k<5;k++){c.beginPath();c.moveTo(x+20+k*60,y+ch);c.lineTo(x+cw/2+(k-2)*20,y+70);c.stroke();}
      c.fillStyle='rgba(180,200,240,0.5)';c.fillRect(x+cw*0.35,y+90,40,70);c.fillRect(x+cw*0.6,y+80,30,80);
      c.fillStyle='#ff5a4a';c.beginPath();c.arc(x+20,y+20,6,0,7);c.fill();c.fillStyle='#e9f1ff';c.font='bold 18px sans-serif';c.fillText('● REC  '+cams[i],x+32,y+26);}});
  const scr=new THREE.Mesh(new THREE.PlaneGeometry(3.75,1.5),new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(1.5,1.5,1.55)}));scr.position.set(0,1.28,0.045);g.add(scr);
  solid(0.6-1.95,0.6+1.95,-D+0.3,-D+0.5);}
 deskWithChair(W-0.9,0.4,-Math.PI/2,1.6,2);
 box(4.2,0.06,0.8,0x3a4152,0.6,0.72,-1.9,{solid:true,round:0.02,m:0.3,r:0.4});[-1.4,0.6,2.6].forEach((x,i)=>{monitor(x,0.78,-2.1,0,i,0.6);chair(x,-1.25,0,0x3a4466);});
 pedestal(0.6,0.8,1.15,0.8,C.access);gearAt('acl',0.6,0.8,0.82);
 /* 권한 단계 안내판 (왼쪽 벽 뒤쪽) */
 board(-W+0.18,1.75,-2.5,Math.PI/2,1.5,1.0,(g,w,h)=>{g.fillStyle='#fff6e6';g.fillRect(0,0,w,h);g.fillStyle='#e08a1e';g.fillRect(0,0,w,70);g.fillStyle='#fff';g.font='bold 38px "Noto Sans KR",sans-serif';g.fillText('최소 권한 원칙',22,50);
   g.fillStyle='#3b2a14';g.font='bold 28px "Noto Sans KR",sans-serif';[['LV.1','인턴 · 사무 공간'],['LV.2','개발 · 보관실'],['LV.3','관리자 · 서버실']].forEach(([a,b],i)=>{g.fillStyle=['#7fb0ff','#ffb85a','#ff7a6a'][i];rr(g,24,100+i*62,78,40,10);g.fill();g.fillStyle='#fff';g.fillText(a,32,130+i*62);g.fillStyle='#3b2a14';g.fillText(b,116,130+i*62);});});
 signSprite('접근 제어','누가 어디까지 갈 수 있나','#ffb85a',0.6,2.3,0.2,0.8);
 plant(W-0.5,-D+0.5,0.85);plant(W-0.5,D-0.8,0.8);
 pool(0.6,0.6,2.6,0xffb04d,0.22);{const p=new THREE.PointLight(0xffb066,6,8,1.6);p.position.set(0.6,2.0,0.4);world.add(p);}
 [[-W+0.3,-0.95],[-W+0.3,0.95]].forEach(([x,z])=>pool(x+0.2,z,0.7,0xffb04d,0.45));
 siren(-3.2,2.73,-D-0.05);
 r.spawn=[-W+1.1,0,Math.PI/2];r.motes=[[-W,W,-D,D-1,0xffc27a]];}

/* ================= 지하 벙커 (16 × 11) ================= */
{const r=room('bunker',{name:'지하 벙커',W:16,D:11,quest:'회사 망과 분리된 지하 비상 관제실이에요',cam:{h:11.6,d:11.2},clampX:2.6,clampZ:1.0,mus:'bunker'});
 const W=8,D=5.5,BC={wall:0x7c818d,side:0x6d727e};
 const concTex=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#5b606d';g.fillRect(0,0,w,h);
   for(let i=0;i<3200;i++){const v=70+Math.random()*50;g.fillStyle=`rgba(${v},${v+4},${v+12},0.22)`;g.fillRect(Math.random()*w,Math.random()*h,2,2);}
   g.strokeStyle='rgba(28,30,38,.5)';g.lineWidth=3;for(let i=0;i<=2;i++){g.beginPath();g.moveTo(i*256,0);g.lineTo(i*256,h);g.stroke();g.beginPath();g.moveTo(0,i*256);g.lineTo(w,i*256);g.stroke();}});
 concTex.wrapS=concTex.wrapT=THREE.RepeatWrapping;
 floorRect(-W-.2,W+.2,-D-.2,D+.2,new THREE.MeshStandardMaterial({map:concTex,roughness:0.78,metalness:0.06}));
 wall(-W,-D,W,-D,2.6,{color:BC.wall});wall(W,-D,W,D,2.3,{color:BC.side});
 wall(-W,-D,-W,0.1,2.3,{color:BC.side});wall(-W,1.9,-W,D,2.3,{color:BC.side});
 wall(-W,D,W,D,0.9,{color:BC.wall,strips:[-4,0,4]});
 door({id:'up',to:'lobby',name:'계단',sub:'1층 로비로',col:'#b39cff',x:-W,z:1.0,face:'w'});
 /* 계단실: 서쪽 문 밖으로 1층까지 올라가는 계단 */
 {const sx=-W-0.15;for(let i=0;i<8;i++){const h=0.22*(i+1);box(0.4,h,1.62,i%2?0x7b808b:0x6c717c,sx-0.2-i*0.4,0,1.0,{round:0.01,solid:false});box(0.4,0.03,1.62,0xffcc1f,sx-0.2-i*0.4,h,1.0+0.0,{cast:false,solid:false});}
  wall(-W,0.12,-W-3.6,0.12,2.9,{color:BC.side,solid:false});wall(-W,1.88,-W-3.6,1.88,0.5,{color:BC.side,solid:false});wall(-W-3.6,0.12,-W-3.6,1.88,2.9,{color:BC.wall,solid:false});
  box(0.06,0.06,1.5,glow(0xb39cff,2.4),-W-3.45,2.2,1.0,{cast:false,solid:false});
  {const p=new THREE.PointLight(0xb39cff,6,5,1.6);p.position.set(-W-1.8,2.6,1.0);world.add(p);}}
 [[2.35,0.09,0x8a6a3a],[2.15,0.06,0x4d6e8a],[2.0,0.05,0x8a3a3a]].forEach(([y,rr0,c],i)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(rr0,rr0,W*2,12),mat(c,{r:0.5,m:0.5}));m.rotation.z=Math.PI/2;m.position.set(0,y,-D+0.32+i*0.06);world.add(m);});
 const stripeTex=canvasTex(256,32,(g,w,h)=>{for(let i=-2;i<20;i++){g.fillStyle=i%2?'#1d1d1d':'#ffcc1f';g.beginPath();g.moveTo(i*16,0);g.lineTo(i*16+16,0);g.lineTo(i*16,h);g.lineTo(i*16-16,h);g.fill();}});
 stripeTex.wrapS=THREE.RepeatWrapping;
 const stripe=(x0,x1,z)=>{const t=stripeTex.clone();t.needsUpdate=true;t.repeat.set((x1-x0)/1.6,1);const m=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,0.18),new THREE.MeshStandardMaterial({map:t,roughness:0.7}));m.rotation.x=-Math.PI/2;m.position.set((x0+x1)/2,0.02,z);world.add(m);};
 /* 뒤 왼쪽: 서버 케이지 */
 const fenceTex=canvasTex(128,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='rgba(190,205,220,0.85)';g.lineWidth=3;for(let i=-8;i<16;i++){g.beginPath();g.moveTo(i*16,0);g.lineTo(i*16+h,h);g.stroke();g.beginPath();g.moveTo(i*16+h,0);g.lineTo(i*16,h);g.stroke();}});
 fenceTex.wrapS=fenceTex.wrapT=THREE.RepeatWrapping;
 const fence=(x0,z0,x1,z1,h=2.0)=>{const horiz=Math.abs(z1-z0)<1e-6,len=Math.hypot(x1-x0,z1-z0);const t=fenceTex.clone();t.needsUpdate=true;t.repeat.set(len/0.6,h/0.6);
   const m=new THREE.Mesh(new THREE.PlaneGeometry(len,h),new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:0.3,side:THREE.DoubleSide,roughness:0.5,metalness:0.6}));
   m.position.set((x0+x1)/2,h/2,(z0+z1)/2);m.rotation.y=horiz?0:Math.PI/2;world.add(m);
   box(horiz?len:0.06,0.06,horiz?0.06:len,0x9aa3b2,(x0+x1)/2,h,(z0+z1)/2,{cast:false});
   solid(Math.min(x0,x1)-(horiz?0:0.05),Math.max(x0,x1)+(horiz?0:0.05),Math.min(z0,z1)-(horiz?0.05:0),Math.max(z0,z1)+(horiz?0.05:0));};
 inlay(-W+0.3,-3.3,-D+0.3,-2.3,0x1c2c33);circuit(-W+0.3,-3.3,-D+0.3,-2.3,'#3fe0e8',21,0.45);
 fence(-W,-2.1,-5.0,-2.1);fence(-3.6,-2.1,-3.1,-2.1);fence(-3.1,-D,-3.1,-2.1);
 [-5.0,-3.6].forEach(x=>{box(0.12,2.1,0.12,0x2f8f95,x,0,-2.1,{solid:true});box(0.14,0.04,0.14,glow(0x3fe0e8,2.4),x,2.08,-2.1,{cast:false});});
 [-7.4,-6.55,-5.7,-4.85,-4.0].forEach((x,i)=>rack(x,-5.0,0,i%2?1.75:1.95));
 box(0.7,1.25,0.8,0x2a2f3c,-7.45,0,-3.4,{solid:true,round:0.03,m:0.3,r:0.45});
 {const p=new THREE.PointLight(0x3fd8ff,9,8,1.6);p.position.set(-5.6,2.0,-3.6);world.add(p);}pool(-5.6,-3.6,2.2,0x3fe0e8,0.32);
 /* 뒤 가운데: 관제석 + 상황판 */
 {const g=new THREE.Group();g.position.set(0,0,-D+0.25);world.add(g);box(5.0,1.7,0.12,0x15181f,0,0.65,0,{parent:g,round:0.03});
  const t=canvasTex(1024,340,(c,w,h)=>{c.fillStyle='#0a1020';c.fillRect(0,0,w,h);c.fillStyle='#5a8bff';c.font='bold 40px "Noto Sans KR",sans-serif';c.fillText('지하 비상 관제실 · DAY 0',36,62);
    [['방화벽',0.92,'#5ef2b0'],['서버',0.78,'#5ef2b0'],['출입 통제',0.55,'#ffb84d'],['외부 망',0.12,'#ff6a5a']].forEach(([n,v,col],i)=>{const y=110+i*54;c.fillStyle='#c9d6ff';c.font='bold 28px "Noto Sans KR",sans-serif';c.fillText(n,40,y+26);
      c.fillStyle='#1c2540';c.fillRect(220,y,720,32);c.fillStyle=col;c.fillRect(220,y,720*v,32);});});
  const scr=new THREE.Mesh(new THREE.PlaneGeometry(4.8,1.55),new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(1.45,1.45,1.5)}));scr.position.set(0,1.5,0.07);g.add(scr);solid(-2.5,2.5,-D+0.1,-D+0.4);}
 inlay(-2.6,2.6,-D+0.6,-2.6,0x1b2740);
 box(4.4,0.06,0.9,0x3a4152,0,0.72,-3.75,{solid:true,round:0.02,m:0.3,r:0.4});[-2.1,2.1].forEach(x=>box(0.12,0.72,0.8,0x2a2f3c,x,0,-3.75));
 [-1.4,0,1.4].forEach((x,i)=>{monitor(x,0.78,-4.0,0,i,0.66);keyboard(x,0.78,-3.55,0);chair(x,-2.95,0,0x3a4466);});
 pool(0,-3.4,3.0,0x5a8bff,0.35);{const p=new THREE.PointLight(0x6a9bff,12,9,1.5);p.position.set(0,2.1,-3.2);world.add(p);}
 /* 뒤 오른쪽: 자료 금고 + 격리 분석 PC */
 inlay(3.3,W-0.3,-D+0.3,-2.3,0x2e2a1d);circuit(3.3,W-0.3,-D+0.3,-2.3,'#ffc04d',33,0.4);
 wall(3.1,-D,3.1,-2.4,2.2,{color:BC.side});
 {const g=new THREE.Group();g.position.set(5.0,0,-D+0.25);world.add(g);box(2.2,2.2,0.1,0x5c616c,0,0,-0.05,{parent:g});
  const dr=new THREE.Mesh(new THREE.CylinderGeometry(0.85,0.85,0.2,40),mat(0x8a8f99,{m:0.8,r:0.3}));dr.rotation.x=Math.PI/2;dr.position.set(0,1.1,0.08);g.add(dr);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.2,0.12,20),mat(0xc9b06a,{m:0.9,r:0.25}));hub.rotation.x=Math.PI/2;hub.position.set(0,1.1,0.22);g.add(hub);
  for(let k=0;k<3;k++){const sp=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.56,0.06),mat(0xc9b06a,{m:0.9,r:0.25}));sp.position.set(0,1.1,0.26);sp.rotation.z=k*Math.PI/3;g.add(sp);}
  solid(3.9,6.1,-D,-D+0.4);}
 shelf(7.3,-3.2,-Math.PI/2,1.4,1.8,true,0x8c8f96);
 deskWithChair(4.6,-3.0,0,1.4,1);
 /* 격리 책상: 테두리가 빛나요 (검사용 PC 자리) */
 {const gm=new THREE.MeshBasicMaterial({color:new THREE.Color(0xff9a5a).multiplyScalar(3),transparent:true,opacity:0.9,depthWrite:false});
  const edge=(w,d,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,0.03,d),gm);m.position.set(x,y,z);world.add(m);};
  [[1.44,0.035,4.6,0.785,-3.38],[1.44,0.035,4.6,0.785,-2.62],[0.035,0.79,3.88,0.785,-3.0],[0.035,0.79,5.32,0.785,-3.0]].forEach(a=>edge(...a));
  [[1.9,0.04,4.6,0.02,-3.55],[1.9,0.04,4.6,0.02,-1.95],[0.04,1.64,3.65,0.02,-2.75],[0.04,1.64,5.55,0.02,-2.75]].forEach(a=>edge(...a));
  r.tick.push((dt,t)=>{gm.opacity=0.55+0.4*Math.pow(0.5+0.5*Math.sin(t*2.6),2);});}
 {const t=canvasTex(256,64,(c,w,h)=>{c.fillStyle='#2a0f12';c.fillRect(0,0,w,h);c.fillStyle='#ff8f6b';c.font='bold 26px "Noto Sans KR",sans-serif';c.fillText('격리 · 인터넷 없음',14,42);});plane(1.0,0.25,t,4.6,1.55,-3.45,0);}
 pool(5.2,-3.4,2.4,0xffb04d,0.3);{const p=new THREE.PointLight(0xffb066,9,8,1.6);p.position.set(5.2,2.0,-3.4);world.add(p);}
 /* 가운데: 회의 테이블 + 증거판 */
 {const top=new THREE.Mesh(new THREE.CylinderGeometry(1,1,0.07,40),mat(0x7a5a3e,{r:0.55}));top.scale.set(1.5,1,0.8);top.position.set(0,0.72,0.9);top.castShadow=top.receiveShadow=true;world.add(top);
  cyl(0.18,0.32,0.72,0x3a3f4b,0,0,0.9);solid(-1.45,1.45,0.15,1.65);
  [[-1.0,0.0,0],[1.0,0.0,0],[-1.0,1.8,Math.PI],[1.0,1.8,Math.PI]].forEach(([x,z,rot])=>chair(x,z,rot,0x5a4a6e));
  /* 증거판: 탁자 왼쪽, 탁자를 보도록 비스듬히 (캐릭터를 덜 가려요) */
  const EB=board(-2.6,1.85,0.9,1.15,2.1,0.95,(g,w,h)=>{g.fillStyle='#e9e2d0';g.fillRect(0,0,w,h);
    const notes=[['#ffe58a',30,30,'T.로이?'],['#a8e6ff',190,40,'피싱 메일'],['#ffc2d1',340,30,'딥페이크'],['#c9f2b5',90,150,'USB'],['#ffe58a',260,150,'랜섬웨어']];
    g.strokeStyle='#c0392b';g.lineWidth=3;g.beginPath();g.moveTo(80,60);g.lineTo(240,70);g.lineTo(390,60);g.moveTo(240,70);g.lineTo(140,180);g.lineTo(310,180);g.stroke();
    notes.forEach(([c,x,y,t])=>{g.fillStyle=c;g.fillRect(x,y,120,70);g.fillStyle='#2c2733';g.font='bold 22px "Noto Sans KR",sans-serif';g.fillText(t,x+10,y+42);g.fillStyle='#c0392b';g.beginPath();g.arc(x+60,y+6,6,0,7);g.fill();});});
  [-0.95,0.95].forEach(x=>box(0.06,1.3,0.06,0x3a3f4b,x,-1.85,-0.02,{parent:EB}));
  [[-2.95,1.75],[-2.6,0.9],[-2.2,0.05]].forEach(([x,z])=>solid(x-0.22,x+0.22,z-0.22,z+0.22));
  pool(0,0.9,2.6,0xffe3b0,0.2);const p=new THREE.PointLight(0xffe0b8,8,9,1.4);p.position.set(0,2.4,0.9);world.add(p);}
 /* 앞 왼쪽: 계단(장식) */
 {box(1.1,0.6,0.8,0x5b6b45,-7.3,0,4.75,{solid:true,round:0.03});box(1.1,0.05,0.8,0x3e4a2e,-7.3,0.6,4.75,{cast:false});
  box(0.9,0.5,0.7,0x6b5a3a,-7.35,0.65,4.75,{round:0.03});box(0.8,0.55,0.75,0x5b6b45,-7.3,0,3.75,{solid:true,round:0.03});
  box(0.5,0.42,0.45,0x8a3a3a,-6.6,0,4.85,{solid:true,round:0.04});box(0.3,0.06,0.2,0xf4efe6,-6.6,0.42,4.85,{cast:false});
  stripe(-7.9,-6.3,5.25);{const p=new THREE.PointLight(0xb39cff,5,6,1.6);p.position.set(-6.6,2.4,2.0);world.add(p);}}
 /* 앞 오른쪽: 휴게실 */
 /* 가로로 넓힌 휴게실: 왼쪽 위 커피 · 가운데 아래 소파 · 오른쪽 침상 */
 inlay(1.4,W-0.3,2.4,D-0.3,0x3b3024);
 wall(4.8,2.2,W,2.2,0.95,{color:BC.wall,strips:[6.4]});
 /* 쉴 수 있는 물건: 물건 바깥 테두리가 은은한 노란빛 (그날 쓰면 흐려져요) */
 const OUT={};const outline=(id,ms)=>{const m=new THREE.MeshBasicMaterial({color:new THREE.Color(0xffd23f).multiplyScalar(1.6),side:THREE.BackSide,transparent:true,depthWrite:false});OUT[id]=m;
   for(const o of ms){o.geometry.computeBoundingBox();const sz=new THREE.Vector3();o.geometry.boundingBox.getSize(sz);const t=0.035;
     const h=new THREE.Mesh(o.geometry,m);h.position.copy(o.position);h.rotation.copy(o.rotation);h.scale.set((sz.x+2*t)/sz.x,(sz.y+2*t)/sz.y,(sz.z+2*t)/sz.z);h.renderOrder=1;o.parent.add(h);}};
 {const ms=[],B=(...a)=>{const m=box(...a);ms.push(m);return m;},x=7.0,z=3.4;
  B(2.0,0.08,0.95,0x5a5f6b,x,0.4,z,{solid:true});B(1.9,0.14,0.85,0xd9d2c4,x,0.48,z,{round:0.05});
  B(2.0,0.08,0.95,0x5a5f6b,x,1.45,z);B(1.9,0.14,0.85,0xd9d2c4,x,1.53,z,{round:0.05});
  [[-0.97,-0.44],[0.97,-0.44],[-0.97,0.44],[0.97,0.44]].forEach(([dx,dz])=>B(0.06,1.75,0.06,0x3a3f4b,x+dx,0,z+dz));B(0.45,0.12,0.35,0xf2efe8,x+0.65,0.62,z,{round:0.05});
  outline('bunk',ms);}
 outline('sofa',[box(2.0,0.42,0.8,0x6a4a8a,3.9,0,4.15,{solid:true,round:0.08,r:0.55}),box(2.0,0.5,0.25,0x6a4a8a,3.9,0.42,4.45,{round:0.1,r:0.55})]);
 /* 커피 테이블: 벙커 오른쪽 벽 가운데 */
 outline('coffee',[box(0.6,0.9,1.2,0xd9d2c4,7.5,0,0.2,{solid:true,round:0.02}),box(0.3,0.38,0.28,0x23262f,7.6,0.9,0.0,{round:0.03}),cyl(0.05,0.045,0.12,0xf4efe6,7.5,0.9,0.5)]);
 {const p=new THREE.PointLight(0xffd9a0,4,4,1.6);p.position.set(7.0,1.9,0.2);world.add(p);}
 signSprite('휴게실','교대로 쉬어요','#e7a868',4.4,2.15,2.5,0.75);
 r.tick.push((dt,t)=>{const k=0.35+0.3*Math.pow(0.5+0.5*Math.sin(t*2.4),2);for(const id in OUT)OUT[id].opacity=RESTED[id]?0.06:k;});
 [-6.0,-2.0,2.0,6.0].forEach(x=>pool(x,D-0.25,0.7,0xffb04d,0.35));
 stripe(-2.5,2.5,2.2);
 siren(-2.6,2.73,-D-0.05);siren(2.6,2.73,-D-0.05);
 r.spawn=[-W+1.1,1.0,Math.PI/2];
 r.motes=[[-W,W,-D,D,0xa9b6d6]];}

/* 떠다니는 빛 입자 (PC판 motes) */
const moteTex=canvasTex(64,64,(g)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.3,'rgba(255,255,255,0.6)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);});
for(const r of Object.values(ROOMS)){const zones=r.motes,n=140,pos=new Float32Array(n*3),col=new Float32Array(n*3),seed=new Float32Array(n);
  for(let i=0;i<n;i++){const zn=zones[i%zones.length],c=new THREE.Color(zn[4]);pos[i*3]=zn[0]+Math.random()*(zn[1]-zn[0]);pos[i*3+1]=Math.random()*2.6;pos[i*3+2]=zn[2]+Math.random()*(zn[3]-zn[2]);
    const k=1.6*(0.5+Math.random()*0.6);col[i*3]=c.r*k;col[i*3+1]=c.g*k;col[i*3+2]=c.b*k;seed[i]=Math.random()*10;}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  r.g.add(new THREE.Points(geo,new THREE.PointsMaterial({size:0.07,map:moteTex,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})));
  r.mote={geo,pos,seed,n};}

/* ================= 캐릭터 (PC판 모델 · 애니메이션) ================= */
const PEOPLE={
  juho:{ck:'boan',name:CAST.boan.call,file:'models/juho.json',tex:'models/juho_base.jpg',speed:3.0,walkSpeed:1.3,runTs:1.08,walkTs:1.6,admin:false},
  harin:{ck:'chaerin',name:CAST.chaerin.call,file:'models/harin.json',tex:'models/harin_base.jpg',speed:2.7,walkSpeed:1.25,runTs:1.0,walkTs:1.55,admin:true}};
const loader=new GLTFLoader(),texLoader=new THREE.TextureLoader();
const prog={juho:0,harin:0};
async function loadModel(key){const glb=await fetchGLB(PEOPLE[key].file,f=>{prog[key]=f;$('loadBar').style.width=((prog.juho+prog.harin)/2*100)+'%';});
  const base=new URL(PEOPLE[key].file,location.href).href.replace(/[^/]*$/,'');return new Promise((r,j)=>loader.parse(glb,base,r,j));}
const ONCE=new Set(['no','button','victory']);
function makeChar(key,gltf){
  const root=new THREE.Group(),bob=new THREE.Group();root.add(bob);const m=gltf.scene;
  const tex=texLoader.load(PEOPLE[key].tex);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  const skin=new THREE.MeshStandardMaterial({map:tex,roughness:0.85,metalness:0});
  m.traverse(o=>{if(o.isMesh){o.material=skin;o.castShadow=true;o.receiveShadow=false;o.frustumCulled=false;}});
  m.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(m);m.scale.multiplyScalar(1.32/Math.max(0.01,bb.max.y-bb.min.y));bob.add(m);
  const ring=new THREE.Mesh(new THREE.RingGeometry(0.34,0.42,40),new THREE.MeshBasicMaterial({color:new THREE.Color(0xffd75e).multiplyScalar(0.95),transparent:true,opacity:0.9,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.position.y=0.02;root.add(ring);scene.add(root);
  const mixer=new THREE.AnimationMixer(m),acts={};
  for(const c of gltf.animations){const a=mixer.clipAction(c);if(ONCE.has(c.name)){a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;}acts[c.name]=a;}
  const Bn=n=>m.getObjectByName('mixamorig'+n);
  const ch={key,root,ring,model:m,bones:{spine:Bn('Spine1')||Bn('Spine'),spine2:Bn('Spine2'),L:[Bn('LeftArm'),Bn('LeftForeArm'),Bn('LeftHand')],R:[Bn('RightArm'),Bn('RightForeArm'),Bn('RightHand')]},
    reach:null,heading:0,moving:0,info:PEOPLE[key],mixer,acts,cur:null,busy:0,gait:'run',room:'lobby'};
  play(ch,'idle',0);mixer.update(Math.random()*2);return ch;}
function play(ch,name,fade=0.25,ts=1){const a=ch.acts[name];if(!a)return false;
  if(ch.cur===name&&!ONCE.has(name)){a.timeScale=ts;return true;}
  const prev=ch.cur&&ch.acts[ch.cur];a.reset();a.enabled=true;a.timeScale=ts;a.setEffectiveWeight(1);a.play();
  if(prev&&prev!==a)prev.crossFadeTo(a,fade,false);ch.cur=name;return true;}
function faceTo(ch,x,z){const p=ch.root.position;ch.heading=Math.atan2(x-p.x,z-p.z);ch.root.rotation.y=ch.heading;}
/* 책상 높이 물건 집기: 몸을 숙이고 팔을 뻗음 (PC판 그대로) */
const _v1=new THREE.Vector3(),_v2=new THREE.Vector3(),_v3=new THREE.Vector3(),_q1=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_q3=new THREE.Quaternion(),_I=new THREE.Quaternion();
function rotWorld(bone,dq){bone.getWorldQuaternion(_q2);bone.parent.getWorldQuaternion(_q3);bone.quaternion.copy(_q3.invert().multiply(dq.clone().multiply(_q2)));bone.updateMatrixWorld(true);}
function aimBone(bone,tip,target,w){bone.getWorldPosition(_v1);tip.getWorldPosition(_v2);_v2.sub(_v1).normalize();_v3.copy(target).sub(_v1).normalize();_q1.setFromUnitVectors(_v2,_v3);rotWorld(bone,_I.clone().slerp(_q1,w));}
function applyReach(ch,target,w){const b=ch.bones;if(!b.spine)return;ch.root.updateMatrixWorld(true);
  const right=_v1.set(1,0,0).applyQuaternion(ch.root.quaternion).clone();
  rotWorld(b.spine,new THREE.Quaternion().setFromAxisAngle(right,0.2*w));if(b.spine2)rotWorld(b.spine2,new THREE.Quaternion().setFromAxisAngle(right,0.08*w));
  for(const [k,sx] of [['L',1],['R',-1]]){const [a,f,h]=b[k];if(!a||!f||!h)continue;const tgt=target.clone().add(new THREE.Vector3(sx*0.13,0,0).applyQuaternion(ch.root.quaternion));aimBone(a,h,tgt,w);aimBone(f,h,tgt,w*0.7);}}
function startReach(ch,it,onPeak){const p=ch.root.position,dx=p.x-it.x,dz=p.z-it.z,l=Math.hypot(dx,dz)||1;
  const stand=new THREE.Vector3(it.x+dx/l*0.85,0,it.z+dz/l*0.85);const from=p.clone();const to=blocked(stand.x,stand.z,ch)?from:stand;
  ch.reach={t:0,dur:1.15,from,to,target:new THREE.Vector3(it.x+dx/l*0.2,it.y+0.05,it.z+dz/l*0.2),onPeak,peaked:false,it};play(ch,'idle',0.15);ch.busy=1.15;ch.moving=0;faceTo(ch,it.x,it.z);}
function updateReach(ch,dt){const r=ch.reach;if(!r)return;r.t+=dt;const u=Math.min(1,r.t/r.dur);
  const k=Math.min(1,r.t/0.25);ch.root.position.x=r.from.x+(r.to.x-r.from.x)*k;ch.root.position.z=r.from.z+(r.to.z-r.from.z)*k;faceTo(ch,r.it.x,r.it.z);
  const e=x=>x*x*(3-2*x);const w=u<0.35?e(u/0.35):u>0.7?e((1-u)/0.3):1;applyReach(ch,r.target,w);
  if(!r.peaked&&u>=0.5){r.peaked=true;r.onPeak&&r.onPeak();}if(u>=1)ch.reach=null;}
function animateChar(ch,dt){ch.busy=Math.max(0,ch.busy-dt);
  if(ch.busy<=0){const want=ch.moving>0.3?(ch.gait==='run'?'run':'walk'):'idle';play(ch,want,0.22,want==='run'?ch.info.runTs:want==='walk'?ch.info.walkTs:1);}
  if(ch.root.visible)ch.mixer.update(dt);updateReach(ch,dt);}

/* ================= 충돌 ================= */
const R=0.3;
function blocked(x,z,self){const r=ROOMS[self.room];
  if(Math.abs(x)>r.W/2-R||Math.abs(z)>r.D/2-R)return true;
  for(const c of r.coll)if(x>c.x0-R&&x<c.x1+R&&z>c.z0-R&&z<c.z1+R)return true;
  const o=self===chars.juho?chars.harin:chars.juho;if(o&&o.room===self.room&&Math.hypot(x-o.root.position.x,z-o.root.position.z)<0.62)return true;
  for(const k in NPCS){const n=NPCS[k];if(!n.r||n.room!==self.room||!n.root.visible)continue;const q=n.root.position,dn=Math.hypot(x-q.x,z-q.z);if(dn<n.r+R&&dn<Math.hypot(self.root.position.x-q.x,self.root.position.z-q.z))return true;}
  return false;}

/* ================= 입력: 소환 조이스틱 + 키보드(시험용) ================= */
const joy={on:false,id:null,ox:0,oy:0,dx:0,dy:0},MAXR=50;
const zone=$('joyZone'),jEl=$('joy'),kn=$('knob');
zone.addEventListener('pointerdown',e=>{if(joy.on)return;joy.on=true;joy.id=e.pointerId;joy.ox=e.clientX;joy.oy=e.clientY;joy.dx=joy.dy=0;
  jEl.style.left=e.clientX+'px';jEl.style.top=e.clientY+'px';jEl.classList.add('on');kn.style.transform='';zone.setPointerCapture(e.pointerId);$('joyHint').style.opacity=0;});
zone.addEventListener('pointermove',e=>{if(!joy.on||e.pointerId!==joy.id)return;let dx=e.clientX-joy.ox,dy=e.clientY-joy.oy;const l=Math.hypot(dx,dy);
  if(l>MAXR){dx*=MAXR/l;dy*=MAXR/l;}joy.dx=dx/MAXR;joy.dy=dy/MAXR;kn.style.transform=`translate(${dx}px,${dy}px)`;});
const joyEnd=e=>{if(e.pointerId!==joy.id)return;joy.on=false;joy.id=null;joy.dx=joy.dy=0;jEl.classList.remove('on');};
zone.addEventListener('pointerup',joyEnd);zone.addEventListener('pointercancel',joyEnd);
const keys={};addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space'){e.preventDefault();$('act').click();}if(e.code==='ControlLeft'||e.code==='ControlRight')$('swap').click();});addEventListener('keyup',e=>keys[e.code]=false);

/* ================= 소리 (PC판 효과음·배경음 그대로) =================
   휴대폰은 화면을 한 번 만져야 소리를 켤 수 있어서 첫 터치 때 깨움 */
let audioOn=false;
/* 휴대폰 브라우저는 '손을 뗀 순간(touchend·click)'에만 소리를 허락함 → 그때 재생 장치를 깨우고 무음 한 조각을 재생해 잠금을 풂 */
function wakeAudio(){const a=sound.ctx();if(!a)return;
  if(a.state!=='running'){try{a.resume();}catch(e){}try{const b=a.createBuffer(1,1,22050),s=a.createBufferSource();s.buffer=b;s.connect(a.destination);s.start(0);}catch(e){}}
  if(a.state==='running')audioOn=true;else a.onstatechange=()=>{if(a.state==='running')audioOn=true;};}
['touchend','pointerup','click','keydown'].forEach(ev=>document.addEventListener(ev,wakeAudio,{capture:true,passive:true}));
function musicNow(){return (running&&left>0)||alarm?'prep':(cur&&cur.mus)||'office';}
let lastMus=null;
/* ================= 상태 ================= */
const chars={};let player=null,partner=null,cur=null,fading=false,near=null,nearGear=null;
const BAG=[];let paused=false;let left=60,running=false,started=false;const tEl=$('timer');
function startTimer(){if(running)return;running=true;tEl.classList.add('on');}
function remaining(id){return ROOMS[id]?ROOMS[id].gear.filter(g=>!g.taken).length:0;}
function refreshBadges(){for(const r of Object.values(ROOMS))for(const d of r.doors)if(d.badge)d.badge.userData.set(d.to?remaining(d.to):d.gear||0);}
function showRoom(id){for(const r of Object.values(ROOMS))r.g.visible=r.id===id;cur=ROOMS[id];
  for(const k in chars)chars[k].root.visible=chars[k].room===id;
  if(phase==='prep'){$('roomName').textContent=cur.name;$('quest').innerHTML='<b>할 일</b> '+cur.quest;}else{$('roomName').textContent=(id==='lobby'?'1층 사무실':cur.name)+' · '+DAYN+'일차';setQuest();}camSnap=true;refreshBadges();}
function placeAt(ch,id,from){ch.room=id;const r=ROOMS[id];const back=from&&r.doors.find(d=>d.to===from);
  if(back){ch.root.position.set(back.px,0,back.pz);ch.heading=back.face==='n'?0:back.face==='s'?Math.PI:back.face==='e'?-Math.PI/2:Math.PI/2;}
  else{ch.root.position.set(r.spawn[0],0,r.spawn[1]);ch.heading=r.spawn[2];}ch.root.rotation.y=ch.heading;}
function fadeDo(fn,after){fading=true;$('fade').classList.add('on');setTimeout(()=>{fn();setTimeout(()=>{$('fade').classList.remove('on');fading=false;after&&after();},90);},260);}
function go(id){const from=player.room;sound.play('door');fadeDo(()=>{placeAt(player,id,from);showRoom(id);},()=>toast(phase==='prep'?cur.name+' · '+cur.quest:(id==='lobby'?'1층 사무실':cur.name)));}

/* ================= 버튼 ================= */
$('act').onclick=()=>{if(!player||fading||player.busy>0||!started)return;if(navigator.vibrate)navigator.vibrate(10);
  if(phase==='day'&&nearRest&&!nearNPC){return doRest(nearRest);}
  if(phase==='day'&&nearNPC){const n=nearNPC,ev=D.events.find(e=>e.npc===n.key&&!e.auto&&evReady(e));
    if(ev)return runEvent(ev);
    if(n.key==='patch'){sound.play('store');if(!patted){patted=true;return patCat(n);}return toast('패치: '+pick(n.lines));}
    sound.play('click');return toast(CAST[n.key].call+': '+pick(n.lines));}
  if(phase==='prep'&&near&&near.to==='bunker'){sound.play('page');if(navigator.vibrate)navigator.vibrate([30,40,30]);return toast('계단은 60초 준비가 끝나야 열려요');}
  if(phase!=='prep'&&near&&near.to==='lobby'&&!needLobby()){sound.play('page');return toast(DAYN===1?'1층은 봉쇄됐어요. 7일 동안 벙커에서 버텨요':'지금은 1층에 올라갈 일이 없어요');}
  if(phase!=='prep'&&near&&cur.id==='lobby'&&near.to!=='bunker'){sound.play('page');return toast('오늘은 1층 사무실에서만 일해요');}
  if(nearGear){const g=nearGear;sound.play('get');startReach(player,g,()=>{g.taken=true;sound.play('store');g.g.visible=false;BAG.push(g.id);$('bBag').querySelector('.n').textContent=BAG.length;if($('bag').classList.contains('on'))renderBag();refreshBadges();
      toast(g.name+' 챙김 · '+g.desc);});return;}
  if(!near)return toast('주변에 조사할 것이 없어요');
  if(near.lock&&!player.info.admin){sound.play('page');return toast('서버실은 관리자만 들어갈 수 있어요. 홍 팀장으로 바꿔 보세요');}
  if(near.to)return go(near.to);
  sound.play('click');toast(near.name+' · 이 방은 다음에 만들어요');};
$('swap').onclick=()=>{if(!player||fading)return;sound.play('cctv');const next=partner;partner=player;player=next;partner.moving=0;
  const apply=()=>{player.ring.visible=true;partner.ring.visible=false;$('swapImg').src='assets/face/'+partner.info.ck+'.webp';};
  if(player.room!==cur.id)fadeDo(()=>{showRoom(player.room);apply();},()=>toast(player.info.name+' · '+cur.name));
  else{apply();toast(player.info.name+(player.info.admin?' · 관리자 권한':' · 일반 출입증'));}};
/* 가방 창: 누르면 펼치고, 다시 누르거나 접기 버튼으로 닫음 */
const iconURL={};const gearIcon=id=>iconURL[id]||(iconURL[id]=iconCanvas(GEAR[id].icon,CONCEPT[GEAR[id].concept].color,96,true).toDataURL());
function renderBag(){$('bagEmpty').style.display=BAG.length?'none':'';$('bagList').style.display=BAG.length?'':'none';
  $('bagList').innerHTML=BAG.map(id=>`<button type="button" data-id="${id}" aria-label="${GEAR[id].name}"><img src="${gearIcon(id)}" alt=""></button>`).join('');}
$('bagList').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;sound.play('click');if(phase==='prep')return toast(GEAR[b.dataset.id].name);showItem(b.dataset.id,b);});
function bagOpen(on){if(!on&&typeof popClose==='function')popClose();$('bag').classList.toggle('on',on);$('bBag').classList.toggle('open',on);if(on)renderBag();}
$('bBag').onclick=()=>{sound.play('page');bagOpen(!$('bag').classList.contains('on'));};

/* ===== 60초 끝 → 챙긴 장비 확인 창 → 지하 벙커 ===== */
let reviewed=false;
function showReview(){if(reviewed)return;reviewed=true;started=false;bagOpen(false);openStairs();
  const all=Object.values(ROOMS).flatMap(r=>r.gear),miss=all.filter(g=>!g.taken);
  for(const g of miss){g.taken=true;g.g.visible=false;}refreshBadges();
  const cnt={};BAG.forEach(id=>{const c=GEAR[id].concept;cnt[c]=(cnt[c]||0)+1;});
  $('rSum').innerHTML=`<i style="--c:#ffffff">챙김 ${BAG.length} · 두고 옴 ${miss.length}</i>`+Object.keys(CONCEPT).filter(k=>cnt[k]).map(k=>`<i style="--c:${CONCEPT[k].color}">${CONCEPT[k].label} ${cnt[k]}</i>`).join('');
  const tile=id=>`<button type="button" data-id="${id}" style="--c:${CONCEPT[GEAR[id].concept].color}" aria-label="${GEAR[id].name}"><img src="${gearIcon(id)}" alt=""></button>`;
  $('rList').innerHTML=BAG.length?BAG.map(tile).join(''):'<span class="rnone" style="color:#bdb6d6">아무것도 챙기지 못했어요</span>';
  $('rMiss').innerHTML=miss.length?miss.map(g=>tile(g.id)).join(''):'<span class="rnone">없음 · 모두 챙겼어요!</span>';
  if(BAG.length)showDet(BAG[0],false);
  sound.play('alert');setTimeout(()=>$('review').classList.add('on'),500);}
/* 문장 단위로 줄을 나눠 읽기 좋게 */
const lines=t=>t.split(/(?<=[.!?])\s+/).map(x=>`<span style="display:block">${x}</span>`).join('');
function showDet(id,missed){const g=GEAR[id],c=CONCEPT[g.concept];
  document.querySelectorAll('#review .rgrid button').forEach(b=>b.classList.toggle('sel',b.dataset.id===id&&b.closest('.rgrid').classList.contains('miss')===missed));
  $('rDet').style.setProperty('--c',c.color);
  $('rDet').innerHTML=`<div class="top"><img src="${gearIcon(id)}" alt=""><div><b>${g.name}</b><em>${c.label}</em></div></div><p>${lines(g.desc)}</p>${missed?'<p class="dim">1층에 두고 와서 이번에는 쓸 수 없어요.</p>':''}`;}
['rList','rMiss'].forEach(k=>$(k).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;sound.play('click');showDet(b.dataset.id,k==='rMiss');}));
$('rGo').onclick=()=>{sound.play('click');$('review').classList.remove('on');
  fadeDo(()=>{for(const ch of [player,partner])placeAt(ch,'bunker','lobby');partner.root.position.set(-6.25,0,2.05);partner.heading=Math.PI/2;partner.root.rotation.y=partner.heading;showRoom('bunker');},()=>{startDay(1);});};
function setPause(on){if(on===paused)return;paused=on;$('pauseM').classList.toggle('on',on);joy.on=false;joy.dx=joy.dy=0;$('joy').classList.remove('on');
  if(on){bagOpen(false);sound.play('click');const tl=$('pTime');const rn=cur?(cur.id==='lobby'?'1층 사무실':cur.name):'';tl.textContent=running&&left>0?`남은 준비 시간 ${left.toFixed(1)}초`:phase==='prep'?(running?'장비 확인 중':'준비 전'):phase==='end'?`${DAYN}일차 끝`:phase==='night'?`${DAYN}일차 밤`:`${rn} · ${DAYN}일차`;syncPauseBtns();}
  else sound.play('click');}
const SPK_ON='<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" stroke="none"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg>',SPK_OFF='<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" stroke="none"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/></svg>';
function syncPauseBtns(){const st=store.settings(),v=Math.round((st.vol??0.8)*100),m=Math.round((st.volMusic??0.8)*100);
  $('pVol').value=v;$('pVolT').textContent=v+'%';$('pMv').value=m;$('pMvT').textContent=m+'%';
  [['pSnd',sound.on],['pMus',bgm.on]].forEach(([id,on])=>{const b=$(id);b.innerHTML=on?SPK_ON:SPK_OFF;b.classList.toggle('off',!on);b.closest('.vrow').classList.toggle('muted',!on);b.setAttribute('aria-label',on?'소리 끄기':'소리 켜기');});}
$('bPause').onclick=()=>setPause(true);
$('pResume').onclick=()=>setPause(false);
$('pSnd').onclick=()=>{sound.set(!sound.on);if(sound.on){lastMus=null;sound.play('click');}syncPauseBtns();};
$('pMus').onclick=()=>{bgm.set(!bgm.on);lastMus=null;syncPauseBtns();};
$('pVol').addEventListener('input',e=>{const v=+e.target.value/100;if(!sound.on&&v>0)sound.set(true);sound.setVol(v);syncPauseBtns();});
$('pMv').addEventListener('input',e=>{const v=+e.target.value/100;if(!bgm.on&&v>0){bgm.set(true);lastMus=null;}bgm.setVol(v);syncPauseBtns();});
$('pVol').addEventListener('change',()=>sound.play('notify'));
$('pHome').onclick=()=>{if($('pHome').dataset.sure){goHome();return;}$('pHome').dataset.sure='1';$('pHome').textContent='한 번 더 누르면 처음 화면으로';setTimeout(()=>{delete $('pHome').dataset.sure;$('pHome').textContent='처음 화면으로';},2500);};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(started||running)&&!paused)setPause(true);});

/* ================= 1일차: 지하 벙커 · NPC · 대화 · 선택 · 결과 ================= */
let phase='prep',talking=false,alarm=false,focus=null,nearNPC=null,DAYN=1,D=null;const DAYS={1:DAY1,2:DAY2,3:DAY3,4:DAY4,5:DAY5,6:DAY6,7:DAY7},MG={};
const needLobby=()=>phase==='day'&&D&&D.events.some(e=>e.room==='lobby'&&!e.done);
const ST={...START},FL={},LOG=[],USED={},NPCS={};let AI=0,patted=false;
/* ---- 얼굴 그림 ---- */
const EXPR={intern:['neutral','happy','focused','surprised','panicked','sad'],hr:['neutral','happy','focused','surprised','panicked','sad'],facility:['neutral','happy','focused','surprised','sad'],fix:['neutral','happy','focused','surprised','worried'],patch:['neutral','happy'],
  ceo:['neutral','happy','focused','sad','angry'],courier:['neutral','surprised'],analyst:['neutral','happy','focused','surprised','panicked','sad','angry','exhausted'],lead:['neutral','focused','sad','angry','panicked','exhausted'],
  chaerin:['neutral','happy','focused','panicked','sad','surprised'],boan:['neutral','happy','focused','panicked','sad','surprised']};
const COL={courier:'#e0864a',analyst:'#6fbf7a',ceo:'#c9a27a',lead:'#6f8fe0',intern:'#e8892f',hr:'#8a93a8',facility:'#1f9e94',fix:'#7a5af5',patch:'#e3a35b',chaerin:'#d9473a',boan:'#3d7fe0'};
const EXALT={surprised:'focused',panicked:'focused',worried:'sad',exhausted:'sad',angry:'focused'};
const faceSrc=(ck,ex)=>{const L=EXPR[ck]||[];const e=L.includes(ex)?ex:L.includes(EXALT[ex])?EXALT[ex]:'neutral';return `assets/npc/${ck}_${e}.jpg`;};
for(const ck in EXPR)for(const ex of EXPR[ck]){const im=new Image();im.src=faceSrc(ck,ex);} // 미리 불러 두기
/* ---- 머리 위 이름표 · 느낌표 ---- */
function tagSprite(text,col){const t=canvasTex(320,80,(g,w,h)=>{g.font='bold 34px "Noto Sans KR",sans-serif';const tw=Math.min(w-8,g.measureText(text).width+44),x=(w-tw)/2;
    g.fillStyle='rgba(18,16,38,.85)';rr(g,x,10,tw,h-20,(h-20)/2);g.fill();g.strokeStyle=col;g.lineWidth=3;g.stroke();g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(text,w/2,h/2+1);});
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false}));s.scale.set(1.3,0.325,1);s.renderOrder=7;return s;}
function markSprite(){const t=canvasTex(96,96,(g,w,h)=>{g.shadowColor='#ffcf6a';g.shadowBlur=16;g.fillStyle='#ffcf6a';g.beginPath();g.arc(48,48,32,0,7);g.fill();g.shadowBlur=0;
    g.fillStyle='#3a2a00';g.font='bold 50px "Noto Sans KR",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('!',48,51);});
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false}));s.scale.set(0.56,0.56,1);s.renderOrder=8;s.visible=false;return s;}
/* ---- 3D 인물 (Tripo+Mixamo 모델 · idle/walk) ---- */
const NPC_LINES={courier:['상자는 입구에 둘게요.','오늘 배송이 많네요.','서명은 여기 해 주세요.'],analyst:['로그를 보면 다 보여요.','격리 PC는 인터넷이 없어야 해요.','백업은 따로, 멀리.','커피 한 잔 하고 할게요.'],facility:['배터리 전압 정상이에요.','케이블 정리를 좀 해야겠네요.','UPS 소리 괜찮네요.','필요한 거 있으면 불러요.'],
  intern:['관리 앱 써 보니까 편하네요.','오늘도 열심히 할게요!','이 폴더는 뭐예요?','포스트잇은 다 뗐어요…아마도요.'],
  hr:['공지 확인하셨죠?','급여 명세서는 인트라넷에서만 봐요.','오늘 하루 정말 길었네요.']};
async function loadRig(key,room,pos,o={}){
  const glb=await fetchGLB(`models/${key}.json`);const gl=await new Promise((r,j)=>loader.parse(glb,new URL('models/',location.href).href,r,j));
  const tex=texLoader.load(`models/${key}_base.jpg`);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;const skin=new THREE.MeshStandardMaterial({map:tex,roughness:0.85,metalness:0});
  const m=gl.scene;m.traverse(o=>{if(o.isMesh){o.material=skin;o.castShadow=true;o.frustumCulled=false;}});
  m.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(m),H=o.h||1.22;m.scale.multiplyScalar(H/Math.max(0.01,bb.max.y-bb.min.y));
  const root=new THREE.Group();root.add(m);ROOMS[room].g.add(root);
  const mixer=new THREE.AnimationMixer(m),acts={};for(const c of gl.animations)acts[c.name]=mixer.clipAction(c);acts.idle&&acts.idle.play();
  const tag=tagSprite(CAST[key].call.replace(/님$/,''),COL[key]||'#b39cff');tag.position.y=H+0.3;root.add(tag);const mark=markSprite();mark.position.y=H+0.68;root.add(mark);
  root.position.set(pos[0],0,pos[1]);if(o.hidden)root.visible=false;
  return NPCS[key]={key,root,mixer,acts,anim:'idle',speed:1.15,path:[],tag,mark,H,r:0.42,room,lines:NPC_LINES[key]||['…']};}
const loadFacility=()=>loadRig('facility','bunker',[-4.3,-3.4]);
let facilityP=null;
/* ---- 픽스 (탁상 로봇) ---- */
function makeFix(){const g=new THREE.Group();const shell=mat(0xeadcc2,{r:0.45});
  box(0.36,0.28,0.28,shell,0,0.06,0,{parent:g,round:0.08});
  const eyes=canvasTex(128,96,(c,w,h)=>{c.fillStyle='#141a2e';c.fillRect(0,0,w,h);c.fillStyle='#7ff6ff';rr(c,28,30,22,30,8);c.fill();rr(c,78,30,22,30,8);c.fill();});
  const scr=new THREE.Mesh(new THREE.PlaneGeometry(0.28,0.2),new THREE.MeshBasicMaterial({map:eyes,color:new THREE.Color(1.6,1.6,1.7)}));scr.position.set(0,0.2,0.145);g.add(scr);
  [-1,1].forEach(s=>{const e=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,0.04,20),mat(0x7a5af5,{r:0.4}));e.rotation.z=Math.PI/2;e.position.set(s*0.2,0.2,0);g.add(e);});
  cyl(0.012,0.012,0.12,0x3a3f4b,0,0.34,0,{parent:g});const tip=new THREE.Mesh(new THREE.SphereGeometry(0.03,10,8),new THREE.MeshBasicMaterial({color:0xffb84d}));tip.position.set(0,0.47,0);g.add(tip);
  cyl(0.13,0.15,0.06,0x3a3f4b,0,0,0,{parent:g});
  const root=new THREE.Group();root.add(g);root.position.set(2.0,0.78,-3.85);ROOMS.bunker.g.add(root);
  const tag=tagSprite('픽스',COL.fix);tag.position.y=0.8;tag.scale.set(1.0,0.25,1);root.add(tag);const mark=markSprite();mark.position.y=1.2;root.add(mark);
  return NPCS.fix={key:'fix',room:'bunker',root,body:g,tip,mark,tag,path:[],r:0,ph:Math.random()*9,lines:['상태 정상!','삐빅- 새 기록 12건','근거를 같이 보여 드릴게요','오늘 밤도 지켜볼게요!']};}
/* ---- 패치 (고정 자세 3D 스캔 고양이 · 가우시안 스플랫, PC판 그대로) ---- */
function f16(h){const s=h&0x8000?-1:1,e=(h>>10)&31,m=h&1023;return e===0?s*m*5.960464477539063e-8:e===31?(m?NaN:s*Infinity):s*Math.pow(2,e-15)*(1+m/1024);}
const SPLAT_MAX=14000;
function makeSplat(buf,dim){
  const N=buf.byteLength/28|0,dv=new DataView(buf);
  const imp=new Float32Array(N);for(let i=0;i<N;i++){const o=i*28;imp[i]=dv.getUint8(o+27)*Math.sqrt(Math.max(0,f16(dv.getUint16(o+12,true))+f16(dv.getUint16(o+18,true))+f16(dv.getUint16(o+22,true))));}
  let keep=[...Array(N).keys()];const n=Math.min(N,SPLAT_MAX);if(N>n){keep.sort((a,b)=>imp[b]-imp[a]);keep=keep.slice(0,n);}
  const grow=N>n?Math.min(2.2,Math.pow(N/n,0.55)):1;
  const C=new Float32Array(n*3),A=new Float32Array(n*3),B=new Float32Array(n*3),K=new Float32Array(n*4);
  for(let j=0;j<n;j++){const i=keep[j],o=i*28;for(let k=0;k<3;k++)C[j*3+k]=dv.getFloat32(o+k*4,true);const c=[0,1,2,3,4,5].map(k=>f16(dv.getUint16(o+12+k*2,true))*grow);
    A[j*3]=c[0];A[j*3+1]=c[1];A[j*3+2]=c[2];B[j*3]=c[3];B[j*3+1]=c[4];B[j*3+2]=c[5];for(let k=0;k<4;k++)K[j*4+k]=dv.getUint8(o+24+k)/255;}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-2,-2,0,2,-2,0,2,2,0,-2,2,0],3));g.setIndex([0,1,2,0,2,3]);
  const at={};for(const [nm,arr,sz] of [['iC',C,3],['iA',A,3],['iB',B,3],['iK',K,4]]){at[nm]=new THREE.InstancedBufferAttribute(new Float32Array(arr),sz);at[nm].setUsage(THREE.DynamicDrawUsage);g.setAttribute(nm,at[nm]);}
  g.instanceCount=n;
  const sm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,toneMapped:false,side:THREE.DoubleSide,
    uniforms:{vp:{value:new THREE.Vector2(1,1)},dim:{value:dim||1},tint:{value:new THREE.Color(1,1,1)},hH:{value:0.5},br:{value:0}},
    vertexShader:`attribute vec3 iC,iA,iB;attribute vec4 iK;uniform vec2 vp;uniform float br;varying vec4 vK;varying vec2 vP;varying float vY;
void main(){vY=iC.y;vec4 cam=modelViewMatrix*vec4(iC.x,iC.y*(1.+br),iC.z,1.);vec4 clip=projectionMatrix*cam;float bd=1.2*clip.w;
 if(clip.z<-clip.w||clip.x<-bd||clip.x>bd||clip.y<-bd||clip.y>bd){gl_Position=vec4(0.,0.,2.,1.);return;}
 mat3 V=mat3(iA.x,iA.y,iA.z,iA.y,iB.x,iB.y,iA.z,iB.y,iB.z);
 float fx=projectionMatrix[0][0]*vp.x*.5,fy=projectionMatrix[1][1]*vp.y*.5,z=cam.z;
 mat3 J=mat3(fx/z,0.,0.,0.,fy/z,0.,-(fx*cam.x)/(z*z),-(fy*cam.y)/(z*z),0.);
 mat3 T=J*mat3(modelViewMatrix);mat3 c2=T*V*transpose(T);
 float a=c2[0][0]+.3,b=c2[0][1],d=c2[1][1]+.3;float mid=.5*(a+d),rad=length(vec2(.5*(a-d),b));
 float l1=mid+rad,l2=max(mid-rad,.1);vec2 dv=a>=d?vec2(l1-d,b):vec2(b,l1-a);vec2 dg=dot(dv,dv)>1e-12?normalize(dv):vec2(1.,0.);
 vec2 M1=min(sqrt(2.*l1),512.)*dg,M2=min(sqrt(2.*l2),512.)*vec2(dg.y,-dg.x);
 vK=iK;vP=position.xy;vec2 ctr=clip.xy/clip.w;
 gl_Position=vec4(ctr+(position.x*M1+position.y*M2)/vp,clip.z/clip.w,1.);}`,
    fragmentShader:`uniform float dim,hH;uniform vec3 tint;varying vec4 vK;varying vec2 vP;varying float vY;
void main(){float A=-dot(vP,vP);if(A<-4.)discard;float al=exp(A)*vK.a;if(al<.02)discard;
 float ao=mix(.28,1.,smoothstep(0.,.14,vY)),top=mix(.9,1.08,smoothstep(0.,hH,vY));
 gl_FragColor=vec4(pow(vK.rgb,vec3(2.2))*dim*ao*top*tint,al);
 #include <colorspace_fragment>
}`});
  const mesh=new THREE.Mesh(g,sm);mesh.frustumCulled=false;mesh.renderOrder=5;
  const BINS=4096,depth=new Float32Array(n),idx=new Uint32Array(n),cnt=new Uint32Array(BINS),tmp=new Uint16Array(n),sz=new THREE.Vector2(),mv=new THREE.Matrix4();let lx=9,ly=9,lz=9;
  mesh.onBeforeRender=(r,sc,cam)=>{r.getDrawingBufferSize(sz);sm.uniforms.vp.value.copy(sz);
    mv.multiplyMatrices(cam.matrixWorldInverse,mesh.matrixWorld);const e=mv.elements;
    if(Math.abs(e[2]-lx)+Math.abs(e[6]-ly)+Math.abs(e[10]-lz)<0.02)return;lx=e[2];ly=e[6];lz=e[10];
    let mn=1e9,mx=-1e9;for(let i=0;i<n;i++){const d=e[2]*C[i*3]+e[6]*C[i*3+1]+e[10]*C[i*3+2];depth[i]=d;if(d<mn)mn=d;if(d>mx)mx=d;}
    const sc2=(BINS-1)/Math.max(1e-6,mx-mn);cnt.fill(0);for(let i=0;i<n;i++){const k=((depth[i]-mn)*sc2)|0;tmp[i]=k;cnt[k]++;}
    for(let i=1;i<BINS;i++)cnt[i]+=cnt[i-1];for(let i=n-1;i>=0;i--)idx[--cnt[tmp[i]]]=i;
    const dc=at.iC.array,da=at.iA.array,db=at.iB.array,dk=at.iK.array;
    for(let j=0;j<n;j++){const i=idx[j];dc[j*3]=C[i*3];dc[j*3+1]=C[i*3+1];dc[j*3+2]=C[i*3+2];da[j*3]=A[i*3];da[j*3+1]=A[i*3+1];da[j*3+2]=A[i*3+2];db[j*3]=B[i*3];db[j*3+1]=B[i*3+1];db[j*3+2]=B[i*3+2];dk[j*4]=K[i*4];dk[j*4+1]=K[i*4+1];dk[j*4+2]=K[i*4+2];dk[j*4+3]=K[i*4+3];}
    for(const k in at)at[k].needsUpdate=true;};
  return mesh;}
const CAT_POSE={sit:{file:'models/patch_sit.wasm',h:0.5},loaf:{file:'models/patch_loaf.wasm',h:0.34}};
const CAT_SPOTS=[[-3.4,3.6],[-1.3,3.9],[-5.6,3.4],[5.6,-1.0],[-2.6,-1.6],[0.2,3.5],[6.2,1.6]];
function placeCat(){if(NPCS.patch){NPCS.patch.root.parent&&NPCS.patch.root.parent.remove(NPCS.patch.root);delete NPCS.patch;}const avoid=[...Object.values(chars),...Object.values(NPCS)].filter(c=>c&&c.root&&c.room==='bunker'&&c.root.visible).map(c=>[c.root.position.x,c.root.position.z]);
  avoid.push([-4.3,-1.0]);if(D){for(const e of D.events)if(e.stay&&e.room==='bunker')avoid.push(e.stay);for(const r of (D.rigs||[]))if(r[1]==='bunker'&&!(r[3]&&r[3].hidden))avoid.push(r[2]);}
  const far=CAT_SPOTS.filter(([x,z])=>avoid.every(([ax,az])=>Math.hypot(ax-x,az-z)>1.8)),sp=(far.length?far:CAT_SPOTS)[Math.floor(Math.random()*(far.length||CAT_SPOTS.length))],pose=Math.random()<0.5?'sit':'loaf';
  const root=new THREE.Group();root.position.set(sp[0],0,sp[1]);root.rotation.y=Math.atan2(-sp[0],-sp[1])+(Math.random()-0.5)*1.2;ROOMS.bunker.g.add(root);
  const h=CAT_POSE[pose].h,tag=tagSprite('패치',COL.patch);tag.scale.set(0.92,0.23,1);tag.position.y=h+0.24;root.add(tag);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:canvasTex(128,128,(g,w)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(6,4,10,.9)');r.addColorStop(.5,'rgba(6,4,10,.7)');r.addColorStop(.78,'rgba(6,4,10,.25)');r.addColorStop(1,'rgba(8,6,14,0)');g.fillStyle=r;g.fillRect(0,0,w,w);}),transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  sh.rotation.x=-Math.PI/2;sh.renderOrder=4;sh.position.y=0.012;sh.scale.set(pose==='loaf'?0.92:0.86,pose==='loaf'?0.84:0.72,1);root.add(sh);
  const cat=NPCS.patch={key:'patch',room:'bunker',root,tag,mark:markSprite(),path:[],r:0.35,pose,splat:null,lines:['야옹','냐아…','(골골골)','(꼬리 살랑)']};
  fetch(CAT_POSE[pose].file).then(r=>r.ok?r.arrayBuffer():null).then(b=>{if(!b)return;const m=makeSplat(b,0.92);m.rotation.y=-Math.PI/2;root.add(m);cat.splat=m;
    /* 주변 조명 색을 스캔 색에 입힘 */
    const p=root.position,lp=new THREE.Vector3(),lc=new THREE.Color();let r=0.9,g=0.8,bb=0.72,tot=0;
    ROOMS.bunker.g.traverse(o=>{if(!o.isPointLight)return;o.getWorldPosition(lp);const d=Math.hypot(lp.x-p.x,lp.y-0.25,lp.z-p.z);if(d>=o.distance)return;const w=o.intensity*Math.pow(1-d/o.distance,o.decay||1)*0.22;lc.copy(o.color);r+=lc.r*w;g+=lc.g*w;bb+=lc.b*w;tot+=w;});
    const mx=Math.max(r,g,bb),k=0.6,br=0.45+Math.min(0.2,tot*0.13);m.material.uniforms.tint.value.setRGB((1-k+k*r/mx)*br,(1-k+k*g/mx)*br,(1-k+k*bb/mx)*br);m.material.uniforms.hH.value=h;}).catch(()=>{});}
/* ---- NPC 움직임 ---- */
function walkTo(n,pts){n.path=pts.map(p=>p.slice());return new Promise(r=>{n.arrive=r;});}
function npcFace(n,x,z,dt){const p=n.root.position,want=Math.atan2(x-p.x,z-p.z);let df=((want-n.root.rotation.y+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;n.root.rotation.y+=df*Math.min(1,(dt||1)*6);}
function updateNPCs(dt,t){
  for(const k in NPCS){const f=NPCS[k];if(!f.mixer)continue;const p=f.root.position;let moving=false;
    if(f.path.length){const [tx,tz]=f.path[0],dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);if(d<0.06){f.path.shift();if(!f.path.length&&f.arrive){const a=f.arrive;f.arrive=null;a();}}
      else{const s=Math.min(d,f.speed*dt);p.x+=dx/d*s;p.z+=dz/d*s;moving=true;npcFace(f,tx,tz,dt*1.5);}}
    else if(player.room===f.room&&Math.hypot(player.root.position.x-p.x,player.root.position.z-p.z)<3.2)npcFace(f,player.root.position.x,player.root.position.z,dt*0.5);
    const want=moving?'walk':'idle';if(f.anim!==want&&f.acts[want]){const from=f.acts[f.anim],to=f.acts[want];to.reset().play();if(from)to.crossFadeFrom(from,0.25,false);f.anim=want;}
    if(f.acts.walk)f.acts.walk.timeScale=f.speed/(0.8*f.H);if(cur.id===f.room)f.mixer.update(dt);
    f.mark.position.y=f.H+0.74+Math.sin(t*3)*0.05;}
  const x=NPCS.fix;if(x){x.root.position.y=0.78+Math.abs(Math.sin(t*2+x.ph))*0.02;x.tip.material.color.setRGB(1,0.7,0.3).multiplyScalar(1.6+Math.sin(t*(alarm?12:4))*0.9);
    if(player.room==='bunker')npcFace(x,player.root.position.x,player.root.position.z,dt*0.5);x.mark.position.y=1.2+Math.sin(t*3+1)*0.05;}
  const c=NPCS.patch;if(c&&c.splat)c.splat.material.uniforms.br.value=Math.sin(t*1.6)*0.013;}
/* ---- 수치 ---- */
function renderStats(changed={}){const sp=$('stats').querySelectorAll('span');['S','T','E'].forEach((k,i)=>{const s=sp[i];s.querySelector('i').style.width=ST[k]+'%';s.querySelector('u').textContent=ST[k];
  if(changed[k]){s.classList.remove('up','dn');void s.offsetWidth;s.classList.add(changed[k]>0?'up':'dn');}});}
function applyFx(fx={}){const ch={};for(const k in fx){if(!fx[k])continue;const b=ST[k];ST[k]=Math.max(0,Math.min(100,ST[k]+fx[k]));ch[k]=ST[k]-b||fx[k];}renderStats(ch);return fx;}
const chipsHTML=(fx={},ai)=>{const a=Object.keys(fx).filter(k=>fx[k]).map(k=>`<i class="${fx[k]>0?'p':'m'}">${STAT_NAME[k]} ${fx[k]>0?'+':'−'}${Math.abs(fx[k])}</i>`);if(ai)a.push(`<i class="n">AI 의존 +${ai}</i>`);return a.length?`<div class="chips">${a.join('')}</div>`:'';};
const whyHTML=arr=>`<p class="why">${arr.map(x=>`<span>${x}</span>`).join('')}</p>`;
/* ---- 대화창 ---- */
const tk={next:null,typing:null};
function setPor(side,src){const el=$('p'+side);if(!src){el.classList.remove('show','on');return;}if(el.dataset.src!==src){el.src=src;el.dataset.src=src;}el.classList.add('show');
  el.style.objectPosition=/fix_|patch_/.test(src)?'50% 30%':'50% 18%';}
function callMark(v,fake){const p=$('pL'),c=$('callTag');p.classList.toggle('vcall',!!v);p.classList.toggle('ph',v==='phone');p.classList.toggle('vm',v==='voice');p.classList.toggle('fake',!!fake);
  c.className=v?'on '+v:'';c.innerHTML=v==='video'?'<i></i>영상통화':v==='voice'?'<b>▶</b>음성 메시지':v==='phone'?'<b>☎</b>전화 통화':'';}
function talkOpen(npc){talking=true;callMark(null);document.body.classList.add('talk');$('talk').classList.add('on');bagOpen(false);popClose();joy.on=false;joy.dx=joy.dy=0;$('joy').classList.remove('on');
  setPor('L',npc?faceSrc(npc,'neutral'):null);setPor('R',faceSrc(player.info.ck,'neutral'));$('pL').classList.remove('on');$('pR').classList.remove('on');}
function talkClose(){talking=false;document.body.classList.remove('talk');$('talk').classList.remove('on');focus=null;}
function who(l){if(l.who==='sys')return null;if(l.who==='chaerin'||l.who==='boan'){const h=chars.juho.info.ck===l.who?chars.juho:chars.harin;return{ck:l.who,name:h.info.name,side:h===player?'R':'L'};}if(l.who==='me')return{ck:player.info.ck,name:player.info.name,side:'R'};if(l.who==='mate')return{ck:partner.info.ck,name:partner.info.name,side:'R'};return{ck:l.who,name:CAST[l.who].call,side:'L'};}
function sayOne(l){return new Promise(res=>{const sp=who(l);let t=l.t;if(t&&typeof t==='object'&&!Array.isArray(t))t=t[sp?sp.ck:'chaerin'];t=pick(t);
  const box=$('dbox');box.classList.toggle('sys',!sp);$('dName').textContent=sp?sp.name:'안내';$('dName').style.setProperty('--c',sp?COL[sp.ck]:'#1fbfa9');
  if(sp)setPor(sp.side,faceSrc(sp.ck,l.ex));if(sp&&sp.side==='L')callMark(l.vid,l.fake);$('pL').classList.toggle('on',!!sp&&sp.side==='L');$('pR').classList.toggle('on',!!sp&&sp.side==='R');
  if(l.bag)$('bBag').classList.add('pulse');
  if(sp&&NPCS[sp.ck]===NPCS.fix&&NPCS.fix)NPCS.fix.body.position.y=0.04;
  let i=0;$('dText').textContent='';clearInterval(tk.typing);sound.play('click');
  tk.typing=setInterval(()=>{i+=2;$('dText').textContent=t.slice(0,i);if(i>=t.length){clearInterval(tk.typing);tk.typing=null;}},26);
  tk.next=()=>{if(tk.typing){clearInterval(tk.typing);tk.typing=null;$('dText').textContent=t;return;}tk.next=null;if(l.bag)$('bBag').classList.remove('pulse');if(NPCS.fix)NPCS.fix.body.position.y=0;res();};});}
const lineOk=l=>(!l.need||BAG.includes(l.need))&&(!l.if||FL[l.if])&&(!l.unless||!FL[l.unless]);
async function say(lines){for(const l of lines||[])if(lineOk(l))await sayOne(l);}
$('talk').addEventListener('click',e=>{if(e.target.closest('#choices'))return;tk.next&&tk.next();});
function choose(q,opts){return new Promise(res=>{const box=$('dbox');box.classList.remove('sys');box.classList.add('ask');$('dName').textContent='선택';$('dName').style.setProperty('--c','#b39cff');$('dText').textContent=q;
  $('pL').classList.remove('on');$('pR').classList.add('on');setPor('R',faceSrc(player.info.ck,'focused'));
  const list=shuffle(opts);const el=$('choices');el.innerHTML=list.map((o,i)=>`<button type="button" data-i="${i}"><i>${i+1}</i><span>${o.t}</span></button>`).join('');el.classList.add('on');
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();sound.play('store');if(navigator.vibrate)navigator.vibrate(12);el.classList.remove('on');el.onclick=null;box.classList.remove('ask');res(list[+b.dataset.i]);};});}
/* ---- 결과 카드 ---- */
function card(id,html,color,buttons,sure){return new Promise(res=>{const c=$(id==='result'?'rCard':'pCard');c.style.setProperty('--v',color);c.innerHTML=html+`<div class="gbtn">${buttons.map((b,i)=>`<button type="button" class="${i===buttons.length-1?'main':''}" data-i="${i}">${b}</button>`).join('')}</div>`;
  c.scrollTop=0;$(id).classList.add('on');c.querySelector('.gbtn').onclick=e=>{const b=e.target.closest('button');if(!b)return;sound.play('click');
    if(sure&&sure[+b.dataset.i]&&!b.dataset.sure){b.dataset.sure='1';const t0=b.textContent;b.textContent=sure[+b.dataset.i];if(navigator.vibrate)navigator.vibrate(20);setTimeout(()=>{delete b.dataset.sure;b.textContent=t0;},2500);return;}$(id).classList.remove('on');setTimeout(()=>res(+b.dataset.i),200);};});}
function resultCard({v,concept,choice,why,fx,ai,head}){const V=VERDICT[v];sound.play(v==='good'?'done':v==='mid'?'notify':'page');
  return card('result',`<div class="vtop"><span class="vb" style="--v:${V.color}">${V.label}</span><span class="vc">배운 개념 · ${concept}</span></div>
    <h3><small>${head||'내 선택'}</small>${choice}</h3>${whyHTML(why)}${chipsHTML(fx,ai)}`,V.color,['계속']);}
/* ---- 사건 하나 ---- */
function npcSpot(n){return n.key==='fix'?{x:n.root.position.x,z:n.root.position.z+0.6}:{x:n.root.position.x,z:n.root.position.z};}
function lookAtTalk(n){const s=npcSpot(n),p=player.root.position;focus={x:(s.x+p.x)/2,z:(s.z+p.z)/2+0.9,k:0.62};faceTo(player,n.root.position.x,n.root.position.z);
  if(n!==partner&&partner.room===player.room&&Math.hypot(partner.root.position.x-p.x,partner.root.position.z-p.z)<4)faceTo(partner,n.root.position.x,n.root.position.z);
  if(n===partner)faceTo(partner,p.x,p.z);}
const evReady=ev=>!ev.done&&(!ev.after||D.events.find(e=>e.id===ev.after).done);
function refreshMarks(){for(const k in NPCS)if(NPCS[k].mark)NPCS[k].mark.visible=false;
  if(phase!=='day')return;for(const ev of D.events)if(evReady(ev)&&!ev.auto&&NPCS[ev.npc])NPCS[ev.npc].mark.visible=true;}
async function runEvent(ev){if(ev.running)return;ev.running=true;const hero=ev.auto&&ev.auto.hero,n=hero?partner:NPCS[ev.npc];started=false;player.moving=0;
  if(n)lookAtTalk(n);talkOpen(hero?partner.info.ck:ev.npc);
  await say(ev.pre);const o=await choose(ev.q,ev.opts);
  await say([{who:'me',ex:'focused',t:o.t+'.'},...o.after,...(ev.tail||[])]);
  talkClose();applyFx(o.fx);if(o.ai)AI+=o.ai;FL[o.flag]=true;LOG.push({day:D.n,concept:ev.concept,choice:o.t,v:o.v});ev.done=true;ev.running=false;
  await resultCard({v:o.v,concept:ev.concept,choice:o.t,why:o.why,fx:o.fx,ai:o.ai});
  if(ev.mg!=null){if(ev.mgLead){if(n)lookAtTalk(n);talkOpen(hero?partner.info.ck:ev.npc);await say(ev.mgLead);talkClose();}for(const k of [].concat(ev.mg))await playRound(k,ev.mgSet);}
  if(ev.npc==='facility'&&n)walkTo(n,[[-4.3,-1.0]]);
  if(ev.stay&&n&&n!==partner)walkTo(n,[ev.stay]);
  const lv=ev.leave!==undefined?ev.leave:ev.npc==='hr'?[0,4.4]:null;if(lv&&n&&n!==partner)walkTo(n,[lv]).then(()=>{n.root.visible=false;});
  setQuest();refreshMarks();started=true;lastEvEnd=performance.now()/1000;
  if(D.events.every(e=>e.done))setTimeout(endOfDay,900);}
function setQuest(){let q;
  if(phase==='night')q='<b>밤</b> 공격을 지켜봐요';
  else if(D.quest){const done={};D.events.forEach(e=>done[e.id]=e.done);q='<b>할 일</b> '+D.quest(done);}
  else{const d=D.events.filter(e=>e.done).length;q=d<D.events.length?`<b>할 일</b> 유 기사님, 픽스와 이야기해요 (${d}/${D.events.length})`:'<b>할 일</b> 하루를 정리해요';}
  $('quest').innerHTML=q;}
/* ---- 자동으로 시작되는 사건 (걸어와 말 걸기 · 방에 들어오면) ---- */
let autoRoom=null,autoT=0,lastEvEnd=0;
function checkAuto(t){if(phase!=='day'||!started||talking||fading)return;
  if(cur.id!==autoRoom){autoRoom=cur.id;autoT=t;return;}if(t-autoT<0.8)return;
  for(const ev of D.events){if(!ev.auto&&RIGFAIL[ev.npc]&&evReady(ev)&&!ev.running&&ev.room===player.room){runEvent(ev);return;}
    if(!ev.auto||!evReady(ev)||ev.running||ev.walking||ev.room!==player.room)continue;
    if(ev.auto.call){if(performance.now()/1000-lastEvEnd<(ev.auto.wait||0))continue;sound.play('notify');if(navigator.vibrate)navigator.vibrate([60,80,60]);runEvent(ev);return;}
    if(ev.auto.hero){if(partner.room===player.room)runEvent(ev);else{partner.room=player.room;const p=player.root.position;partner.root.position.set(p.x+0.9,0,p.z+0.6);partner.root.visible=true;runEvent(ev);}return;}
    if(ev.auto.from){const n=NPCS[ev.npc];if(!n){runEvent(ev);return;}ev.walking=true;started=false;player.moving=0;
      n.root.visible=true;n.root.position.set(ev.auto.from[0],0,ev.auto.from[1]);const p=player.root.position,dx=n.root.position.x-p.x,dz=n.root.position.z-p.z,d=Math.hypot(dx,dz)||1;
      focus={x:(p.x+n.root.position.x)/2,z:(p.z+n.root.position.z)/2+0.9,k:0.8};sound.play('notify');
      walkTo(n,[[p.x+dx/d*1.15,p.z+dz/d*1.15]]).then(()=>{ev.walking=false;runEvent(ev);});return;}}}
/* ---- 휴게실에서 쉬기 (하루에 자리마다 한 번) ---- */
const REST=[{id:'bunk',x:5.5,z:3.4,label:'눕기',fx:{E:12},ok:['침상에 누워 잠깐 눈을 붙였어요.','이층 침대 아래 칸에서 20분 쪽잠을 잤어요.']},
  {id:'sofa',x:3.9,z:3.3,label:'쉬기',fx:{E:6},ok:['소파에 기대 숨을 골랐어요.','소파에 앉아 스트레칭을 했어요.']},
  {id:'coffee',x:6.8,z:0.2,label:'커피',fx:{E:5},ok:['커피 머신에서 따뜻한 커피를 내려 마셨어요.','진한 커피 한 잔으로 정신을 깨웠어요.']}];
let RESTED={},nearRest=null;
function doRest(r){if(RESTED[r.id]){sound.play('page');return toast('오늘은 이미 여기서 쉬었어요');}
  if(ST.E>=100){sound.play('page');return toast('지금은 기운이 넘쳐요');}
  RESTED[r.id]=true;started=false;player.moving=0;sound.play('page');
  fadeDo(()=>{},()=>{applyFx(r.fx);sound.play('done');toast(pick(r.ok)+' 체력 +'+r.fx.E);started=true;});}
/* ---- 패치: 그날 처음 쓰다듬으면 대화창으로 ---- */
async function patCat(n){started=false;player.moving=0;lookAtTalk(n);focus.k=0.5;talkOpen('patch');
  await say([{who:'patch',ex:'happy',t:['냐아~ (손에 머리를 비비며 골골골)','야옹! (꼬리를 바짝 세우고 다가와요)','…냥. (배를 보여 주며 데굴데굴)','(눈을 천천히 깜빡이며) 냐.']},
    {who:'sys',t:['패치 덕분에 마음이 조금 풀렸어요. 체력 +3','따뜻한 털을 만지니 기운이 나요. 체력 +3']}]);
  talkClose();applyFx({E:3});started=true;}
/* ---- 하루 시작 ---- */
const rigP={};
const RIGFAIL={};const rigDone=k=>r=>{if(!r)RIGFAIL[k]=true;refreshMarks();return r;};
function preloadDay2(){if(!rigP.intern)rigP.intern=loadRig('intern','lobby',[-1.75,0.55]).catch(()=>null).then(rigDone('intern'));if(!rigP.hr)rigP.hr=loadRig('hr','lobby',[0,4.4],{hidden:true}).catch(()=>null).then(rigDone('hr'));}
let NOVR={};
/* 사건마다 상황이 여러 개 · 지난 판과 다른 상황을 골라요 */
function pickVariants(){let last={};try{last=JSON.parse(localStorage.getItem('looplab.mobile.vars')||'{}');}catch(e){}NOVR={};
  for(const ev of D.events){const F=['pre','q','opts','tail','mgLead','night','npc','auto','leave','stay'];if(!ev._base){ev._base={};F.forEach(k=>ev._base[k]=ev[k]);}
    const vs=[ev._base,...(ev.alt||[])];let i=Math.floor(Math.random()*vs.length);const key=D.n+'.'+ev.id;if(vs.length>1&&i===last[key])i=(i+1+Math.floor(Math.random()*(vs.length-1)))%vs.length;
    if(ev.link&&last[D.n+'.'+ev.link]!=null)i=Math.min(vs.length-1,last[D.n+'.'+ev.link]);last[key]=i;
    const v=vs[i];F.forEach(k=>ev[k]=v[k]!==undefined?v[k]:ev._base[k]);if(v===ev._base&&ev.alt)ev.tail=ev._base.tail;Object.assign(NOVR,v.night||{});}
  try{localStorage.setItem('looplab.mobile.vars',JSON.stringify(last));}catch(e){}}
function dayReset(n){DAYN=n;D=DAYS[n];phase='day';started=false;patted=false;alarm=false;RESTED={};
  for(const ev of D.events){ev.done=false;ev.running=false;ev.walking=false;}pickVariants();
  tEl.style.display='none';$('stats').classList.add('on');renderStats();$('night').classList.remove('on');renderer.toneMappingExposure=1.2;}
function dayCard(n){return new Promise(res=>{const el=document.createElement('div');el.style.cssText='position:fixed;inset:0;z-index:90;background:#000;display:grid;place-items:center;opacity:0;transition:opacity .45s';
  el.innerHTML=`<b style="font:400 64px/1 Jua,sans-serif;color:#fff;letter-spacing:.04em;opacity:0;transform:translateY(10px);transition:opacity .6s .3s,transform .6s .3s">${n}일차</b>`;document.body.appendChild(el);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{el.style.opacity='1';el.firstChild.style.opacity='1';el.firstChild.style.transform='none';}));sound.play('door');
  setTimeout(()=>res(()=>{el.style.opacity='0';setTimeout(()=>el.remove(),500);}),2000);});}
function moveRigs(){if(!D)return;for(const k of ['hr','courier']){const r=NPCS[k];if(r&&!D.events.some(e=>e.npc===k)&&!(D.rigs||[]).some(x=>x[0]===k))r.root.visible=false;}
  for(const ev of D.events){const r=NPCS[ev.npc];if(!r||r.room===ev.room||!ROOMS[ev.room]||r===NPCS.fix)continue;
  ROOMS[ev.room].g.add(r.root);r.room=ev.room;r.path=[];const f=ev.auto&&ev.auto.from;if(f){r.root.visible=false;r.root.position.set(f[0],0,f[1]);}}}
function loadDayRigs(){for(const [k,room,pos,o] of (D.rigs||[])){if(NPCS[k]&&!rigP[k])rigP[k]=Promise.resolve(NPCS[k]);if(!rigP[k])rigP[k]=loadRig(k,room,pos,o||{}).catch(()=>null).then(rigDone(k));
  else rigP[k].then(r=>{if(!r)return;if(r.room!==room){ROOMS[room].g.add(r.root);r.room=room;}r.path=[];r.root.position.set(pos[0],0,pos[1]);r.root.visible=!(o&&o.hidden);});}}
/* 이어하기: 2일차부터 그날 아침 상태를 저장해요 (엔딩을 보면 지워요) */
function saveCheckpoint(n){try{store.save({mobile:1,day:n,ST:{...ST},FL:{...FL},LOG:LOG.slice(),BAG:BAG.slice(),USED:{...USED},AI,MG:JSON.parse(JSON.stringify(MG)),who:player===chars.harin?'harin':'juho'});}catch(e){}}
async function startDay(n){if(n>=2)saveCheckpoint(n);dayReset(n);
  if(n===1)return startDay1();
  preloadDay2();const closeCard=await dayCard(n);
  /* 2일차부터: 벙커 아침 → 픽스와 이야기 */
  await new Promise(r=>fadeDo(()=>{for(const ch of [player,partner])placeAt(ch,'bunker','lobby');
    player.root.position.set(1.0,0,-2.35);partner.root.position.set(2.5,0,-2.0);showRoom('bunker');
    const f=NPCS.facility;if(f){f.path=[];f.root.position.set(-4.3,0,-1.0);}loadDayRigs();moveRigs();placeCat();},r));
  Promise.all(Object.values(rigP)).then(()=>{if(D&&D.n===n)moveRigs();});
  closeCard();await new Promise(r=>setTimeout(r,450));
  $('roomName').textContent='지하 벙커 · '+n+'일차';setQuest();
  const x=NPCS.fix;lookAtTalk(x);faceTo(partner,x.root.position.x,x.root.position.z);talkOpen('fix');
  const lines=typeof D.arrive==='function'?D.arrive(FL):D.arrive;
  for(const l of lines){if(l.who==='sys'){setPor('L',null);focus=null;}await sayOne(l);}
  talkClose();refreshMarks();started=true;setQuest();toast(n+'일차 · '+D.title.split('·')[1].trim());}
async function startDay1(){
  $('roomName').textContent='지하 벙커 · 1일차';setQuest();
  /* 도착하자마자 대화 시작 · 유 기사님 모델은 준비되는 대로 바로 옆에 세워요 */
  const spot=[-5.15,0.55],stand=f=>{f.path=[];f.root.position.set(spot[0],0,spot[1]);npcFace(f,player.root.position.x,player.root.position.z,9);};
  if(NPCS.facility)stand(NPCS.facility);else facilityP&&facilityP.then(f=>{if(f&&phase==='day'&&!DAY1.events[0].done&&!f.path.length&&f.root.position.z<-2)stand(f);});
  faceTo(player,spot[0],spot[1]);faceTo(partner,spot[0],spot[1]);
  focus={x:(spot[0]+player.root.position.x)/2,z:(spot[1]+player.root.position.z)/2+0.9,k:0.62};
  talkOpen('facility');
  const lines=DAY1.arrive.slice();if(BAG.includes('coffee'))lines.splice(4,0,DAY1.coffeeTip);
  for(const l of lines){if(l.who==='fix'){const x=NPCS.fix;focus={x:(x.root.position.x+player.root.position.x)/2,z:(x.root.position.z+player.root.position.z)/2+1.2,k:0.85};setPor('L',faceSrc('fix','happy'));}
    if(l.who==='sys'){setPor('L',null);focus=null;}await sayOne(l);}
  talkClose();
  const f=NPCS.facility||await Promise.race([facilityP,new Promise(r=>setTimeout(()=>r(null),100))]);
  if(f){if(f.root.position.z<-2)stand(f);walkTo(f,[[-4.3,-1.0]]);}
  refreshMarks();
  if(!NPCS.facility&&facilityP)facilityP.then(f=>{if(f&&!DAY1.events[0].done){f.root.position.set(-4.3,0,-1.0);refreshMarks();}});
  started=true;setQuest();toast('느낌표가 뜬 사람에게 다가가 대화 버튼을 눌러요');preloadDay2();}
/* ---- 하루 끝: (미니게임) → 밤 ---- */
async function playRound(k,set){started=false;
  const r=await runRound(k,{set,bag:BAG.filter(id=>GEAR[id].kind==='gear'),flags:FL,diff:store.settings().diff||'normal',isPaused:()=>paused,onPause:()=>setPause(true),sound,GEAR,gearIcon});
  for(const id of r.used){const i=BAG.indexOf(id);if(i>=0)BAG.splice(i,1);}$('bBag').querySelector('.n').textContent=BAG.length;renderBag();
  (MG[D.n]=MG[D.n]||{rounds:[]}).rounds[k]=r;}
async function endOfDay(){if(phase!=='day')return;started=false;
  const M=MG[D.n];if(M&&M.rounds.length){const rs=M.rounds.filter(Boolean),cleared=rs.filter(r=>r.ok).length,lost=rs.reduce((a,r)=>a+r.lost,0);
    M.cleared=cleared;M.grade=cleared===3&&lost===0?'S':cleared===3?'A':cleared===2?'B':'C';
    LOG.push({day:D.n,concept:({ransom:'서버실 복구 훈련',cipher:'암호 해독 작전'})[(D.events.find(e=>e.mgSet)||{}).mgSet]||'계정 지키기 훈련',choice:`${M.grade}등급 · ${cleared}/3 라운드 성공`,v:M.grade==='S'||M.grade==='A'?'good':M.grade==='B'?'mid':'bad'});}
  dusk();}
/* ---- 밤 ---- */
async function dusk(){if(phase!=='day')return;started=false;
  talkOpen(null);await say(D.dusk);talkClose();
  phase='night';setQuest();alarm=true;$('night').classList.add('on');renderer.toneMappingExposure=0.85;sound.play('alert');if(navigator.vibrate)navigator.vibrate([60,60,120]);
  $('nTitle').textContent=D.night.title;$('nTitle').classList.add('on');
  await new Promise(r=>setTimeout(r,1800));$('nTitle').classList.remove('on');
  if(player.room==='bunker'){const x=NPCS.fix;lookAtTalk(x);}talkOpen('fix');await sayOne(D.night.alarm);talkClose();
  const R=D.night.rows,rows=D.night.keys(FL,MG[D.n]?MG[D.n].grade:'B').map(k=>R[k]&&(NOVR[k]?{...R[k],...NOVR[k]}:R[k])).filter(Boolean);
  const tot={};for(const r of rows)for(const k in r.fx)tot[k]=(tot[k]||0)+r.fx[k];for(const k in D.night.tired)tot[k]=(tot[k]||0)+D.night.tired[k];
  applyFx(tot);const worst=rows.some(r=>r.v==='bad')?'bad':rows.some(r=>r.v==='weak')?'weak':rows.some(r=>r.v==='mid')?'mid':'good';sound.play(worst==='good'?'done':'page');
  const [nt,ns]=D.night.title.split('·').map(s=>s.trim());
  await card('result',`<div class="vtop"><span class="vb" style="--v:${VERDICT[worst].color}">밤 공격 결과</span><span class="vc">${MG[D.n]?'그날 고른 선택과 훈련 결과로 정해져요':'그날 고른 선택으로 결과가 정해져요'}</span></div>
    <h3><small>${nt}</small>${ns}</h3>
    <div class="nrow${rows.length>2?' two':''}">${rows.map(r=>`<div style="--v:${VERDICT[r.v].color}"><b>${r.h}<em>${VERDICT[r.v].label}</em></b>${r.why.map(w=>`<span style="display:block;font:500 12.5px/1.65 var(--body);color:#e8e4f5;word-break:keep-all">${w}</span>`).join('')}</div>`).join('')}</div>
    ${chipsHTML(tot)}<p class="next">밤을 새우느라 체력이 조금 줄었어요.</p>`,VERDICT[worst].color,['아침까지 버티기']);
  alarm=false;$('night').classList.remove('on');renderer.toneMappingExposure=1.2;
  if(ST.S<=0||ST.E<=0)return showEnding('E0');report();}
function report(){phase='end';const L=LOG.filter(l=>l.day===D.n);
  const bars=[['S','보안','#5aa8ff'],['T','신뢰','#ffcf6a'],['E','체력','#5ef2b0']].map(([k,n,c])=>`<div style="--c:${c}">${n}<u>${ST[k]}</u><em><i style="width:${ST[k]}%"></i></em></div>`).join('');
  const list=L.map(l=>`<div style="--v:${VERDICT[l.v].color}"><em>${VERDICT[l.v].label}</em><span>${l.concept} · ${l.choice}</span></div>`).join('');
  const good=L.filter(l=>l.v==='good').length,first=D.n===1,hasNext=!!DAYS[D.n+1],fin=!!D.final;
  card('report',`<div class="vtop"><span class="vb" style="--v:#b39cff">${D.n}일차 끝</span><span class="vc">${D.title.split('·')[1].trim()}</span></div>
    <h3><small>오늘의 보고</small>${good===L.length?(first?'첫날을 깔끔하게 지켜 냈어요':'오늘도 깔끔하게 지켜 냈어요'):good?(first?'첫날을 무사히 넘겼어요':'오늘도 무사히 넘겼어요'):(first?'첫날부터 아슬아슬했어요':'아슬아슬한 하루였어요')}</h3>
    <div class="sbars">${bars}</div><div class="slist">${list}</div>
    <p class="next">${fin?'7일 동안의 선택으로 엔딩이 정해졌어요.':hasNext?(D.n+1)+'일차 「'+DAYS[D.n+1].title.split('·')[1].trim()+'」로 이어져요.':(D.next||'')+' 다시 하면 대사와 선택지 순서, 패치가 있는 자리가 바뀌어요.'}</p>`,'#b39cff',fin?['처음 화면','엔딩 보기']:hasNext?['처음 화면',(D.n+1)+'일차로']:['처음 화면','다시 하기'],{0:'한 번 더 누르면 처음 화면'})
  .then(i=>{if(i===0)goHome();else if(fin)showEnding(pickEnding());else if(hasNext)startDay(D.n+1);else location.reload();});}
/* ---- 엔딩: 위에서부터 먼저 맞는 조건 ---- */
function pickEnding(){const S=ST.S,T=ST.T,E=ST.E,ctrl=['scold','ignore','fire'].filter(f=>FL[f]).length;
  if(S<=0||E<=0)return 'E0';if(S<35)return 'E5';if(FL.wire||FL.pay)return 'E6';
  if((FL.share||FL.allaccess)&&(FL.plug||BAG.includes('memo'))&&S<70)return 'E7';
  if(E<20)return 'E9';if(AI>=5)return 'E3';if(ctrl>=3&&T<55)return 'E8';
  if(S>=75&&T>=70&&E>=30)return 'E1';if(T>=65)return 'E2';return 'E4';}
function showEnding(id){phase='end';started=false;store.clear();const e=ENDINGS.find(x=>x.id===id)||ENDINGS[3];store.seeEnding(id);
  const n=store.endings().length;sound.play(['E1','E2','E4'].includes(id)?'win':'lose');
  const bars=[['S','보안','#5aa8ff'],['T','신뢰','#ffcf6a'],['E','체력','#5ef2b0']].map(([k,nm,c])=>`<div style="--c:${c}">${nm}<u>${ST[k]}</u><em><i style="width:${ST[k]}%"></i></em></div>`).join('');
  card('report',`<div class="endv"><img src="${e.img}" alt=""><div><div class="vtop"><span class="vb" style="--v:#ffd66e">엔딩</span><span class="vc">${id==='E0'?D.n+'일차에서 멈췄어요':'7일 동안의 선택'} · 도감 ${n}/10</span></div>
    <h3>${e.title}</h3><p class="etx">${e.text}</p><div class="sbars">${bars}</div>${AI?`<p class="next">AI에 맡긴 결정 ${AI}번</p>`:''}</div></div>`,'#ffd66e',['처음 화면','처음부터 다시','엔딩 크레딧'])
  .then(i=>{if(i===0)goHome();else if(i===2)goHome('credits=1');else location.reload();});}
/* ---- 가방에서 바로 쓰기 ---- */
function popClose(){$('itemPop').classList.remove('on');}
function nearSpot(kind){const p=player.root.position;if(player.room!=='bunker')return null;
  if(kind==='bunk')return Math.hypot(p.x-7.0,p.z-3.4)<2.4?'bunk':null;
  if(Math.hypot(p.x-4.6,p.z-3.0+6)<1.9)return 'iso';
  if(Math.hypot(p.x-0,p.z+3.4)<2.6)return 'pc';return null;}
function showItem(id,btn){const g=GEAR[id],u=USE[id],left=u&&u.uses?u.uses-(USED[id]||0):0;
  let body=`<div class="top"><img src="${gearIcon(id)}" alt=""><b>${g.name}</b></div><p>${g.desc}</p>`;
  if(g.kind==='gear')body+='<p class="k">미니게임 시작 화면에서 꺼내 쓰면 기회나 시간을 더 줘요.</p>';
  else if(id==='mkey')body+='<p class="k">서버실 문을 여는 관리자 키예요.</p>';
  else if(u&&u.none)body+=`<p class="k">${u.none}</p>`;
  else if(u)body+=`<button type="button" data-id="${id}" class="${u.trap?'trap':''}" ${left>0&&phase==='day'?'':'disabled'}>${left>0?(phase==='day'?(id==='lostusb'?'PC에 꽂기':'쓰기')+(u.uses>1?` · ${left}번 남음`:''):'벙커에서 쓸 수 있어요'):'다 썼어요'}</button>`;
  const el=$('itemPop');el.innerHTML=body;const r=$('bag').getBoundingClientRect();el.style.top=(r.bottom+6)+'px';el.style.right=(innerWidth-r.right)+'px';el.classList.add('on');}
$('itemPop').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const id=b.dataset.id,u=USE[id];
  const at=nearSpot(u.near==='bunk'?'bunk':'pc');
  if(u.near==='bunk'&&at!=='bunk'){sound.play('page');return toast(u.need);}
  if(u.near==='pc'&&!at){sound.play('page');return toast(u.need);}
  USED[id]=(USED[id]||0)+1;if(USED[id]>=u.uses){BAG.splice(BAG.indexOf(id),1);$('bBag').querySelector('.n').textContent=BAG.length;}
  popClose();bagOpen(false);
  if(id==='lostusb'){started=false;if(at==='iso'){applyFx({S:5});FL.usbIso=true;LOG.push({day:D.n,concept:'저장 매체 보안',choice:'주운 USB를 격리 PC에서 열었다',v:'good'});
      await resultCard({v:'good',concept:'저장 매체 보안',choice:'주운 USB를 격리 PC에 꽂았다',why:['인터넷이 끊긴 격리 PC에서 열어 봤어요.','안에 무엇이 있어도 다른 장비로 퍼지지 않아요.','낯선 실행 파일 하나뿐이라 바로 지웠어요.'],fx:{S:5}});}
    else{applyFx(u.fx);FL.usb=true;LOG.push({day:D.n,concept:'저장 매체 보안',choice:'주운 USB를 관제 PC에 꽂았다',v:'bad'});
      await resultCard({v:'bad',concept:'저장 매체 보안',choice:'주운 USB를 관제 PC에 꽂았다',why:u.why,fx:u.fx});}
    started=true;return;}
  applyFx(u.fx);sound.play('done');toast(u.ok+' · 체력 +'+u.fx.E);});

/* ================= 이동 ================= */
function step(dt){const p=player.root.position;if(player.busy>0){player.moving=0;return;}
  let ix=joy.dx,iz=joy.dy;if(keys.KeyA||keys.ArrowLeft)ix=-1;if(keys.KeyD||keys.ArrowRight)ix=1;if(keys.KeyW||keys.ArrowUp)iz=-1;if(keys.KeyS||keys.ArrowDown)iz=1;
  if(fading||!started)ix=iz=0;const mag=Math.min(1,Math.hypot(ix,iz));let moved=0;
  if(mag>0.15){player.gait=mag>0.7?'run':'walk';
    const sp=(player.gait==='run'?player.info.speed:player.info.walkSpeed)*dt,dx=ix/Math.hypot(ix,iz),dz=iz/Math.hypot(ix,iz);
    const nx=p.x+dx*sp,nz=p.z+dz*sp;if(!blocked(nx,p.z,player)){p.x=nx;moved++;}if(!blocked(p.x,nz,player)){p.z=nz;moved++;}
    const want=Math.atan2(dx,dz);let diff=((want-player.heading+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;player.heading+=diff*Math.min(1,dt*12);}
  player.moving=moved?1:Math.max(0,player.moving-dt*8);player.root.rotation.y=player.heading;}

/* ================= 카메라 (PC판처럼 비스듬히 위에서) ================= */
const camTarget=new THREE.Vector3(),camPos=new THREE.Vector3();let camSnap=true;
function updateCamera(dt){const p=player.root.position,c=cur.cam,asp=innerWidth/innerHeight,f=Math.pow(Math.max(1,1.95/asp),0.9);
  const tgt=focus?new THREE.Vector3(focus.x,0.5,focus.z):new THREE.Vector3(THREE.MathUtils.clamp(p.x,-cur.clampX,cur.clampX),0.4,THREE.MathUtils.clamp(p.z,-cur.clampZ,cur.clampZ));
  const zk=focus?focus.k:1,off=new THREE.Vector3(0,c.h*f*zk,c.d*f*zk);const k=camSnap?1:Math.min(1,dt*(focus?2.6:4));camSnap=false;
  camTarget.lerp(tgt,k);camPos.lerp(tgt.clone().add(off),k);camera.position.copy(camPos);camera.lookAt(camTarget);}

/* ================= loop ================= */
const clock=new THREE.Clock();
function loop(){const dt=paused?(clock.getDelta(),0):Math.min(clock.getDelta(),0.05),t=clock.elapsedTime;
  if(stairHolo&&stairHolo.g.visible){stairHolo.m.material.opacity=0.78+Math.sin(t*7)*0.1+(Math.random()<0.03?-0.35:0);stairHolo.sc.position.y=-0.85+((t*0.55)%1)*1.7;}
  step(dt);for(const k in chars)animateChar(chars[k],dt);
  player.ring.material.opacity=0.55+0.3*Math.sin(t*4);
  if(running&&left>0){const pn=Math.ceil(left);left=Math.max(0,left-dt);const nn=Math.ceil(left);if(nn<pn&&nn>=1&&nn<=5)sound.play('tick');if(left===0)showReview();tEl.textContent=left.toFixed(1);tEl.classList.toggle('low',left<=10);}
  /* 경광등 */
  const on=(running&&left>0)||alarm,pulse=Math.pow(0.5+0.5*Math.sin(t*5.5),2);
  for(const s of cur.sirens){s.spin.visible=on;if(on){s.spin.rotation.y+=dt*4.2;const q=Math.pow(0.5+0.5*Math.sin(t*5.5+s.ph),2);s.domeMat.color.setRGB(1,0.16,0.1).multiplyScalar(1.5+4*q);s.fl.material.opacity=0.18+0.5*q;}
    else{s.domeMat.color.setRGB(0.4,0.05,0.04);s.fl.material.opacity=0;}}
  beamMat.uniforms.uK.value=0.75+0.35*pulse;
  for(const fn of cur.tick)fn(dt,t);
  {const M=cur.mote;for(let i=0;i<M.n;i++){let y=M.pos[i*3+1]+dt*(0.08+0.06*Math.sin(M.seed[i]));if(y>2.7)y=0.05;M.pos[i*3+1]=y;M.pos[i*3]+=Math.sin(t*0.5+M.seed[i])*dt*0.03;}M.geo.attributes.position.needsUpdate=true;}
  /* 장비 둥실 + 가까운 것 */
  const p=player.root.position;nearGear=null;let bd=1.35;
  cur.gear.forEach((g,i)=>{if(g.taken)return;const d=Math.hypot(g.x-p.x,g.z-p.z);if(d<bd&&player.busy<=0){bd=d;nearGear=g;}});
  cur.gear.forEach((g,i)=>{if(g.taken)return;const nr=g===nearGear;g.holo.position.y=1.05+Math.sin(t*1.8+i)*0.06;g.obj.rotation.y=Math.sin(t*0.6+i)*0.35;
    g.ring.scale.setScalar(nr?1+0.12*Math.sin(t*6):1);g.holo.scale.setScalar(0.62*(nr?1.15:1));g.beam.material.opacity=nr?0.3:0.16;
    g.halo.position.y=g.halo2.position.y=g.holo.position.y;g.halo.rotation.set(Math.PI/2+Math.sin(t*0.9+i)*0.35,t*0.7+i,0);g.halo2.rotation.set(Math.PI/2-0.5,0,-t*1.3-i);});
  updateNPCs(dt,t);nearNPC=null;
  checkAuto(t);if(phase==='day'&&!talking){let bn=99;for(const k in NPCS){const n=NPCS[k];if(n.room!==cur.id||!n.root.visible)continue;const s=npcSpot(n),d=Math.hypot(s.x-p.x,s.z-p.z),lim=k==='fix'?1.9:k==='patch'?1.1:1.5;if(d<lim&&d<bn){bn=d;nearNPC=n;}}}
  /* 문 */
  near=null;for(const d of cur.doors){const dd=Math.hypot(p.x-d.px,p.z-d.pz);const hot=dd<1.2;if(hot)near=d;d.lit.material.opacity=0.16+0.06*Math.sin(t*3)+(hot?0.22:0);d.pool.material.opacity=hot?0.7:0.35;}
  nearRest=null;if(phase==='day'&&cur.id==='bunker'&&!nearNPC&&!nearGear){let bd=0.95;for(const r of REST){const d=Math.hypot(r.x-p.x,r.z-p.z);if(d<bd){bd=d;nearRest=r;}}}
  if(nearGear||nearNPC||nearRest)near=null;
  $('act').classList.toggle('hot',!!(near||nearGear||nearNPC||nearRest));
  $('actTx').textContent=nearRest?nearRest.label:nearNPC?(nearNPC.key==='patch'?'쓰다듬기':D&&D.events.some(e=>e.npc===nearNPC.key&&!e.auto&&evReady(e))?'대화':'말 걸기'):nearGear?'챙기기':near?((near.lock&&!player.info.admin)||(phase!=='prep'&&near.to==='lobby'&&!needLobby())||(phase!=='prep'&&cur.id==='lobby'&&near.to!=='bunker')||(phase==='prep'&&near.to==='bunker')?'잠김':near.face==='s'?'나가기':'들어가기'):'조사';
  /* 동료가 가까우면 바라봄 */
  if(partner.room===player.room&&partner.busy<=0){const pp=partner.root.position;if(p.distanceTo(pp)<3.2){const want=Math.atan2(p.x-pp.x,p.z-pp.z);let df=((want-partner.heading+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;partner.heading+=df*Math.min(1,dt*3);partner.root.rotation.y=partner.heading;}}
  {const mu=musicNow();if(mu!==lastMus&&audioOn){lastMus=mu;bgm.mode(mu);}}
  updateCamera(dt);composer.render();requestAnimationFrame(loop);}

/* ================= 시작 ================= */
try{const [gj,gh]=await Promise.all([loadModel('juho'),loadModel('harin')]);chars.juho=makeChar('juho',gj);chars.harin=makeChar('harin',gh);}
catch(e){console.error(e);$('load').querySelector('div').textContent='캐릭터를 불러오지 못했어요. 새로고침해 주세요';throw e;}
player=chars.juho;partner=chars.harin;
placeAt(player,'lobby');partner.room='lobby';{const s=ROOMS.lobby.partner;partner.root.position.set(s[0],0,s[1]);partner.heading=s[2];partner.root.rotation.y=s[2];}
partner.ring.visible=false;$('swapImg').src='assets/face/chaerin.webp';
showRoom('lobby');refreshBadges();
makeFix();placeCat();facilityP=loadFacility().catch(e=>{console.warn('facility',e);return null;});
$('load').classList.add('off');
const CONT=new URLSearchParams(location.search).has('cont')?store.load():null;
if(CONT&&CONT.mobile&&DAYS[CONT.day]){
  /* 저장한 날 아침부터 이어서 해요 */
  Object.assign(ST,CONT.ST||{});Object.assign(FL,CONT.FL||{});LOG.push(...(CONT.LOG||[]));BAG.push(...(CONT.BAG||[]));Object.assign(USED,CONT.USED||{});AI=CONT.AI||0;
  for(const k in (CONT.MG||{}))MG[k]=CONT.MG[k];
  if(CONT.who==='harin'){player=chars.harin;partner=chars.juho;$('swapImg').src='assets/face/boan.webp';player.ring.visible=true;partner.ring.visible=false;}
  reviewed=true;openStairs();for(const r of Object.values(ROOMS))r.gear.forEach(g=>{g.taken=true;g.g.visible=false;});left=0;tEl.textContent='0.0';
  renderStats();refreshBadges();$('bBag').querySelector('.n').textContent=BAG.length;renderBag();wakeAudio();startDay(CONT.day);
}else $('ready').classList.remove('off');
/* 준비 완료 → 3·2·1 → 시작! → 60초 */
$('readyGo').onclick=()=>{wakeAudio();sound.play('click');$('ready').classList.add('off');
  const el=$('count');const show=(t,go)=>{el.innerHTML='<span'+(go?' class="go"':'')+'>'+t+'</span>';};
  [3,2,1].forEach((n,i)=>setTimeout(()=>{show(n);sound.play('tick');if(navigator.vibrate)navigator.vibrate(20);},i*900));
  setTimeout(()=>{show('시작!',true);sound.play('alert');setTimeout(()=>sound.play('go'),200);if(navigator.vibrate)navigator.vibrate([40,40,80]);
    started=true;startTimer();toast('왼쪽 화면을 누르면 조이스틱이 나타나요');},2700);
  setTimeout(()=>{el.innerHTML='';},3600);};
window.__dbg={get player(){return player},get partner(){return partner},ROOMS,go,setLeft:v=>{left=v;},ST,FL,NPCS,DAY1,get phase(){return phase},get D(){return D},startDay,FLAGS:FL,MG,BAG,get nearNPC(){return nearNPC},get started(){return started},get talking(){return talking},get fading(){return fading}};
requestAnimationFrame(loop);
