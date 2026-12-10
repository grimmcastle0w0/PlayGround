const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W,H,DPR=1,last=0,started=false,shake=0,hitFlash=0,day=1,score=0,seeds=3,level=1;
const keys={};
const player={x:400,y:300,r:12,hp:100,inv:0,atk:0,facing:1};
let enemies=[],particles=[],projectiles=[],plots=[],floating=[];
const crops=[
 {name:'Moonradish',icon:'●',color:'#bca1ff',need:3},
 {name:'Sunleaf',icon:'♠',color:'#63e39a',need:4},
 {name:'Ghost Bean',icon:'◆',color:'#8bdcff',need:5}
];
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0)}
addEventListener('resize',resize);resize();
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key===' '||e.key.toLowerCase()==='e') action();if(e.key.toLowerCase()==='r'&&started) restart(); if(!started)started=true;});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
function action(){if(!started)return;if(player.atk>0)return;player.atk=.28;
 const ax=player.facing,ay=0;
 for(const e of enemies){let dx=e.x-player.x,dy=e.y-player.y;if(dx*ax+dy*ay> -8&&Math.hypot(dx,dy)<65){e.hp-=34+level*2;e.hit=.15;e.vx+=ax*120;e.vy+=ay*120;hitFlash=.08;shake=5;spawn(e.x,e.y,'#dfffe2',8)}}
}
canvas.addEventListener('pointerdown',e=>{if(!started){started=true;return}const r=canvas.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top;if(py>H-110){const i=Math.floor(px/(W/3));if(i>=0&&i<3) selectCrop(i);return}player.facing=px<player.x?-1:1;action();});
let selected=0;
function selectCrop(i){selected=i}
function restart(){day=1;level=1;score=0;seeds=3;player.hp=100;player.x=W/2;player.y=H*.62;enemies=[];projectiles=[];plots=[];initPlots();spawnWave()}
function initPlots(){plots=[];const cols=4,rows=2,tw=Math.min(W*.16,110),th=68,ox=W/2-(cols*tw)/2+tw/2,oy=H*.35-(rows*th)/2+th/2;for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)plots.push({x:ox+c*tw,y:oy+r*th,crop:-1,growth:0,water:1,pulse:0})}
initPlots();
function spawnWave(){const n=3+level*2;for(let i=0;i<n;i++){let side=i%4;let x=W/2+(side%2? (side===1?1:-1)*(W*.38):((i-n/2)*34));let y=side===0?-40:H+40;if(side===2)x=-40,y=H*.5+i*25;if(side===3)x=W+40,y=H*.5+i*25;enemies.push({x,y,r:15,hp:55+level*12,maxhp:55+level*12,spd:22+level*5,hit:0,phase:Math.random()*6,kind:i%3})}}
spawnWave();
function spawn(x,y,color,n){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-0.5)*140,vy:(Math.random()-0.5)*140,a:1,c:color,r:1+Math.random()*3})}
function floatingText(x,y,t,c){floating.push({x,y,t,c,a:1})}
function update(dt){if(!started||player.hp<=0){last=performance.now();return}day=day;let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);let dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);let l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;if(dx)player.facing=dx;player.x=Math.max(28,Math.min(W-28,player.x+dx*150*dt));player.y=Math.max(100,Math.min(H-55,player.y+dy*150*dt));player.atk=Math.max(0,player.atk-dt);player.inv=Math.max(0,player.inv-dt);shake*=.82;hitFlash=Math.max(0,hitFlash-dt);
 for(const e of enemies){let ex=player.x-e.x,ey=player.y-e.y,d=Math.hypot(ex,ey)||1;e.phase+=dt*3;e.x+=ex/d*e.spd*dt;e.y+=ey/d*e.spd*dt;e.hit=Math.max(0,e.hit-dt);if(d<e.r+player.r+3&&player.inv<=0){player.hp-=8;player.inv=1;shake=9;hitFlash=.18;spawn(player.x,player.y,'#ff8da1',12)} }
 for(let i=enemies.length-1;i>=0;i--){if(enemies[i].hp<=0){let e=enemies.splice(i,1)[0];seeds+=1;score+=100;spawn(e.x,e.y,'#bdf7cb',18);floatingText(e.x,e.y-20,'+1 SEED','#e9dd90');}}
 if(!enemies.length){level++;day++;player.hp=Math.min(100,player.hp+18);spawnWave();floatingText(W/2,H*.2,'NIGHT '+day+'  •  THE GARDEN BREATHES','#dfffe2')}
 for(const p of plots){p.pulse=Math.max(0,p.pulse-dt);if(p.crop>=0)p.growth=Math.min(crops[p.crop].need,p.growth+dt*.12)}
 for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=80*dt;p.a-=dt*1.8;if(p.a<=0)particles.splice(i,1)}
 for(let i=floating.length-1;i>=0;i--){floating[i].y-=25*dt;floating[i].a-=dt*.8;if(floating[i].a<=0)floating.splice(i,1)}
}
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
function draw(){ctx.save();if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);drawWorld();ctx.restore();drawUI();
 if(!started)drawStart();if(player.hp<=0)drawGameOver();}
