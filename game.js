const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let W=0,H=0,DPR=1,last=0,started=false,gameOver=false;
let time=0,shake=0,flash=0,day=1,score=0,seeds=8,selected=0,level=1;
const keys={};
const player={x:0,y:0,r:16,hp:100,inv:0,attack:0,facing:{x:0,y:1}};
let enemies=[],plots=[],particles=[],floaters=[],buildings=[],clouds=[];

const crops=[
  {name:'Moonradish',icon:'●',color:'#ad96ff',seed:'#a99aee',need:5},
  {name:'Sunleaf',icon:'♠',color:'#67df9c',seed:'#6fc58a',need:7},
  {name:'Ghost Bean',icon:'◆',color:'#77cfe8',seed:'#75bed2',need:9}
];

function resize(){
  DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;
  canvas.width=W*DPR;canvas.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0);
  initPlots();
}
addEventListener('resize',resize);

function initPlots(){
  plots=[];
  const cx=W/2, cy=H*.57, spacing=Math.min(118,W*.13), z=spacing*.58;
  for(let row=-1;row<=2;row++) for(let col=-2;col<=1;col++){
    plots.push({gx:col*.9, gy:row*.9, cx:cx+col*spacing, cy:cy+row*z, crop:-1,growth:0,pulse:0});
  }
  buildings=[
    {cx:cx-W*.28,cy:cy-H*.20,type:'house'},
    {cx:cx+W*.31,cy:cy-H*.16,type:'shed'},
    {cx:cx-W*.38,cy:cy+H*.17,type:'well'}
  ];
}

function spawnWave(){
  const count=3+level;
  for(let i=0;i<count;i++){
    const side=i%4;
    let x,y;
    if(side===0){x=W*(.12+Math.random()*.76);y=115}
    else if(side===1){x=W*(.12+Math.random()*.76);y=H-95}
    else if(side===2){x=25;y=180+Math.random()*Math.max(100,H-300)}
    else{x=W-25;y=180+Math.random()*Math.max(100,H-300)}
    enemies.push({x,y,r:18,hp:38+level*10,maxhp:38+level*10,spd:34+level*4,phase:Math.random()*6,hit:0,kind:i%3});
  }
}

function restart(){
  day=1;level=1;score=0;seeds=8;selected=0;gameOver=false;
  player.x=W/2;player.y=H*.60;player.hp=100;player.inv=0;player.attack=0;
  enemies=[];particles=[];floaters=[];spawnWave();
}

function addParticle(x,y,c,n=8){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-0.5)*130,vy:(Math.random()-0.5)*100-30,a:1,c,r:1+Math.random()*3})}
function addFloat(x,y,text,c='#f7edb4'){floaters.push({x,y,text,c,a:1})}

addEventListener('keydown',e=>{
  const k=e.key.toLowerCase(); keys[k]=true;
  if(!started){started=true;return}
  if(gameOver&&k==='r')restart();
  if(k===' '||k==='e')action();
  if(k==='1')selected=0;if(k==='2')selected=1;if(k==='3')selected=2;
});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);

canvas.addEventListener('pointerdown',e=>{
  if(!started){started=true;return}
  if(gameOver){restart();return}
  const r=canvas.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.bottom+canvas.getBoundingClientRect().height;
  const ux=e.clientX-r.left, uy=e.clientY-r.top;
  if(uy>H-66){const i=Math.floor(ux/(W/3));if(i>=0&&i<3)selected=i;return}
  player.facing.x=ux>player.x?1:-1;player.facing.y=uy>player.y?.65:-.65;
  action();
});

function action(){
  if(!started||gameOver||player.attack>0)return;
  player.attack=.28;
  for(const en of enemies){
    const dx=en.x-player.x,dy=en.y-player.y,d=Math.hypot(dx,dy);
    const dot=d?(dx/d)*player.facing.x+(dy/d)*player.facing.y:0;
    if(d<78&&dot>.05){
      en.hp-=34+level*3;en.hit=.18;en.x+=player.facing.x*18;en.y+=player.facing.y*18;
      shake=5;flash=.07;addParticle(en.x,en.y,'#e7ffc9',9);
    }
  }
}

