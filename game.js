"use strict";
const W=450,H=930,O={x:262,y:653},LEN=600,$=s=>document.querySelector(s);
const cv=$('#c'),g=cv.getContext('2d'),box=$('#game');
const store={get(k,d){try{return localStorage.getItem(k)??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
function fit(){const h=Math.min(innerHeight,innerWidth*H/W),w=h*W/H,r=devicePixelRatio||1;box.style.width=w+'px';box.style.height=h+'px';cv.width=w*r;cv.height=h*r}
addEventListener('resize',fit);fit();

/* ---------- audio: slices of the reference recording ---------- */
let ac,out,rec,loopGain,soundOn=true,voices=[],pick=0;
const KILLS=[[3.38,3.1],[8.85,2.8],[12.52,3],[18.85,2.85],[24.25,2.1]];
function audio(){
 if(ac){ac.resume();return}
 const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
 ac=new A();out=ac.createGain();out.connect(ac.destination);out.gain.value=soundOn?1:0;
 fetch('assets/sound.mp3').then(r=>r.arrayBuffer()).then(data=>ac.decodeAudioData(data,buf=>{rec=buf;

  const s=ac.createBufferSource();s.buffer=buf;s.loop=true;s.loopStart=11.45;s.loopEnd=12.35;
  loopGain=ac.createGain();loopGain.gain.value=0;s.connect(loopGain).connect(out);s.start(0,11.45)})).catch(e=>console.warn('Sound failed to load',e));
}
function clip(at,dur,vol=1){
 if(!rec)return;const t=ac.currentTime,s=ac.createBufferSource(),v=ac.createGain();s.buffer=rec;
 v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(vol,t+.02);v.gain.setValueAtTime(vol,t+dur-.25);v.gain.linearRampToValueAtTime(0,t+dur);
 s.connect(v).connect(out);s.start(t,at,dur);voices.push([s,v]);if(voices.length>3)hush(voices.shift())
}
function hush([s,v]){v.gain.cancelScheduledValues(ac.currentTime);v.gain.setTargetAtTime(0,ac.currentTime,.05);s.stop(ac.currentTime+.3)}
function stopClips(){if(ac){voices.forEach(hush);voices=[]}}
function buzz(v){if(loopGain)loopGain.gain.value=v}
function tone(f0,f1,dur,type='square',vol=.12,delay=0){
 if(!ac)return;const t=ac.currentTime+delay,o=ac.createOscillator(),v=ac.createGain();o.type=type;
 o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);
 v.gain.setValueAtTime(vol,t);v.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(v).connect(out);o.start(t);o.stop(t+dur);
}
const sfx={
 kill(){voices.forEach(hush);voices=[];clip(...KILLS[pick++%KILLS.length])},
 near(){clip(2.55,.85,.9)},
 bite(){tone(300,70,.4,'sawtooth',.2);tone(520,330,.5,'triangle',.16,.15)},
 win(){[523,659,784,1047].forEach((f,i)=>tone(f,f,.3,'triangle',.15,i*.16+1.6))}
};

/* ---------- state ---------- */
let state='menu',night=1,kills,bites,total=+store.get('mn.total',0)||0,m,wait,aim=null,angle=-1.5,aiming=false,cool=0,beam=null,parts=[],pops=[],hurt=0,clock=0,pull=store.get('mn.pull','1')==='1',face=null;
const hero=new Image();hero.onload=()=>{face=face||hero};hero.src='assets/head.png';
const need=()=>4+night*2;
function show(s){state=s;for(const id of['menu','paused','over','win'])$('#'+id).hidden=id!==s;$('#quit').hidden=$('#pause').hidden=s==='menu';aiming=false;if(s!=='play'){buzz(0);if(s==='menu'||s==='paused')stopClips()}labels()}
function labels(){document.querySelectorAll('[data-a=sound]').forEach(b=>b.textContent='Sound: '+(soundOn?'on':'off'));$('[data-a=aim]').textContent='Aim: '+(pull?'pull back':'point at target');$('[data-a=start]').textContent='Start night '+night}
function start(){kills=0;bites=0;m=null;wait=.8;beam=null;parts=[];pops=[];hurt=0;cool=0;show('play')}
function spawn(){const d=Math.random()<.5?1:-1;m={x:d>0?-30:W+30,y:150+Math.random()*270,base:0,dir:d,speed:85+night*14+Math.random()*25,t:Math.random()*9,passes:0,dive:false};m.base=m.y;sfx.near()}
const acts={start,restart:start,next(){night++;start()},resume:()=>show('play'),menu(){m=null;show('menu')},
 sound(){soundOn=!soundOn;if(out)out.gain.value=soundOn?1:0;labels()},aim(){pull=!pull;store.set('mn.pull',pull?'1':'0');labels()}};
document.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{audio();acts[b.dataset.a]()});
$('#pause').onclick=()=>{if(state==='play')show('paused');else if(state==='paused')show('play')};
$('#quit').onclick=()=>acts.menu();
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')show('paused')});
$('#photo').onchange=e=>{const f=e.target.files[0];if(!f)return;const i=new Image();i.onload=()=>{face=i;URL.revokeObjectURL(i.src)};i.src=URL.createObjectURL(f)};

/* ---------- input ---------- */
function point(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
function steer(p){const dx=(p.x-O.x)*(pull?-1:1),dy=(p.y-O.y)*(pull?-1:1);aim=Math.hypot(dx,dy)>14?Math.atan2(dy,dx):null;if(aim!==null)angle=aim}
cv.onpointerdown=e=>{if(state!=='play')return;audio();cv.setPointerCapture(e.pointerId);aiming=true;steer(point(e))};
cv.onpointermove=e=>{if(aiming)steer(point(e))};
cv.onpointerup=e=>{if(!aiming)return;steer(point(e));aiming=false;if(aim!==null)shoot()};
cv.onpointercancel=()=>aiming=false;
addEventListener('keydown',e=>{
 if(e.key==='p'||e.key==='Escape'){$('#pause').onclick();return}
 if(state!=='play')return;
 if(e.key==='ArrowLeft'){angle-=.035;aiming=true}else if(e.key==='ArrowRight'){angle+=.035;aiming=true}
 else if(e.key===' '){e.preventDefault();aim=angle;aiming=false;shoot()}
});
function shoot(){
 if(cool>0||state!=='play')return;cool=.4;
 const ux=Math.cos(angle),uy=Math.sin(angle);let len=1000,hit=false;
 if(m){const dx=m.x-O.x,dy=m.y-O.y,along=dx*ux+dy*uy;
  if(along>0&&Math.abs(dx*uy-dy*ux)<27&&m.x>0&&m.x<W){hit=true;len=along}}
 beam={x:O.x+ux*len,y:O.y+uy*len,life:.3};
 if(!hit)return;
 sfx.kill();kills++;total++;store.set('mn.total',total);
 pops.push({x:m.x,y:m.y-28,life:1});
 for(let i=0;i<34;i++){const a=Math.random()*7,s=30+Math.random()*150;parts.push({x:m.x,y:m.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.5+Math.random()*.6,r:1.5+Math.random()*3,c:['#b3121b','#1b1412','#f08a24','#f4c430'][i%4]})}
 parts.push({ring:true,x:m.x,y:m.y,life:.5});
 m=null;wait=.9+Math.random()*1.2;
 if(kills>=need()){sfx.win();$('#winText').textContent=`Night ${night} survived with ${3-bites} of 3 bites to spare.`;setTimeout(()=>{if(state==='play')show('win')},900);wait=99}
}

/* ---------- update ---------- */
function update(dt){
 clock+=dt;cool-=dt;hurt-=dt;
 if(beam&&(beam.life-=dt)<=0)beam=null;
 parts=parts.filter(p=>(p.life-=dt)>0);for(const p of parts)if(!p.ring){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.95;p.vy=p.vy*.95+90*dt}
 pops=pops.filter(p=>(p.life-=dt)>0);pops.forEach(p=>p.y-=18*dt);
 if(!m){buzz(.35);if((wait-=dt)<=0)spawn();return}
 m.t+=dt;
 const hx=132,hy=632;
 if(m.dive){const dx=hx-m.x,dy=hy-m.y,d=Math.hypot(dx,dy),v=(55+night*9)*dt;
  m.dir=dx>0?1:-1;m.x+=dx/d*v+Math.sin(m.t*11)*1.3;m.y+=dy/d*v+Math.cos(m.t*9);
  if(d<20){bites++;hurt=1;sfx.bite();m=null;wait=1.6;
   if(bites>=3){$('#overText').textContent=`You zapped ${kills} of ${need()} on night ${night}.`;show('over')}return}
 }else{m.x+=m.dir*m.speed*dt;m.y=m.base+Math.sin(m.t*3.1)*18+Math.sin(m.t*7.7)*6;
  if(m.dir>0?m.x>W+40:m.x<-40){m.dir*=-1;m.passes++;m.base=150+Math.random()*270}
  if(m.passes>=2&&Math.abs(m.x-W/2)<90)m.dive=true}
 buzz(m.x>0&&m.x<W?(m.dive?1.8:1):.5)
}

/* ---------- drawing ---------- */
function path(pts,fill,w=6,close=true){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));if(close)g.closePath();if(fill){g.fillStyle=fill;g.fill()}g.strokeStyle='#121014';g.lineWidth=w;g.stroke()}
function oval(x,y,rx,ry,c,rot=0){g.beginPath();g.ellipse(x,y,rx,ry,rot,0,7);g.fillStyle=c;g.fill()}
function bed(){
 path([[96,600],[206,556],[207,640],[99,690]],'#f4eef0');          // headboard
 path([[110,611],[190,577],[191,625],[112,663]],'#35373b',3);      // pillow
 path([[96,690],[175,650],[382,682],[345,730]],'#8d8b92');         // mattress
 path([[96,690],[345,730],[345,757],[100,718]],'#77757d');
 path([[345,730],[382,682],[382,708],[345,757]],'#605e66');
 for(const[x,y,h]of[[96,600,142],[207,556,90],[345,725,48],[382,680,42]])path([[x,y],[x,y+h]],null,8,false);
 path([[137,675],[190,638],[226,650],[190,706],[145,700]],'#2f5550',3); // blanket
 const s=Math.sin(clock*2)*1.5;
 path([[176,662],[270,680+s],[345,694]],null,4,false);
 path([[270,680+s],[300,697],[352,707]],null,4,false);
 path([[194,658],[235,655+s],[262,653+s]],null,4,false);
 path([[188,672],[225,691+s],[260,668+s]],null,4,false);
 head(166,630+s);
}
function head(x,y){
 g.save();g.translate(x,y);g.rotate(.12);
 if(face){const k=76/face.height;g.drawImage(face,-face.width*k/2,-40,face.width*k,face.height*k);g.restore();return}
 oval(0,0,30,35,'#c98e68');oval(-2,-25,33,17,'#3a2a22',-.15);oval(-22,-12,11,18,'#3a2a22',.2);
 g.strokeStyle='#1c1412';g.lineWidth=2.5;
 for(const ex of[-11,13]){g.beginPath();g.arc(ex,-3,10,0,7);g.stroke();
  if(hurt>0){oval(ex,-3,5,5,'#fff');oval(ex,-3,2.5,2.5,'#111')}else{g.beginPath();g.arc(ex,-5,5,.3,2.8);g.stroke()}}
 g.beginPath();g.moveTo(-1,-4);g.lineTo(3,-4);g.stroke();
 oval(2,19,11,hurt>0?10:4+Math.sin(clock*2)*2,'#59201f');g.restore();
}
function mosquito(){
 g.save();g.translate(m.x,m.y);g.scale(m.dir*.85,.85);
 const flap=Math.sin(clock*70)*.5;
 g.strokeStyle='#1a1516';g.lineWidth=1.6;
 for(const[a,b,c]of[[-2,-13,17],[3,1,20],[7,15,15]]){g.beginPath();g.moveTo(3,2);g.lineTo(a,11);g.lineTo(b,c);g.stroke()}
 oval(-13,3,13,6,'#c4151c',-.3);oval(3,0,7,6,'#1a1516');oval(12,-1,6,6,'#1a1516');oval(14,-3,2,2,'#fff');
 path([[16,1],[26,9]],null,1.6,false);
 oval(-6,-10,14,4.5,'rgba(120,140,165,.45)',.45+flap);oval(1,-11,12,4,'rgba(150,165,190,.4)',1+flap);
 g.restore();
}
function text(s,x,y,size,weight=400){g.fillStyle='#1b1a20';g.font=`${weight} ${size}px Roboto,system-ui,sans-serif`;g.textAlign='center';g.fillText(s,x,y)}
function draw(){
 g.setTransform(cv.width/W,0,0,cv.height/H,0,0);
 const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#eedbe1');bg.addColorStop(.45,'#e6dde5');bg.addColorStop(1,'#c9bcc5');g.fillStyle=bg;g.fillRect(0,0,W,H);
 g.save();g.translate(245,648);g.scale(.96,.94);g.translate(-245,-658);bed();g.restore();
 if(state==='menu')return;
 if(aiming){const ux=Math.cos(angle),uy=Math.sin(angle);g.setLineDash([11,8]);path([[O.x,O.y],[O.x+ux*LEN,O.y+uy*LEN]],null,3,false);g.setLineDash([]);
  g.beginPath();g.arc(O.x+ux*65,O.y+uy*65,10,0,7);g.fillStyle='#fff';g.fill();g.lineWidth=3;g.stroke()}
 if(beam){g.globalAlpha=Math.min(1,beam.life*5);g.lineCap='round';
  for(const[c,w]of[['#e98560',9],['#ffc9a0',3]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(O.x,O.y);g.lineTo(beam.x,beam.y);g.stroke()}
  oval(O.x,O.y,9,9,'#f2a31b');g.globalAlpha=1}
 if(m)mosquito();
 for(const p of parts){g.globalAlpha=Math.min(1,p.life*2);
  if(p.ring){g.beginPath();g.arc(p.x,p.y,20+(.5-p.life)*50,0,7);g.strokeStyle='#f0a030';g.lineWidth=4;g.stroke()}else oval(p.x,p.y,p.r,p.r,p.c)}
 for(const p of pops){g.globalAlpha=p.life;text('+1',p.x,p.y,27,500)}
 g.globalAlpha=1;
 text(total,W/2,155,38,500);text('TOTAL KILLS',W/2,180,15);
 text(`Night ${night}: ${kills}/${need()}   ${'♥'.repeat(Math.max(0,3-bites))}`,W/2,H-45,19,500);
 if(hurt>0){g.fillStyle=`rgba(200,20,30,${hurt*.3})`;g.fillRect(0,0,W,H);text('Ouch!',135,540,30,700)}
}
let last=performance.now();
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(state==='play')update(dt);draw();requestAnimationFrame(loop)}
show('menu');requestAnimationFrame(loop);