function drawWorld(){ctx.fillStyle='#182e27';ctx.fillRect(0,0,W,H);
 ctx.fillStyle='#213a2f';ctx.fillRect(0,95,W,H-145);
 ctx.strokeStyle='rgba(158,190,153,.08)';ctx.lineWidth=1;for(let x=0;x<W;x+=44){ctx.beginPath();ctx.moveTo(x,95);ctx.lineTo(x,H-50);ctx.stroke()}for(let y=95;y<H;y+=44){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
 ctx.fillStyle='#101f21';ctx.fillRect(0,0,W,95);ctx.fillStyle='#1b3030';ctx.fillRect(0,H-62,W,62);
 drawFence();
 for(const p of plots)drawPlot(p);
 for(const e of enemies){drawGhost(e)}
 drawPlayer();
 for(const p of particles){ctx.globalAlpha=p.a;ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill()}ctx.globalAlpha=1;
 ctx.textAlign='center';ctx.textBaseline='middle';for(const f of floating){ctx.globalAlpha=f.a;ctx.fillStyle=f.c;ctx.font='700 14px Georgia';ctx.fillText(f.t,f.x,f.y)}ctx.globalAlpha=1;
 if(hitFlash>0){ctx.fillStyle=`rgba(255,120,145,${hitFlash*1.5})`;ctx.fillRect(0,0,W,H)}
}
function drawFence(){ctx.strokeStyle='#8a7957';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,88);ctx.lineTo(W,88);ctx.stroke();ctx.fillStyle='#b4a26f';for(let x=20;x<W;x+=38){ctx.fillRect(x-3,70,6,28)}}
function drawPlot(p){ctx.fillStyle=p.crop>=0?'#6b5138':'#3b4c39';ctx.strokeStyle=p.crop>=0?'#9a8060':'#65745d';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,48,26,0,0,7);ctx.fill();ctx.stroke();ctx.save();ctx.beginPath();ctx.ellipse(p.x,p.y,48,26,0,0,7);ctx.clip();ctx.strokeStyle='rgba(22,31,22,.35)';ctx.lineWidth=2;for(let i=-40;i<50;i+=16){ctx.beginPath();ctx.moveTo(p.x+i,p.y-22);ctx.lineTo(p.x+i-12,p.y+22);ctx.stroke()}ctx.restore();if(p.crop>=0){let c=crops[p.crop],stage=p.growth/c.need;ctx.fillStyle=c.color;ctx.shadowBlur=12*stage;ctx.shadowColor=c.color;for(let i=0;i<3;i++){let a=i*2.1+1.2,x=p.x+Math.cos(a)*13*stage,y=p.y+Math.sin(a)*7*stage;ctx.beginPath();ctx.ellipse(x,y,5+stage*6,9+stage*5,a,0,7);ctx.fill()}ctx.shadowBlur=0}}
function drawPlayer(){ctx.save();ctx.translate(player.x,player.y);ctx.fillStyle='#b9d7ca';ctx.beginPath();ctx.ellipse(0,10,13,7,0,0,7);ctx.fill();ctx.fillStyle=player.inv>0?'#fff0b5':'#dbe9c7';ctx.fillRect(-9,-13,18,24);ctx.fillStyle='#f4d5a4';ctx.beginPath();ctx.arc(0,-18,8,0,7);ctx.fill();ctx.fillStyle='#3a2d30';ctx.fillRect(-5,-21,10,3);ctx.fillStyle='#8c6a48';ctx.fillRect(-8,10,7,15);ctx.fillRect(2,10,7,15);ctx.fillStyle='#6ebd9b';ctx.fillRect(-12,-8,5,18);ctx.restore();if(player.atk>0){ctx.save();ctx.translate(player.x+player.facing*26,player.y-4);ctx.scale(player.facing,1);ctx.strokeStyle='#f3e7ab';ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,24,-.9,.9);ctx.stroke();ctx.restore()}}
function drawGhost(e){ctx.save();ctx.translate(e.x,e.y);ctx.globalAlpha=.92;let bob=Math.sin(e.phase)*3;ctx.translate(0,bob);ctx.fillStyle=e.kind===0?'#9ebde0':e.kind===1?'#b6a0dd':'#82cbbb';ctx.shadowBlur=18;ctx.shadowColor=ctx.fillStyle;ctx.beginPath();ctx.arc(0,-3,e.r,Math.PI,0);ctx.lineTo(e.r,12);ctx.lineTo(8,7);ctx.lineTo(2,13);ctx.lineTo(-5,7);ctx.lineTo(-e.r,12);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#182739';ctx.beginPath();ctx.arc(-5,-5,2,0,7);ctx.arc(5,-5,2,0,7);ctx.fill();ctx.restore();ctx.fillStyle='#351e29';ctx.fillRect(e.x-18,e.y-e.r-13,36,4);ctx.fillStyle='#e5c98c';ctx.fillRect(e.x-18,e.y-e.r-13,36*(e.hp/e.maxhp),4)}
function drawUI(){ctx.fillStyle='rgba(10,25,31,.92)';ctx.fillRect(0,0,W,95);ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillStyle='#dbe6c5';ctx.font='700 18px Georgia';ctx.fillText('MOONROOT FARM',22,32);ctx.fillStyle='#9db89e';ctx.font='14px Georgia';ctx.fillText('Night '+day+'  •  '+level+'th haunt',23,62);
 ctx.fillStyle='#a9bea4';ctx.fillRect(W/2-170,24,340,12);ctx.fillStyle='#ef9c86';ctx.fillRect(W/2-170,24,340*Math.max(0,player.hp)/100,12);ctx.fillStyle='#f0e4bc';ctx.font='700 13px Georgia';ctx.textAlign='center';ctx.fillText('HEART',W/2,55);
 ctx.textAlign='right';ctx.fillStyle='#e0ce91';ctx.font='700 16px Georgia';ctx.fillText('✦ '+seeds+' seeds',W-24,30);ctx.fillStyle='#9fb4a2';ctx.font='14px Georgia';ctx.fillText(score+' spirit points',W-24,58);
 ctx.fillStyle='rgba(18,35,37,.97)';ctx.fillRect(0,H-62,W,62);ctx.textAlign='center';ctx.font='700 12px Georgia';for(let i=0;i<3;i++){let x=W/3*i+W/6,c=crops[i];ctx.fillStyle=i===selected?'#dbe7bd':'#89a18d';ctx.fillText((i+1)+'  '+c.name+'  '+c.icon,W/3*i+W/6,H-32);}}
function drawStart(){ctx.fillStyle='rgba(12,28,34,.72)';ctx.fillRect(0,0,W,H);ctx.textAlign='center';ctx.fillStyle='#e8e1b8';ctx.font='700 42px Georgia';ctx.fillText('MOONROOT FARM',W/2,H*.32);ctx.fillStyle='#a8c2ad';ctx.font='18px Georgia';ctx.fillText('Where the ghosts sow what moonlight cannot',W/2,H*.32+38);ctx.fillStyle='#efe3ad';ctx.font='700 16px Georgia';ctx.fillText('TEND THE CROPS  •  Banish spirits  •  Harvest seeds',W/2,H*.52);ctx.fillStyle='#dfe9ca';ctx.fillRect(W/2-110,H*.62,220,50);ctx.fillStyle='#1b3332';ctx.font='700 18px Georgia';ctx.fillText('ENTER THE GARDEN',W/2,H*.62+26);ctx.font='14px Georgia';ctx.fillStyle='#97b09b';ctx.fillText('WASD / ARROWS  •  SPACE / CLICK TO SWING',W/2,H*.62+82)}
function drawGameOver(){ctx.fillStyle='rgba(12,28,34,.82)';ctx.fillRect(0,0,W,H);ctx.textAlign='center';ctx.fillStyle='#edddb1';ctx.font='700 38px Georgia';ctx.fillText('THE GARDEN FADES',W/2,H*.38);ctx.fillStyle='#a8bba8';ctx.font='16px Georgia';ctx.fillText('You reached night '+day+' and gathered '+score+' spirit points',W/2,H*.38+38);ctx.fillStyle='#e1dbac';ctx.fillRect(W/2-90,H*.54,180,48);ctx.fillStyle='#1b3332';ctx.font='700 16px Georgia';ctx.fillText('R  •  BEGIN AGAIN',W/2,H*.54+25)}
function loop(t){let dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