function plantOrHarvest(){
  if(seeds<=0)return;
  let target=null,best=90;
  for(const p of plots){const d=Math.hypot(p.cx-player.x,p.cy-player.y);if(d<best){best=d;target=p}}
  if(!target)return;
  if(target.crop<0){seeds--;target.crop=selected;target.growth=0;target.pulse=.25;addParticle(target.cx,target.cy,crops[selected].seed,7)}
  else if(target.growth>=crops[target.crop].need){seeds+=2;score+=150;target.crop=-1;target.growth=0;target.pulse=.3;addParticle(target.cx,target.cy,'#fff1a8',14);addFloat(target.cx,target.cy-20,'+2 SEEDS')}
}
addEventListener('keydown',e=>{if(e.key.toLowerCase()==='f')plantOrHarvest()});

function update(dt){
  time+=dt;
  if(!started||gameOver)return;
  let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
  let dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
  const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
  if(dx||dy){player.facing.x=dx;player.facing.y=dy}
  player.x=Math.max(25,Math.min(W-25,player.x+dx*175*dt));
  player.y=Math.max(115,Math.min(H-78,player.y+dy*145*dt));
  player.attack=Math.max(0,player.attack-dt);player.inv=Math.max(0,player.inv-dt);shake*=.82;flash=Math.max(0,flash-dt);

  for(const en of enemies){
    let ex=player.x-en.x,ey=player.y-en.y,d=Math.hypot(ex,ey)||1;
    en.phase+=dt*4;en.hit=Math.max(0,en.hit-dt);
    en.x+=ex/d*en.spd*dt;en.y+=ey/d*en.spd*dt;
    if(d<en.r+player.r&&player.inv<=0){player.hp-=9;player.inv=.85;shake=10;flash=.16;addParticle(player.x,player.y,'#ff9b9b',12)}
  }
  for(let i=enemies.length-1;i>=0;i--)if(enemies[i].hp<=0){const en=enemies.splice(i,1)[0];seeds++;score+=100;addParticle(en.x,en.y,'#cdeec5',16);addFloat(en.x,en.y-25,'+1 SEED')}
  if(!enemies.length){level++;day++;player.hp=Math.min(100,player.hp+15);spawnWave();addFloat(W/2,H*.28,'NIGHT '+day+'  •  GARDEN AWAKENS')}
  if(player.hp<=0)gameOver=true;
  for(const p of plots){p.pulse=Math.max(0,p.pulse-dt);if(p.crop>=0)p.growth=Math.min(crops[p.crop].need,p.growth+dt*.22)}
  for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=90*dt;p.a-=dt*1.7;if(p.a<=0)particles.splice(i,1)}
  for(let i=floaters.length-1;i>=0;i--){floaters[i].y-=24*dt;floaters[i].a-=dt*.75;if(floaters[i].a<=0)floaters.splice(i,1)}
}

function roundRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}

function drawGround(){
  const horizon=105;
  ctx.fillStyle='#142630';ctx.fillRect(0,0,W,H);
  const sky=ctx.createLinearGradient(0,0,0,horizon+180);sky.addColorStop(0,'#102d3a');sky.addColorStop(.7,'#1c4650');sky.addColorStop(1,'#31554a');ctx.fillStyle=sky;ctx.fillRect(0,0,W,horizon+210);

  ctx.fillStyle='rgba(220,235,196,.12)';ctx.beginPath();ctx.arc(W*.82,68,28,0,7);ctx.fill();ctx.strokeStyle='rgba(220,235,196,.22)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(W*.82,68,37,0,7);ctx.stroke();

  ctx.fillStyle='#1a4a3a';ctx.beginPath();ctx.moveTo(0,horizon+80);ctx.quadraticCurveTo(W*.2,horizon+20,W*.42,horizon+85);ctx.quadraticCurveTo(W*.65,horizon+5,W,horizon+75);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
  ctx.fillStyle='#233f31';ctx.fillRect(0,horizon+95,W,H-horizon-95);

  ctx.strokeStyle='rgba(172,205,155,.07)';ctx.lineWidth=1;
  for(let x=-H;x<W+H;x+=46){ctx.beginPath();ctx.moveTo(W/2+(x-W/2)*.3,horizon+95);ctx.lineTo(x,H);ctx.stroke()}
  for(let y=horizon+95;y<H;y+=42){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
}

function isoPlant(p){
  ctx.save();ctx.translate(p.cx,p.cy);
  ctx.fillStyle=p.crop<0?'#5b4b36':'#72583b';ctx.beginPath();ctx.ellipse(0,0,47,24,0,0,7);ctx.fill();
  ctx.strokeStyle=p.crop<0?'#7e8061':'#9a8060';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,47,24,0,0,7);ctx.stroke();
  ctx.save();ctx.beginPath();ctx.ellipse(0,0,44,21,0,0,7);ctx.clip();ctx.strokeStyle='rgba(35,29,20,.38)';ctx.lineWidth=2;for(let i=-46;i<50;i+=14){ctx.beginPath();ctx.moveTo(i,-20);ctx.lineTo(i-18,20);ctx.stroke()}ctx.restore();
  if(p.crop>=0){
    const c=crops[p.crop],stage=p.growth/c.need;
    ctx.shadowColor=c.color;ctx.shadowBlur=10*stage;ctx.fillStyle=c.color;
    for(let i=0;i<3;i++){const a=i*2.1+time*.12,x=Math.cos(a)*12*stage,y=Math.sin(a)*8*stage-15*stage;ctx.save();ctx.translate(x,y);ctx.rotate(a*.2);ctx.beginPath();ctx.ellipse(0,0,5+stage*7,10+stage*7,0,0,7);ctx.fill();ctx.restore()}
    ctx.shadowBlur=0;
  }
  ctx.restore();
}

function drawHouse(b){
  ctx.save();ctx.translate(b.cx,b.cy);
  ctx.fillStyle='#25382f';ctx.beginPath();ctx.ellipse(0,32,75,22,0,0,7);ctx.fill();
  ctx.fillStyle='#7f6044';ctx.fillRect(-48,-30,96,62);
  ctx.fillStyle='#65462f';ctx.fillRect(-48,-30,96,12);
  ctx.fillStyle='#a18058';ctx.beginPath();ctx.moveTo(-64,-31);ctx.lineTo(-28,-68);ctx.lineTo(60,-38);ctx.lineTo(48,-20);ctx.closePath();ctx.fill();
  ctx.fillStyle='#5b4433';ctx.beginPath();ctx.moveTo(-28,-68);ctx.lineTo(17,-74);ctx.lineTo(60,-38);ctx.lineTo(-28,-31);ctx.closePath();ctx.fill();
  ctx.fillStyle='#3b2d28';ctx.fillRect(19,-20,20,52);ctx.fillStyle='#d7a86a';ctx.beginPath();ctx.arc(34,3,2,0,7);ctx.fill();
  ctx.restore();
}

function drawShed(b){ctx.save();ctx.translate(b.cx,b.cy);ctx.fillStyle='#6e573e';ctx.fillRect(-44,-22,88,48);ctx.fillStyle='#4c6b52';ctx.beginPath();ctx.moveTo(-54,-23);ctx.lineTo(-25,-52);ctx.lineTo(48,-38);ctx.lineTo(44,-20);ctx.closePath();ctx.fill();ctx.fillStyle='#392f28';ctx.fillRect(-26,-12,25,38);ctx.restore()}

function drawWell(b){ctx.save();ctx.translate(b.cx,b.cy);ctx.fillStyle='#6d7065';ctx.beginPath();ctx.ellipse(0,18,34,12,0,0,7);ctx.fill();ctx.fillStyle='#9a9b86';ctx.fillRect(-30,-8,60,28);ctx.fillStyle='#2d3d3c';ctx.beginPath();ctx.ellipse(0,-8,30,12,0,0,7);ctx.fill();ctx.fillStyle='#7b5a3d';ctx.fillRect(-35,-44,6,38);ctx.fillRect(29,-44,6,38);ctx.beginPath();ctx.moveTo(-38,-44);ctx.lineTo(32,-44);ctx.lineTo(20,-58);ctx.lineTo(-26,-58);ctx.closePath();ctx.fillStyle='#846a48';ctx.fill();ctx.restore()}

function drawPlayer(){
  ctx.save();ctx.translate(player.x,player.y);
  ctx.fillStyle='rgba(10,20,18,.45)';ctx.beginPath();ctx.ellipse(0,16,20,8,0,0,7);ctx.fill();
  ctx.fillStyle=player.inv>0?'#fff0c4':'#b7d9b5';ctx.fillRect(-13,-13,26,31);
  ctx.fillStyle='#d8be8d';ctx.beginPath();ctx.arc(0,-22,10,0,7);ctx.fill();
  ctx.fillStyle='#3e3540';ctx.fillRect(-8,-28,16,5);
  ctx.fillStyle='#6f5b44';ctx.fillRect(-11,14,8,18);ctx.fillRect(4,14,8,18);
  ctx.strokeStyle='#d4c692';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(10,-6);ctx.lineTo(10+player.facing.x*25,-6+player.facing.y*12);ctx.stroke();
  ctx.restore();
  if(player.attack>0){ctx.save();ctx.translate(player.x+player.facing.x*38,player.y+player.facing.y*20);ctx.strokeStyle='#fff3b0';ctx.lineWidth=6;ctx.beginPath();ctx.arc(0,0,28,-1.1,1.1);ctx.stroke();ctx.restore()}
}

function drawEnemy(e){
  ctx.save();ctx.translate(e.x,e.y+Math.sin(e.phase)*4);
  ctx.fillStyle='rgba(10,20,18,.38)';ctx.beginPath();ctx.ellipse(0,18,19,7,0,0,7);ctx.fill();
  ctx.shadowBlur=16;ctx.shadowColor=e.kind===0?'#98a9df':e.kind===1?'#c0a2d9':'#74cab5';ctx.fillStyle=e.kind===0?'#98a9df':e.kind===1?'#b99ad1':'#78c5b1';
  ctx.beginPath();ctx.arc(0,-5,e.r,Math.PI,0);ctx.lineTo(e.r,15);ctx.lineTo(9,9);ctx.lineTo(2,17);ctx.lineTo(-8,9);ctx.lineTo(-e.r,15);ctx.closePath();ctx.fill();ctx.shadowBlur=0;
  ctx.fillStyle='#1c2a37';ctx.beginPath();ctx.arc(-6,-7,2.5,0,7);ctx.arc(6,-7,2.5,0,7);ctx.fill();ctx.restore();
  ctx.fillStyle='#442b35';ctx.fillRect(e.x-21,e.y-e.r-15,42,5);ctx.fillStyle='#b9d69b';ctx.fillRect(e.x-21,e.y-e.r-15,42*Math.max(0,e.hp/e.maxhp),5);
}

function drawUI(){
  ctx.fillStyle='rgba(10,29,35,.94)';ctx.fillRect(0,0,W,82);
  ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillStyle='#edf0c9';ctx.font='700 18px Georgia';ctx.fillText('MOONROOT FARM',24,27);ctx.fillStyle='#9eb49d';ctx.font='13px Georgia';ctx.fillText('Night '+day+'  •  '+level+'th haunt',25,54);
  ctx.textAlign='center';ctx.fillStyle='#9db39e';ctx.fillRect(W/2-145,25,290,11);ctx.fillStyle='#ee9e8b';ctx.fillRect(W/2-145,25,290*Math.max(0,player.hp)/100,11);ctx.fillStyle='#f3e6b8';ctx.font='700 12px Georgia';ctx.fillText('HEART',W/2,54);
  ctx.textAlign='right';ctx.fillStyle='#edda91';ctx.font='700 16px Georgia';ctx.fillText('✦ '+seeds+' seeds',W-24,27);ctx.fillStyle='#a5baa5';ctx.font='13px Georgia';ctx.fillText(score+' spirit points',W-24,54);
  ctx.fillStyle='rgba(13,36,38,.98)';ctx.fillRect(0,H-66,W,66);ctx.textAlign='center';ctx.font='700 12px Georgia';
  for(let i=0;i<3;i++){const x=W/3*i+W/6,c=crops[i];ctx.fillStyle=i===selected?'#e3ecc0':'#91a88f';ctx.fillText((i+1)+'  '+c.name+'  '+c.icon,x,H-36)}
  ctx.fillStyle='#7f9a8b';ctx.font='12px Georgia';ctx.fillText('WASD / ARROWS  •  SPACE  •  F TO PLANT / HARVEST',W/2,H-10);
}

function drawStart(){
  ctx.fillStyle='rgba(9,25,31,.76)';ctx.fillRect(0,0,W,H);ctx.textAlign='center';ctx.fillStyle='#ece7bd';ctx.font='700 46px Georgia';ctx.fillText('MOONROOT FARM',W/2,H*.30);ctx.fillStyle='#acc5a9';ctx.font='18px Georgia';ctx.fillText('A 3D midnight harvest',W/2,H*.30+38);ctx.fillStyle='#edf0c7';ctx.fillRect(W/2-120,H*.54,240,54);ctx.fillStyle='#1b3433';ctx.font='700 17px Georgia';ctx.fillText('ENTER THE GARDEN',W/2,H*.54+29);ctx.fillStyle='#98b09a';ctx.font='14px Georgia';ctx.fillText('Plant • defend • harvest • survive',W/2,H*.54+88);
}

function drawGameOver(){
  ctx.fillStyle='rgba(9,25,31,.84)';ctx.fillRect(0,0,W,H);ctx.textAlign='center';ctx.fillStyle='#efddb2';ctx.font='700 40px Georgia';ctx.fillText('THE GARDEN FADES',W/2,H*.38);ctx.fillStyle='#a8bda9';ctx.font='16px Georgia';ctx.fillText('Night '+day+'  •  '+score+' spirit points',W/2,H*.38+38);ctx.fillStyle='#e5dfac';ctx.fillRect(W/2-95,H*.54,190,50);ctx.fillStyle='#1b3433';ctx.font='700 16px Georgia';ctx.fillText('R  •  BEGIN AGAIN',W/2,H*.54+27);
}

function draw(){
  ctx.save();if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
  drawGround();
  for(const b of buildings)if(b.type==='house')drawHouse(b);
  for(const b of buildings)if(b.type==='shed')drawShed(b);
  for(const b of buildings)if(b.type==='well')drawWell(b);
  const drawables=[...plots.map(p=>({y:p.cy,draw:()=>isoPlant(p)})),...enemies.map(e=>({y:e.y,draw:()=>drawEnemy(e)})),{y:player.y,draw:drawPlayer}].sort((a,b)=>a.y-b.y);
  for(const d of drawables)d.draw();
  ctx.globalAlpha=1;for(const p of particles){ctx.globalAlpha=p.a;ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill()}ctx.globalAlpha=1;
  ctx.textAlign='center';ctx.textBaseline='middle';for(const f of floaters){ctx.globalAlpha=f.a;ctx.fillStyle=f.c;ctx.font='700 14px Georgia';ctx.fillText(f.text,f.x,f.y)}ctx.globalAlpha=1;
  ctx.restore();drawUI();
  if(flash>0){ctx.fillStyle=`rgba(255,145,145,${flash*1.5})`;ctx.fillRect(0,0,W,H)}
  if(!started)drawStart();if(gameOver)drawGameOver();
}

resize();restart();started=false;
function loop(t){const dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
