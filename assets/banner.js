/* Banner: a scene drawn by code in the visitor's browser. Same seed = same scene.
   THE IDEA NEVER CHANGES: ten things alike (the ten who agree) and ONE gold thing apart (the eleventh).
   What changes, wildly, from post to post: the place, the colours, the shapes, and what the ten ARE
   (lights, birds, balloons, boats, kites, lanterns, people, fish, windows ...).

   SETTINGS A HUMAN MAY CHANGE (then render again):
     VARIETY = 'wild'  -> every scene and every colour mood below may appear.
     VARIETY = 'calm'  -> only the scenes listed in settings/banner.yaml, in the site's blue.
   To ban a scene or a colour mood in wild mode, add its name to BANNED, e.g. ['crowd','ember']. */
var EP_VARIETY='wild', EP_BANNED=[];
(function(){'use strict';
var CF=window.EP_B||{},host=document.querySelector('.banner');if(!host)return;
var cv=host.querySelector('canvas');if(!cv||!cv.getContext)return;
var g=cv.getContext('2d');if(!g)return;
var seed=parseInt(host.getAttribute('data-seed'),10)||1;
seed=(function(x){x=Math.imul(x^x>>>16,0x45d9f3b);x=Math.imul(x^x>>>13,0x119de1f3);return (x^x>>>16)>>>0})(seed)||1;  /* scramble, so neighbouring seeds give unrelated scenes */
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var speed=CF.motion_speed==null?1:CF.motion_speed,react=CF.reaction===false?0:(CF.reaction_strength==null?1:CF.reaction_strength);
var GOLD=CF.gold_light!==false,FRAME=1000/(CF.max_fps||30),TAU=6.2832;
function mul(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
var R=mul(seed);function rr(a,b){return a+(b-a)*R()}function pick(a){return a[Math.floor(R()*a.length)]}
function lerp(a,b,k){return a+(b-a)*k}
var W=0,H=0,M=0,dpr=1,bg=null,P,tens=[],ptr={x:-1e4,y:-1e4,on:false},S;

/* ---------- colour moods: [sky top h,s,l,  sky bottom h,s,l,  land h,s, far l, near l,  ten h,l,  light?] ---------- */
var MOODS={
 midnight:[228,45,5, 224,50,20, 226,42,10,3, 228,74,0],
 violet:[262,45,11, 322,52,42, 268,38,24,6, 196,78,0],
 sunset:[252,45,17, 20,85,58, 282,36,26,6, 204,82,0],
 dawn:[214,45,42, 14,80,80, 252,28,48,15, 226,58,1],
 teal:[192,60,6, 172,55,27, 188,45,14,3, 162,72,0],
 emerald:[162,50,7, 138,42,30, 150,40,16,4, 188,76,0],
 desert:[202,55,62, 38,82,82, 24,55,56,24, 226,48,1],
 ember:[350,50,8, 12,78,36, 352,45,15,4, 208,80,0],
 arctic:[206,50,24, 186,45,72, 212,32,62,26, 228,54,1],
 paper:[42,42,93, 34,48,85, 228,24,72,22, 228,50,1],
 storm:[216,20,10, 210,18,36, 216,16,16,5, 214,82,0],
 candy:[286,55,15, 326,72,52, 262,45,22,6, 186,80,0],
 golden:[206,50,46, 42,90,72, 18,45,36,9, 228,50,1],
 abyss:[198,70,30, 222,70,5, 212,55,10,3, 178,76,0],
 plum:[300,35,10, 258,40,26, 296,30,14,4, 168,78,0],
 mint:[168,40,88, 150,45,76, 172,35,60,20, 232,52,1],
 rust:[18,45,20, 34,75,55, 12,50,24,6, 196,80,0],
 ink:[224,20,96, 224,18,88, 224,30,60,10, 226,52,1]};
var DARK=[],LIGHT=[];
function hsl(h,s,l,a){return 'hsla('+((h%360+360)%360).toFixed(0)+','+Math.max(0,Math.min(100,s)).toFixed(0)+'%,'+Math.max(0,Math.min(100,l)).toFixed(0)+'%,'+(a==null?1:a)+')'}
var PAL=(host.getAttribute('data-pal')||'').split(';').map(function(x){return x.split(',').map(Number)}).filter(function(x){return x.length==2&&!isNaN(x[0])});
/* colours taken from the post's photo (set by the site build): the banner then always belongs with the photo */
if(PAL.length==3){var A=PAL[0],B=PAL[1],C=PAL[2];MOODS.photo=[A[0],Math.max(55,Math.min(80,A[1]+25)),16, B[0],Math.max(60,Math.min(85,B[1]+30)),42, A[0],Math.max(40,Math.min(60,A[1])),26,8, C[0],78,0]}
function palette(want){
 var m=CF.colour_mode||'brand',wild=EP_VARIETY==='wild',name='midnight',d,k,sat=1,sh=0;
 if(MOODS.photo){name='photo';sh=rr(-6,6)}else if(wild){var pool=[];for(k in MOODS){if(EP_BANNED.indexOf(k)>=0)continue;var li=MOODS[k][12];if(want==='dark'&&li)continue;if(want==='light'&&!li)continue;pool.push(k)}name=pool.length?pick(pool):'midnight';sh=rr(-14,14)}
 else{if(m==='random-hue')sh=rr(0,360);else if(m==='mono')sat=0;else if(m==='seasonal')sh=[212,330,140,110,95,48,28,18,34,24,14,232][new Date().getMonth()]-226+rr(-8,8);else sh=rr(-10,10)}
 d=MOODS[name];
 var p={name:name,light:!!d[12],h:d[6]+sh,gold:d[12]?'#e39a12':'#f5b942'};
 p.top=hsl(d[0]+sh,d[1]*sat,d[2]);p.bot=hsl(d[3]+sh,d[4]*sat,d[5]);
 p.g=function(k,a,dl){return hsl(d[6]+sh,d[7]*sat,lerp(d[8],d[9],k)+(dl||0),a)};            /* land: 0 = far, 1 = near */
 p.c=function(l,s,a){return hsl(d[6]+sh,s*sat,l,a)};
 p.ten=sat?hsl(d[10]+sh*.3,100,d[11]):(d[12]?'#39404f':'#d9deea');
 p.star=d[12]?'rgba(255,255,255,.9)':'#fff';p.fog=d[12]?'rgba(255,255,255,':'rgba(255,255,255,';
 p.ink=d[12]?'rgba(20,24,40,':'rgba(255,255,255,';                                          /* thin lines that must show on this sky */
 p.acc=[hsl(d[0]+sh,Math.max(45,d[1])*sat,d[12]?62:48),hsl(d[3]+sh,Math.max(55,d[4])*sat,d[12]?58:52),hsl(d[10]+sh,70*sat,d[12]?56:60),hsl(d[3]+sh+150,55*sat,d[12]?60:46),hsl(d[6]+sh+40,50*sat,d[12]?50:38)];
 p.warm=d[12]?'rgba(255,214,140,':'rgba(255,236,190,';
 return p}

/* ---------- drawing helpers ---------- */
function glow(x,y,r,col,a){var q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,col);q.addColorStop(1,'rgba(0,0,0,0)');g.save();g.globalAlpha=a==null?1:a;g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.restore()}
function sky(){var q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,P.top);q.addColorStop(1,P.bot);g.fillStyle=q;g.fillRect(0,0,W,H)}
function flat(k){g.fillStyle=k==null?P.bot:k;g.fillRect(0,0,W,H)}
function dot(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
function ridge(y,amp,col,rough,seg){seg=seg||24;var pts=[],i;for(i=0;i<=seg;i++)pts.push(y+Math.sin(i*rough+R()*3)*amp*.5+(R()-.5)*amp);
 g.beginPath();g.moveTo(0,H);for(i=0;i<=seg;i++)g.lineTo(i*W/seg,pts[i]);g.lineTo(W,H);g.closePath();g.fillStyle=col;g.fill()}
function dune(y,amp,col,f){var a=rr(0,TAU),b=rr(0,TAU),f2=f*rr(2.1,3.2);g.beginPath();g.moveTo(0,H);for(var x=0;x<=W;x+=8)g.lineTo(x,y+Math.sin(x/W*f+a)*amp+Math.sin(x/W*f2+b)*amp*.3);g.lineTo(W,H);g.closePath();g.fillStyle=col;g.fill()}
function peaks(y,amp,col,n){g.beginPath();g.moveTo(0,H);var x=0;g.lineTo(0,y);while(x<W){x+=W/n*rr(.6,1.4);g.lineTo(x,y-rr(.25,1)*amp);x+=W/n*rr(.4,1);g.lineTo(x,y+rr(0,.3)*amp*.4)}g.lineTo(W,y);g.lineTo(W,H);g.closePath();g.fillStyle=col;g.fill()}
function pines(y,h,col,n){g.fillStyle=col;var x=-20;while(x<W+20){var hh=h*rr(.55,1.1),w=hh*.42;g.beginPath();g.moveTo(x,y-hh);g.lineTo(x+w*.5,y-hh*.5);g.lineTo(x+w*.3,y-hh*.5);g.lineTo(x+w*.7,y+2);g.lineTo(x-w*.7,y+2);g.lineTo(x-w*.3,y-hh*.5);g.lineTo(x-w*.5,y-hh*.5);g.closePath();g.fill();x+=W/n*rr(.5,1.5)}g.fillRect(0,y,W,H-y)}
function stars(n,ymax){var a=[];for(var i=0;i<n;i++)a.push({x:rr(0,W),y:rr(0,H*ymax),r:rr(.4,1.3),ph:rr(0,TAU),sp:rr(.6,2)});return a}
function drawStars(a,t){for(var i=0;i<a.length;i++){var s=a[i];g.globalAlpha=(.35+.55*Math.abs(Math.sin(t*s.sp*.5+s.ph)))*(P.light?.7:1);dot(s.x,s.y,s.r,P.star)}g.globalAlpha=1}
function clouds(n,y0,y1,a){var c=[];for(var i=0;i<n;i++)c.push({x:rr(-.1,1.1)*W,y:rr(y0,y1)*H,w:rr(.12,.3)*W,v:rr(4,12),col:P.fog+(a||(P.light?.5:.08))+')'});return c}
function drawClouds(a,t,dt){for(var i=0;i<a.length;i++){var c=a[i];c.x+=c.v*dt*speed;if(c.x-c.w>W)c.x=-c.w;g.fillStyle=c.col;for(var k=0;k<5;k++){g.beginPath();g.ellipse(c.x+k*c.w*.2,c.y+Math.sin(k*1.7)*c.w*.03,c.w*.22,c.w*.07,0,0,TAU);g.fill()}}}
function wavesLines(hz,t,n){for(var k=0;k<(n||4);k++){g.strokeStyle=P.ink+(.04+k*.015)+')';g.lineWidth=1;g.beginPath();for(var x=0;x<=W;x+=16){var y=hz+(H-hz)*(k+1)/((n||4)+1)+Math.sin(x*.012+t*(.6+k*.2)+k)*(3+k*2);x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}}

/* ---------- the shapes the ten (and the gold one) can take: (x, y, size, colour, time, phase) ---------- */
var SH={
light:function(x,y,s,c,t,ph){glow(x,y,s*7,c,.28+.12*Math.sin(t*1.3+ph));dot(x,y,s,c)},
bird:function(x,y,s,c,t,ph){var f=Math.sin(t*5+ph)*s*1.6,w=s*3.4;g.strokeStyle=c;g.lineWidth=Math.max(1.4,s*.55);g.lineCap='round';g.beginPath();g.moveTo(x-w,y-f);g.quadraticCurveTo(x-w*.4,y-s*1.2-f*.3,x,y);g.quadraticCurveTo(x+w*.4,y-s*1.2-f*.3,x+w,y-f);g.stroke()},
balloon:function(x,y,s,c,t,ph){var r=s*4.6;g.strokeStyle=P.ink+'.35)';g.lineWidth=1;g.beginPath();g.moveTo(x-r*.5,y+r*.8);g.lineTo(x-r*.16,y+r*1.55);g.moveTo(x+r*.5,y+r*.8);g.lineTo(x+r*.16,y+r*1.55);g.stroke();
 g.fillStyle=c;g.beginPath();g.moveTo(x,y+r*1.15);g.bezierCurveTo(x-r*1.5,y+r*.2,x-r*1.1,y-r*1.05,x,y-r*1.05);g.bezierCurveTo(x+r*1.1,y-r*1.05,x+r*1.5,y+r*.2,x,y+r*1.15);g.fill();
 g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.ellipse(x-r*.3,y-r*.25,r*.22,r*.6,.2,0,TAU);g.fill();g.fillStyle=P.g(1);g.fillRect(x-r*.2,y+r*1.55,r*.4,r*.3)},
boat:function(x,y,s,c,t,ph){var r=s*3.6,a=Math.sin(t*1.1+ph)*.09;g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c;g.beginPath();g.moveTo(0,-r*2.2);g.lineTo(r*1.15,-r*.25);g.lineTo(0,-r*.25);g.closePath();g.fill();g.globalAlpha=.7;g.beginPath();g.moveTo(-r*.12,-r*1.7);g.lineTo(-r*.9,-r*.25);g.lineTo(-r*.12,-r*.25);g.closePath();g.fill();g.globalAlpha=1;g.fillStyle=P.g(1);g.beginPath();g.moveTo(-r*1.2,-r*.12);g.lineTo(r*1.3,-r*.12);g.lineTo(r*.85,r*.35);g.lineTo(-r*.85,r*.35);g.closePath();g.fill();g.restore()},
lantern:function(x,y,s,c,t,ph){var r=s*2.5,p=.8+.2*Math.sin(t*2.2+ph);glow(x,y,r*4.5,c,.3*p);g.fillStyle=c;g.beginPath();g.moveTo(x-r*.7,y-r);g.lineTo(x+r*.7,y-r);g.lineTo(x+r,y+r*.9);g.lineTo(x-r,y+r*.9);g.closePath();g.fill();g.fillStyle='rgba(255,255,255,.35)';g.fillRect(x-r*.3,y-r*.2,r*.6,r*.8)},
kite:function(x,y,s,c,t,ph){var r=s*3.4,a=Math.sin(t*.9+ph)*.2;g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c;g.beginPath();g.moveTo(0,-r*1.3);g.lineTo(r*.85,0);g.lineTo(0,r*1.6);g.lineTo(-r*.85,0);g.closePath();g.fill();g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=1;g.beginPath();g.moveTo(0,-r*1.3);g.lineTo(0,r*1.6);g.moveTo(-r*.85,0);g.lineTo(r*.85,0);g.stroke();
 g.strokeStyle=c;g.lineWidth=1.2;g.beginPath();g.moveTo(0,r*1.6);for(var k=1;k<=6;k++)g.lineTo(Math.sin(t*2+ph+k)*r*.5,r*1.6+k*r*.55);g.stroke();g.restore()},
person:function(x,y,s,c,t,ph){var r=s*2.1;g.fillStyle=c;g.beginPath();g.arc(x,y-r*3.5,r*.85,0,TAU);g.fill();g.beginPath();g.moveTo(x-r*1.1,y);g.quadraticCurveTo(x-r*1.2,y-r*2.6,x,y-r*2.6);g.quadraticCurveTo(x+r*1.2,y-r*2.6,x+r*1.1,y);g.closePath();g.fill()},
jelly:function(x,y,s,c,t,ph){var r=s*3.2,q=1+.12*Math.sin(t*2+ph);glow(x,y,r*3,c,.22);g.fillStyle=c;g.globalAlpha=.85;g.beginPath();g.ellipse(x,y,r*q,r*.8/q,0,Math.PI,TAU);g.fill();g.globalAlpha=1;g.strokeStyle=c;g.lineWidth=1.1;for(var k=-2;k<=2;k++){g.beginPath();g.moveTo(x+k*r*.38,y);for(var j=1;j<=5;j++)g.lineTo(x+k*r*.38+Math.sin(t*2.2+ph+j*.9+k)*r*.2,y+j*r*.42);g.stroke()}},
fish:function(x,y,s,c,t,ph,dir){var r=s*3,d=dir||1,w=Math.sin(t*6+ph)*r*.35;g.fillStyle=c;g.beginPath();g.ellipse(x,y,r*1.5,r*.62,0,0,TAU);g.fill();g.beginPath();g.moveTo(x-d*r*1.3,y);g.lineTo(x-d*r*2.4,y-r*.7+w);g.lineTo(x-d*r*2.4,y+r*.7+w);g.closePath();g.fill();dot(x+d*r*.8,y-r*.12,r*.14,'rgba(0,0,0,.5)')},
umbrella:function(x,y,s,c,t,ph){var r=s*3.6;g.fillStyle=c;g.beginPath();g.arc(x,y,r*1.5,Math.PI,TAU);g.closePath();g.fill();g.strokeStyle=P.g(1);g.lineWidth=1.6;g.beginPath();g.moveTo(x,y);g.lineTo(x,y+r*1.9);g.stroke();g.fillStyle=P.g(1);g.beginPath();g.arc(x,y+r*2.2,r*.42,0,TAU);g.fill();g.beginPath();g.moveTo(x-r*.55,y+r*4.6);g.quadraticCurveTo(x-r*.6,y+r*2.6,x,y+r*2.6);g.quadraticCurveTo(x+r*.6,y+r*2.6,x+r*.55,y+r*4.6);g.closePath();g.fill()},
tile:function(x,y,s,c,t,ph){var r=s*3.4,p=.65+.35*Math.sin(t*1.4+ph);glow(x,y,r*3,c,.25*p);g.globalAlpha=.55+.45*p;g.fillStyle=c;g.fillRect(x-r,y-r,r*2,r*2);g.globalAlpha=1}};

function mkTen(y0,y1,o){o=o||{};tens=[];for(var i=0;i<10;i++){var x=rr(W*(o.x0==null?.08:o.x0),W*(o.x1==null?.92:o.x1)),y=rr(H*y0,H*y1);
 tens.push({x:x,y:y,hx:x,hy:y,ph:rr(0,TAU),sp:rr(.15,.45),ax:rr(8,28)*(o.ax==null?1:o.ax),ay:rr(4,14)*(o.ay==null?1:o.ay),r:rr(2.2,4.2)*(o.r||1)*Math.max(.8,Math.min(1.5,M/380)),tr:[]})}
 if(o.spread){tens.sort(function(a,b){return a.hx-b.hx});for(i=0;i<10;i++){tens[i].hx=tens[i].x=W*(.07+.86*(i+rr(.15,.85))/10)}}}
function stepTen(t,shape,noTrail){var fn=shape||SH.light;for(var i=0;i<tens.length;i++){var o=tens[i];
 var tx=o.hx+Math.sin(t*o.sp+o.ph)*o.ax,ty=o.hy+Math.cos(t*o.sp*.8+o.ph)*o.ay,dx=o.x-ptr.x,dy=o.y-ptr.y,d2=dx*dx+dy*dy,R2=(M*.28)*(M*.28);
 if(ptr.on&&react&&d2<R2){var f=(1-d2/R2)*react*M*.012,dl=Math.sqrt(d2)||1;o.x+=dx/dl*f;o.y+=dy/dl*f}
 o.x+=(tx-o.x)*.04;o.y+=(ty-o.y)*.04;
 if(!shape&&!noTrail){o.tr.push(o.x,o.y);if(o.tr.length>22)o.tr.splice(0,2);g.strokeStyle=P.ten;g.lineWidth=1;for(var k=2;k<o.tr.length;k+=2){g.globalAlpha=k/o.tr.length*.28;g.beginPath();g.moveTo(o.tr[k-2],o.tr[k-1]);g.lineTo(o.tr[k],o.tr[k+1]);g.stroke()}g.globalAlpha=1}
 fn(o.x,o.y,o.r,P.ten,t,o.ph,o.dir)}}
function goldLight(x,y,r,t){if(!GOLD)return;var p=.85+.15*Math.sin(t*.9);glow(x,y,r*3.2,P.gold,.3*p);glow(x,y,r*1.6,P.gold,.5);dot(x,y,r,P.gold)}
function goldAs(shape,x,y,s,t,dir){if(!GOLD)return;glow(x,y,s*11,P.gold,.22);SH[shape](x,y,s,P.gold,t,1.7,dir)}
function sz(k){return Math.max(.8,Math.min(1.5,M/380))*(k||3.4)}

/* ---------- the scenes. Each returns {bg: drawn once, init: set up moving things, fr: drawn every frame} ---------- */
var SC={
night:function(){var st,moon={x:rr(.15,.85)*W,y:rr(.16,.36)*H},big=R()<.35;
 return{bg:function(){sky();ridge(H*rr(.74,.84),H*.1,P.g(.6),.7);ridge(H*.92,H*.06,P.g(1),1.1)},init:function(){st=stars(P.light?30:110,.7);mkTen(.1,.55)},
 fr:function(t){drawStars(st,t);goldLight(moon.x,moon.y,M*(big?.09:.045),t);stepTen(t)}}},
hills:function(){var sun={x:rr(.2,.8)*W,y:rr(.42,.62)*H},cl;
 return{bg:function(){sky();glow(sun.x,sun.y,H*.7,P.gold,.3);dune(H*.62,H*.07,P.g(.2),rr(5,9));dune(H*.76,H*.06,P.g(.55),rr(6,11));dune(H*.9,H*.04,P.g(.95),rr(8,13))},
 init:function(){cl=clouds(5,.12,.4);mkTen(.1,.5)},fr:function(t,dt){drawClouds(cl,t,dt);goldLight(sun.x,sun.y,M*.05,t);stepTen(t)}}},
ocean:function(){var hz=H*rr(.46,.6),o={x:rr(.2,.8)*W,y:hz-H*rr(.03,.2)},sp;
 return{bg:function(){sky();g.fillStyle=P.g(.75);g.fillRect(0,hz,W,H-hz);var q=g.createLinearGradient(0,hz,0,H);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(1,'rgba(0,0,0,.35)');g.fillStyle=q;g.fillRect(0,hz,W,H-hz)},
 init:function(){mkTen(.1,hz/H-.08);sp=[];for(var i=0;i<40;i++)sp.push({x:rr(-.1,.1)*W,y:rr(hz+4,H),w:rr(10,60),ph:rr(0,TAU)})},
 fr:function(t){for(var i=0;i<sp.length;i++){var s=sp[i],a=.1+.5*Math.abs(Math.sin(t*.8+s.ph));g.fillStyle='rgba(245,185,66,'+(a*(1-(s.y-hz)/(H-hz))*.7)+')';g.fillRect(o.x+s.x+Math.sin(t+s.ph)*8-s.w/2,s.y,s.w*(.3+(s.y-hz)/(H-hz)),1.5)}
  wavesLines(hz,t);goldLight(o.x,o.y,M*.045,t);stepTen(t)}}},
mountains:function(){var sun={x:rr(.25,.75)*W,y:rr(.3,.5)*H},mist;
 return{bg:function(){sky();glow(sun.x,sun.y,H*.8,P.gold,.25);peaks(H*.62,H*.3,P.g(.15),5);peaks(H*.75,H*.26,P.g(.5),6);peaks(H*.9,H*.2,P.g(1),7)},
 init:function(){mist=[];for(var i=0;i<4;i++)mist.push({y:rr(.5,.85)*H,x:rr(0,W),v:rr(6,14),h:rr(.05,.1)*H});mkTen(.08,.4)},
 fr:function(t,dt){for(var i=0;i<mist.length;i++){var m=mist[i];m.x+=m.v*dt*speed;if(m.x>W*1.2)m.x=-W*.4;var q=g.createLinearGradient(m.x-W*.3,0,m.x+W*.3,0);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.5,'rgba(255,255,255,'+(P.light?.3:.07)+')');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(m.x-W*.3,m.y,W*.6,m.h)}
  goldLight(sun.x,sun.y,M*.04,t);stepTen(t)}}},
aurora:function(){var st,rb,lamp={x:rr(.15,.85)*W,y:H*.86};
 return{dark:1,bg:function(){sky();ridge(H*.84,H*.08,P.g(.7),.8);ridge(H*.93,H*.05,P.g(1),1.2)},
 init:function(){st=stars(90,.6);rb=[];for(var i=0;i<3;i++)rb.push({y:rr(.18,.42)*H,f:rr(.004,.009),a:rr(.06,.12)*H,sp:rr(.2,.5),hue:(P.h+rr(-70,110)+360)%360});mkTen(.08,.5)},
 fr:function(t){drawStars(st,t);g.save();g.globalCompositeOperation='lighter';for(var i=0;i<rb.length;i++){var b=rb[i];for(var x=0;x<W;x+=6){var y=b.y+Math.sin(x*b.f+t*b.sp*speed+i)*b.a,hh=H*.22*(.6+.4*Math.sin(x*b.f*3+t*.4+i));var q=g.createLinearGradient(0,y,0,y+hh);q.addColorStop(0,hsl(b.hue,90,60,0));q.addColorStop(.25,hsl(b.hue,90,62,.18));q.addColorStop(1,hsl(b.hue,90,60,0));g.fillStyle=q;g.fillRect(x,y,6,hh)}}g.restore();goldLight(lamp.x,lamp.y,M*.02,t);stepTen(t)}}},
rain:function(){var dr,rp=[],umb=R()<.55,gx=rr(.15,.85)*W,gy=H*rr(.58,.68);
 return{bg:function(){sky();ridge(H*.78,H*.1,P.g(.6),.9);ridge(H*.9,H*.04,P.g(1),1.2)},
 init:function(){dr=[];for(var i=0;i<130;i++)dr.push({x:rr(0,W),y:rr(0,H),l:rr(10,26),v:rr(380,640)});if(umb)mkTen(.56,.7,{spread:1,ax:.25,ay:.2});else mkTen(.12,.6)},
 fr:function(t,dt){g.strokeStyle=P.ink+'.26)';g.lineWidth=1;g.beginPath();for(var i=0;i<dr.length;i++){var d=dr[i];d.y+=d.v*dt*speed;d.x-=d.v*dt*speed*.18;if(d.y>H){d.y=-20;d.x=rr(0,W*1.2);if(R()<.2)rp.push({x:rr(0,W),y:rr(H*.86,H*.98),r:1,a:.35})}g.moveTo(d.x,d.y);g.lineTo(d.x+d.l*.18,d.y-d.l)}g.stroke();
  for(var k=rp.length-1;k>=0;k--){var p=rp[k];p.r+=22*dt;p.a-=.5*dt;if(p.a<=0){rp.splice(k,1);continue}g.strokeStyle=P.ink+p.a+')';g.beginPath();g.ellipse(p.x,p.y,p.r,p.r*.3,0,0,TAU);g.stroke()}
  if(umb){stepTen(t,SH.umbrella);goldAs('umbrella',gx,gy-H*.08,sz(3.6),t)}else{goldLight(gx,H*.8,M*.03,t);stepTen(t)}}}},
fireflies:function(){var ff,big={x:rr(.25,.75)*W,y:rr(.55,.7)*H};
 return{dark:1,bg:function(){sky();for(var i=0;i<16;i++){var x=rr(0,W),w=rr(8,26),h=rr(.5,1)*H;g.fillStyle=P.g(rr(.6,1));g.fillRect(x,H-h,w,h)}ridge(H*.9,H*.05,P.g(1),1.2)},
 init:function(){ff=[];for(var i=0;i<46;i++)ff.push({x:rr(0,W),y:rr(H*.3,H*.95),ph:rr(0,TAU),sp:rr(.2,.7),a:rr(10,40)});mkTen(.25,.8)},
 fr:function(t){for(var i=0;i<ff.length;i++){var f=ff[i],x=f.x+Math.sin(t*f.sp+f.ph)*f.a,y=f.y+Math.cos(t*f.sp*.7+f.ph)*f.a*.6,a=Math.max(0,Math.sin(t*f.sp*1.5+f.ph));glow(x,y,10,'rgba(255,255,255,.9)',a*.35);g.globalAlpha=a;dot(x,y,1.3,'#fff');g.globalAlpha=1}
  goldLight(big.x+Math.sin(t*.3)*10,big.y+Math.cos(t*.25)*6,M*.022,t);stepTen(t)}}},
skyline:function(){var b=[],gd,cl;
 return{bg:function(){sky();var far=-10;while(far<W){var fw=rr(40,90),fh=rr(.25,.7)*H;g.fillStyle=P.g(.25);g.fillRect(far,H-fh,fw,fh);far+=fw+rr(0,10)}
  var x=-10;while(x<W){var w=rr(30,70),h=rr(.18,.55)*H,y=H-h;g.fillStyle=P.g(rr(.8,1));g.fillRect(x,y,w,h);for(var wy=y+10;wy<H-10;wy+=14)for(var wx=x+6;wx<x+w-8;wx+=12)if(R()<.28)b.push({x:wx,y:wy,ph:rr(0,TAU)});x+=w+rr(0,6)}gd=b.splice(Math.floor(R()*b.length),1)[0]},
 init:function(){cl=clouds(4,.08,.35);mkTen(.08,.4)},
 fr:function(t,dt){drawClouds(cl,t,dt);for(var i=0;i<b.length;i++){var w=b[i],a=.35+.4*Math.sin(t*.4+w.ph*3);g.fillStyle=P.warm+Math.max(.05,a*.5)+')';g.fillRect(w.x,w.y,5,7)}
  if(gd)goldLight(gd.x+2.5,gd.y+3,M*.014,t);stepTen(t)}}},
dunes:function(){var sun={x:rr(.2,.8)*W,y:H*rr(.34,.5)},gb={x:rr(.1,.9)*W,y:H*rr(.1,.22)};
 return{bg:function(){sky();glow(sun.x,sun.y,M*.9,P.fog+'.5)',.5);dot(sun.x,sun.y,M*rr(.12,.2),P.fog+(P.light?'.85)':'.16)'));
  for(var i=0;i<5;i++){var y=H*(.5+i*.1);dune(y,H*rr(.03,.07),P.g(i/4),rr(3,7));}},
 init:function(){mkTen(.12,.42,{x0:.2,x1:.8,ax:1.6,ay:.8,r:.9})},
 fr:function(t){stepTen(t,SH.bird);goldAs('bird',gb.x+Math.sin(t*.2)*W*.04,gb.y+Math.cos(t*.3)*H*.03,sz(3.4),t)}}},
forest:function(){var mist=[],lamp={x:rr(.2,.8)*W,y:H*.8};
 return{bg:function(){sky();glow(W*rr(.2,.8),H*.3,H*.6,P.fog+'.5)',.25);for(var i=0;i<4;i++){pines(H*(.6+i*.12),H*(.22+i*.07),P.g(i/3),9-i);if(i<3){g.fillStyle=P.fog+(P.light?.18:.05)+')';g.fillRect(0,H*(.5+i*.12),W,H*.16)}}},
 init:function(){mkTen(.15,.75)},fr:function(t){goldLight(lamp.x,lamp.y,M*.02,t);stepTen(t)}}},
lake:function(){var hz=H*rr(.52,.62),o={x:rr(.2,.8)*W,y:hz-H*rr(.2,.36)};
 return{bg:function(){sky();glow(o.x,o.y,H*.6,P.gold,.22);peaks(hz,H*.3,P.g(.2),4);peaks(hz,H*.18,P.g(.7),6);g.fillStyle=P.g(.7);g.fillRect(0,hz-1,W,H-hz+1);
  g.save();g.beginPath();g.rect(0,hz,W,H-hz);g.clip();g.globalAlpha=.5;g.setTransform(1,0,0,-1,0,2*hz*dpr);g.drawImage(g.canvas,0,0);g.restore();g.setTransform(dpr,0,0,dpr,0,0);
  var q=g.createLinearGradient(0,hz,0,H);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(1,P.g(1,.6));g.fillStyle=q;g.fillRect(0,hz,W,H-hz)},
 init:function(){mkTen(.06,hz/H-.12)},
 fr:function(t){wavesLines(hz,t,5);for(var k=0;k<9;k++){g.fillStyle='rgba(245,185,66,'+(.3-k*.03)*(.6+.4*Math.sin(t*1.5+k))+')';g.fillRect(o.x-M*.03+Math.sin(t+k)*5,hz+(hz-o.y)+k*5-10,M*.06,2)}goldLight(o.x,o.y,M*.045,t);stepTen(t)}}},
lighthouse:function(){var hz=H*rr(.58,.68),left=R()<.5,lx=W*(left?rr(.12,.24):rr(.76,.88)),top=hz-H*.34;
 return{bg:function(){sky();g.fillStyle=P.g(.6);g.fillRect(0,hz,W,H-hz);var q=g.createLinearGradient(0,hz,0,H);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(1,'rgba(0,0,0,.4)');g.fillStyle=q;g.fillRect(0,hz,W,H-hz);
  g.fillStyle=P.g(1);g.beginPath();var s=left?1:-1,e=left?0:W;g.moveTo(e,H);g.lineTo(e,hz-H*.1);g.quadraticCurveTo(lx,hz-H*.16,lx+s*W*.1,hz-H*.02);g.quadraticCurveTo(lx+s*W*.16,hz+H*.1,lx+s*W*.14,H);g.closePath();g.fill();
  var tw=M*.03;g.fillStyle=P.g(.95,1,P.light?-6:10);g.beginPath();g.moveTo(lx-tw,hz-H*.12);g.lineTo(lx-tw*.6,top+tw);g.lineTo(lx+tw*.6,top+tw);g.lineTo(lx+tw,hz-H*.12);g.closePath();g.fill();g.fillStyle=P.g(1);g.fillRect(lx-tw*.8,top-tw*.4,tw*1.6,tw*.5);g.beginPath();g.moveTo(lx-tw*.7,top-tw*.4);g.lineTo(lx,top-tw*1.3);g.lineTo(lx+tw*.7,top-tw*.4);g.fill()},
 init:function(){mkTen(hz/H+.06,.92,{x0:left?.3:.06,x1:left?.94:.7,ay:.3})},
 fr:function(t){var a=t*.35,len=W*.8,sp=.12,y=top+M*.012;g.save();g.globalCompositeOperation=P.light?'source-over':'lighter';for(var k=0;k<2;k++){var an=a+k*Math.PI,cx=Math.cos(an),str=Math.abs(cx);var q=g.createLinearGradient(lx,y,lx+cx*len,y);q.addColorStop(0,'rgba(245,185,66,'+(.34*str)+')');q.addColorStop(1,'rgba(245,185,66,0)');g.fillStyle=q;g.beginPath();g.moveTo(lx,y);g.lineTo(lx+cx*len,y-len*sp*(.4+str));g.lineTo(lx+cx*len,y+len*sp*(.4+str));g.closePath();g.fill()}g.restore();
  wavesLines(hz,t);goldLight(lx,y,M*.016,t);stepTen(t,SH.boat)}}},
balloons:function(){var cl,gb={x:rr(.12,.88)*W,y:H*rr(.16,.3)};
 return{bg:function(){sky();glow(W*rr(.2,.8),H*.75,H*.7,P.fog+'.6)',.25);dune(H*.84,H*.05,P.g(.35),rr(4,8));dune(H*.93,H*.035,P.g(.9),rr(6,11))},
 init:function(){cl=clouds(5,.1,.6);mkTen(.2,.62,{ax:.8,ay:1.6,spread:1})},
 fr:function(t,dt){drawClouds(cl,t,dt);stepTen(t,SH.balloon);goldAs('balloon',gb.x+Math.sin(t*.16)*W*.03,gb.y+Math.cos(t*.22)*H*.04,sz(3.6),t)}}},
kites:function(){var cl,gk={x:rr(.15,.85)*W,y:H*rr(.12,.22)},base;
 return{bg:function(){sky();dune(H*.86,H*.04,P.g(.4),rr(4,8));dune(H*.94,H*.03,P.g(1),rr(6,10))},
 init:function(){cl=clouds(4,.1,.5);mkTen(.2,.6,{ax:1.3,ay:1.4,spread:1});base=[];for(var i=0;i<11;i++)base.push(W*rr(.1,.9))},
 fr:function(t,dt){drawClouds(cl,t,dt);g.strokeStyle=P.ink+'.22)';g.lineWidth=1;var gx=gk.x+Math.sin(t*.4)*W*.03,gy=gk.y+Math.cos(t*.5)*H*.03;
  for(var i=0;i<10;i++){var o=tens[i];g.beginPath();g.moveTo(o.x,o.y+o.r*5);g.quadraticCurveTo((o.x+base[i])/2,H*.8,base[i],H*.9);g.stroke()}g.beginPath();g.moveTo(gx,gy+sz(3.4)*5);g.quadraticCurveTo((gx+base[10])/2,H*.75,base[10],H*.9);g.stroke();
  stepTen(t,SH.kite);goldAs('kite',gx,gy,sz(3.6),t)}}},
lanterns:function(){var hz=H*rr(.72,.8),sm,st,gl={x:rr(.15,.85)*W,y:H*rr(.14,.3)};
 return{dark:1,bg:function(){sky();ridge(hz,H*.06,P.g(.7),.9);g.fillStyle=P.g(.9);g.fillRect(0,hz,W,H-hz)},
 init:function(){st=stars(60,.5);sm=[];for(var i=0;i<34;i++)sm.push({x:rr(0,W),y:rr(0,hz),v:rr(4,12),ph:rr(0,TAU),r:rr(1.2,2.6)});mkTen(.2,.66,{ay:1.5})},
 fr:function(t,dt){drawStars(st,t);for(var i=0;i<sm.length;i++){var s=sm[i];s.y-=s.v*dt*speed;if(s.y<-10){s.y=hz;s.x=rr(0,W)}var x=s.x+Math.sin(t*.5+s.ph)*8;glow(x,s.y,s.r*5,P.warm+'1)',.2);dot(x,s.y,s.r,P.warm+'.8)')}
  stepTen(t,SH.lantern);goldAs('lantern',gl.x+Math.sin(t*.2)*12,gl.y+Math.cos(t*.3)*8,sz(3.8),t);
  for(i=0;i<10;i++){var o=tens[i];g.fillStyle=P.ten;g.globalAlpha=.16;g.fillRect(o.x-o.r*2,hz+(hz-o.y)*.25+4,o.r*4,2);g.globalAlpha=1}}}},
sailboats:function(){var hz=H*rr(.4,.5),sun={x:rr(.15,.85)*W,y:hz-H*rr(.08,.2)},cl,gbx=rr(.1,.9)*W,gby;
 return{bg:function(){sky();glow(sun.x,sun.y,H*.6,P.fog+'.6)',.3);dot(sun.x,sun.y,M*.07,P.fog+(P.light?'.9)':'.2)'));for(var i=0;i<5;i++){g.fillStyle=P.g(.25+i*.18);g.beginPath();g.moveTo(0,H);var y=hz+(H-hz)*i/5,a=rr(0,TAU);for(var x=0;x<=W;x+=10)g.lineTo(x,y+Math.sin(x*.02+a)*4);g.lineTo(W,H);g.fill()}},
 init:function(){cl=clouds(4,.06,.3);mkTen(hz/H+.1,.9,{ax:1.4,ay:.25,spread:1});gby=hz+H*.05},
 fr:function(t,dt){drawClouds(cl,t,dt);wavesLines(hz,t,5);stepTen(t,SH.boat);goldAs('boat',gbx+Math.sin(t*.12)*W*.05,gby+Math.sin(t*.9)*2,sz(2.6),t)}}},
birds:function(){var disc={x:rr(.25,.75)*W,y:H*rr(.34,.5),r:M*rr(.2,.34)},gb={x:rr(.1,.9)*W,y:H*rr(.1,.2)},dir=R()<.5?1:-1,lead={x:W*.5,y:H*.4};
 return{bg:function(){sky();glow(disc.x,disc.y,disc.r*2.2,P.fog+'.7)',.35);dot(disc.x,disc.y,disc.r,P.fog+(P.light?'.8)':'.14)'));ridge(H*.86,H*.08,P.g(.5),.8);ridge(H*.94,H*.05,P.g(1),1.1)},
 init:function(){mkTen(.3,.5,{ax:.3,ay:.4,r:1});lead.y=H*rr(.3,.5)},
 fr:function(t){var px=((t*W*.035*dir)%(W*1.5)+W*1.5)%(W*1.5)-W*.25;if(dir<0)px=W-px+W*.0;for(var i=0;i<10;i++){var o=tens[i],k=Math.ceil(i/2),side=i%2?1:-1;o.hx=px-dir*k*M*.07;o.hy=lead.y+side*k*M*.045+Math.sin(t*.5)*H*.03}
  stepTen(t,SH.bird);goldAs('bird',gb.x-dir*Math.sin(t*.15)*W*.06,gb.y+Math.cos(t*.25)*H*.03,sz(3.6),t)}}},
snow:function(){var fl,cab={x:rr(.2,.8)*W,y:H*.8};
 return{bg:function(){sky();glow(W*rr(.2,.8),H*.2,H*.7,P.fog+'.6)',.2);pines(H*.72,H*.26,P.g(.3),10);pines(H*.84,H*.3,P.g(.75),8);g.fillStyle=P.light?'#fff':P.g(.2,1,30);g.beginPath();g.moveTo(0,H);for(var x=0;x<=W;x+=12)g.lineTo(x,H*.9+Math.sin(x*.008+2)*H*.03);g.lineTo(W,H);g.fill();
  var s=M*.05;g.fillStyle=P.g(1);g.fillRect(cab.x-s,cab.y,s*2,s*1.3);g.beginPath();g.moveTo(cab.x-s*1.3,cab.y);g.lineTo(cab.x,cab.y-s);g.lineTo(cab.x+s*1.3,cab.y);g.fill()},
 init:function(){fl=[];for(var i=0;i<120;i++)fl.push({x:rr(0,W),y:rr(0,H),r:rr(.8,2.6),v:rr(14,44),ph:rr(0,TAU)});mkTen(.1,.6)},
 fr:function(t,dt){g.fillStyle='rgba(255,255,255,.75)';for(var i=0;i<fl.length;i++){var f=fl[i];f.y+=f.v*dt*speed;if(f.y>H)f.y=-4;g.beginPath();g.arc(f.x+Math.sin(t*.8+f.ph)*10,f.y,f.r,0,TAU);g.fill()}
  var s=M*.05;if(GOLD){glow(cab.x,cab.y+s*.6,s*2.4,P.gold,.4);g.fillStyle=P.gold;g.fillRect(cab.x-s*.3,cab.y+s*.35,s*.6,s*.55)}stepTen(t)}}},
planets:function(){var pl={x:rr(.25,.75)*W,y:H*rr(.42,.6),r:M*rr(.18,.3)},tilt=rr(-.5,.5),st,sun={x:rr(.08,.92)*W,y:H*rr(.1,.22)},hue=rr(0,360);
 return{dark:1,bg:function(){sky();for(var i=0;i<3;i++)glow(rr(0,W),rr(0,H),M*rr(.4,.8),hsl(P.h+rr(-60,60),70,50),.12);
  var q=g.createRadialGradient(pl.x-pl.r*.4,pl.y-pl.r*.4,pl.r*.1,pl.x,pl.y,pl.r);q.addColorStop(0,hsl(hue,55,62));q.addColorStop(1,hsl(hue+30,55,14));g.fillStyle=q;g.beginPath();g.arc(pl.x,pl.y,pl.r,0,TAU);g.fill();
  g.save();g.beginPath();g.arc(pl.x,pl.y,pl.r,0,TAU);g.clip();for(i=0;i<6;i++){g.fillStyle='rgba(255,255,255,'+rr(.03,.1)+')';g.fillRect(pl.x-pl.r,pl.y-pl.r+rr(0,2)*pl.r,pl.r*2,pl.r*rr(.04,.14))}g.restore();
  var mo=rr(0,TAU);dot(pl.x+Math.cos(mo)*pl.r*2.6,pl.y+Math.sin(mo)*pl.r*1.2,pl.r*.14,hsl(hue+150,30,60))},
 init:function(){st=stars(140,1);mkTen(.2,.8,{ax:0,ay:0})},
 fr:function(t){drawStars(st,t);g.save();g.translate(pl.x,pl.y);g.rotate(tilt);g.strokeStyle=P.ink+'.22)';g.lineWidth=M*.012;g.beginPath();g.ellipse(0,0,pl.r*1.9,pl.r*.42,0,0,TAU);g.stroke();g.restore();
  for(var i=0;i<10;i++){var o=tens[i],a=t*(.18+i*.012)+i*TAU/10,ex=Math.cos(a)*pl.r*(1.7+(i%3)*.22),ey=Math.sin(a)*pl.r*(.38+(i%3)*.05);o.hx=pl.x+ex*Math.cos(tilt)-ey*Math.sin(tilt);o.hy=pl.y+ex*Math.sin(tilt)+ey*Math.cos(tilt)}
  goldLight(sun.x,sun.y,M*.022,t);stepTen(t,null,1)}}},
orbit:function(){var c={x:rr(.3,.7)*W,y:H*rr(.4,.6)},rings=[],off=R()<.4;
 return{bg:function(){sky();glow(c.x,c.y,M*.9,P.fog+'.5)',P.light?.5:.1);for(var i=0;i<10;i++)rings.push(M*(.12+i*rr(.06,.085)));g.lineWidth=1;for(i=0;i<10;i++){g.strokeStyle=P.ink+(.1+.02*(i%3))+')';g.setLineDash(i%3==1?[3,7]:[]);g.beginPath();g.arc(c.x,c.y,rings[i],0,TAU);g.stroke()}g.setLineDash([])},
 init:function(){mkTen(.2,.8,{ax:0,ay:0,r:1.1})},
 fr:function(t){for(var i=0;i<10;i++){var o=tens[i],a=o.ph+t*(.5/(1+i*.35))*(i%2?1:-1);o.hx=c.x+Math.cos(a)*rings[i];o.hy=c.y+Math.sin(a)*rings[i]*.96}
  if(off)goldLight(c.x+M*.5*Math.cos(1+t*.03),c.y-M*.34,M*.03,t);else goldLight(c.x,c.y,M*.045,t);stepTen(t,null,1)}}},
constellation:function(){var st,gs={x:rr(.1,.9)*W,y:H*rr(.62,.84)};
 return{dark:1,bg:function(){sky();for(var i=0;i<3;i++)glow(rr(0,W),rr(0,H),M*rr(.5,.9),hsl(P.h+rr(-50,50),70,50),.1)},
 init:function(){st=stars(170,1);mkTen(.12,.6,{x0:.14,x1:.86,r:1.2})},
 fr:function(t){drawStars(st,t);g.strokeStyle=P.ten;g.lineWidth=1;for(var i=0;i<10;i++){var a=tens[i],b=tens[(i+1)%10],c=tens[(i+3)%10];g.globalAlpha=.3;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();g.globalAlpha=.1;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(c.x,c.y);g.stroke()}g.globalAlpha=1;
  if(GOLD){g.strokeStyle='rgba(245,185,66,.35)';g.setLineDash([2,6]);g.beginPath();g.arc(gs.x,gs.y,M*(.08+.01*Math.sin(t)),0,TAU);g.stroke();g.setLineDash([])}goldLight(gs.x,gs.y,M*.024,t);stepTen(t,null,1)}}},
bauhaus:function(){var spin={x:0,y:0,r:0,c:''},row=[],gx,gy;
 return{bg:function(){flat(P.light?P.top:P.g(.9));var n=Math.floor(rr(6,10));for(var i=0;i<n;i++){var x=rr(.05,.95)*W,y=rr(.05,.95)*H,r=M*rr(.12,.5),c=pick(P.acc),k=Math.floor(rr(0,6));g.globalAlpha=rr(.55,.95);g.fillStyle=c;g.strokeStyle=c;
   if(k==0){g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}else if(k==1){g.beginPath();g.arc(x,y,r,Math.PI*Math.floor(rr(0,4))/2,Math.PI*Math.floor(rr(0,4))/2+Math.PI);g.fill()}
   else if(k==2){g.save();g.translate(x,y);g.rotate(Math.floor(rr(0,4))*.785);g.fillRect(-r,-r*.18,r*2,r*.36);g.restore()}
   else if(k==3){g.lineWidth=M*.012;for(var j=0;j<5;j++){g.beginPath();g.arc(x,y,r*(.3+j*.17),0,Math.PI*rr(.5,1.6));g.stroke()}}
   else if(k==4){g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r,y+r*.8);g.lineTo(x-r,y+r*.8);g.closePath();g.fill()}
   else{var s=r*.16;for(var a=0;a<5;a++)for(var b=0;b<5;b++)dot(x+(a-2)*s*2.2,y+(b-2)*s*2.2,s*.45,c)}}g.globalAlpha=1;
  spin={x:rr(.2,.8)*W,y:rr(.25,.75)*H,r:M*rr(.2,.36),c:pick(P.acc)}},
 init:function(){mkTen(.3,.7,{ax:.2,ay:.5,r:1.5});var x0=W*rr(.1,.3),y0=H*rr(.25,.6),gap=M*.1;for(var i=0;i<10;i++){tens[i].hx=tens[i].x=x0+(i%5)*gap;tens[i].hy=tens[i].y=y0+Math.floor(i/5)*gap}gx=x0+5.6*gap+rr(0,W*.2);gy=y0+rr(-.6,1.6)*gap},
 fr:function(t){g.strokeStyle=spin.c;g.lineWidth=M*.01;g.globalAlpha=.8;g.beginPath();g.arc(spin.x,spin.y,spin.r,t*.2,t*.2+2.2);g.stroke();g.beginPath();g.arc(spin.x,spin.y,spin.r*.7,-t*.3,-t*.3+1.4);g.stroke();g.globalAlpha=1;
  for(var i=0;i<10;i++){var o=tens[i];o.x+=(o.hx-o.x)*.02;dot(o.x,o.y,o.r*2,P.light?'rgba(0,0,0,.08)':'rgba(0,0,0,.25)')}stepTen(t,function(x,y,s,c){dot(x,y,s*1.7,c)});if(GOLD){glow(gx,gy,M*.12,P.gold,.3);dot(gx,gy,sz(3.2)*1.9,P.gold)}}}},
contours:function(){var L=[],gp={x:rr(.15,.85)*W,y:H*rr(.2,.8)};
 return{bg:function(){sky();for(var i=0;i<3;i++)glow(rr(0,W),rr(0,H),M*rr(.5,1),pick(P.acc),.16)},
 init:function(){var n=Math.floor(rr(11,17)),a=rr(0,TAU),b=rr(0,TAU),f1=rr(.004,.009),f2=rr(.011,.02);for(var i=0;i<n;i++)L.push({y:H*(i+.5)/n,a:a+i*rr(.2,.34),b:b+i*.5,f1:f1,f2:f2,A:H*rr(.03,.07)});mkTen(.1,.9,{ax:0,ay:0});for(i=0;i<10;i++){tens[i].ln=Math.floor(rr(0,n));tens[i].v=rr(.02,.06)*(R()<.5?1:-1)}},
 fr:function(t){function yy(l,x){return l.y+Math.sin(x*l.f1+l.a+t*.12)*l.A+Math.sin(x*l.f2+l.b-t*.08)*l.A*.45}
  g.lineWidth=1.2;for(var i=0;i<L.length;i++){g.strokeStyle=P.ink+(i%4==0?.3:.13)+')';g.beginPath();for(var x=0;x<=W;x+=12){var y=yy(L[i],x);x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
  for(i=0;i<10;i++){var o=tens[i];o.hx=((o.ph*W+t*o.v*W)%W+W)%W;o.hy=yy(L[o.ln],o.hx);if(Math.abs(o.hx-o.x)>W*.5)o.x=o.hx}
  goldLight(gp.x,gp.y,M*.03,t);stepTen(t,null,1)}}},
waves:function(){var hz=H*rr(.34,.5),sun={x:rr(.2,.8)*W,y:hz-H*rr(.06,.16)},rows=[];
 return{bg:function(){sky();glow(sun.x,sun.y,H*.7,P.gold,.25);var r=M*rr(.07,.11),n=Math.ceil((H-hz)/(r*.5))+1;for(var i=0;i<n;i++)rows.push({y:hz+i*r*.5+r*.4,r:r,off:(i%2)*r,k:i/(n-1)})},
 init:function(){mkTen(.08,hz/H-.06)},
 fr:function(t){for(var i=0;i<rows.length;i++){var w=rows[i],dy=Math.sin(t*.9+i*.7)*w.r*.08,dx=Math.sin(t*.4+i)*w.r*.12;for(var x=-w.r+w.off+dx-w.r;x<W+w.r;x+=w.r*2){g.fillStyle=P.g(w.k);g.beginPath();g.arc(x,w.y+dy,w.r*1.02,Math.PI,TAU);g.fill();g.strokeStyle=P.ink+'.2)';g.lineWidth=1.2;for(var k=1;k<=3;k++){g.beginPath();g.arc(x,w.y+dy,w.r*(1-k*.24),Math.PI,TAU);g.stroke()}}}
  goldLight(sun.x,sun.y,M*.05,t);stepTen(t)}}},
mosaic:function(){var cells=[],cs,kind=Math.floor(rr(0,3)),gi;
 return{bg:function(){flat(P.g(.8));cs=M/rr(6,10);var cols=Math.ceil(W/cs),rows=Math.ceil(H/cs);for(var y=0;y<rows;y++)for(var x=0;x<cols;x++){var c=R()<.22?pick(P.acc):P.g(rr(0,1)),cx=x*cs,cy=y*cs;g.fillStyle=c;g.globalAlpha=rr(.5,1);
   if(kind==0)g.fillRect(cx+1,cy+1,cs-2,cs-2);else if(kind==1){g.beginPath();g.arc(cx+cs/2,cy+cs/2,cs*.44,0,TAU);g.fill()}else{var f=R()<.5;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+cs,f?cy:cy+cs);g.lineTo(f?cx+cs:cx,cy+cs);g.closePath();g.fill();g.fillStyle=P.g(rr(0,1));g.beginPath();g.moveTo(cx+cs,cy+cs);g.lineTo(f?cx:cx+cs,f?cy+cs:cy);g.lineTo(f?cx:cx,f?cy:cy);g.closePath();g.fill()}
   cells.push({x:cx+cs/2,y:cy+cs/2,ph:rr(0,TAU)})}g.globalAlpha=1},
 init:function(){mkTen(.1,.9,{ax:0,ay:0});var used={};for(var i=0;i<11;i++){var k;do{k=Math.floor(R()*cells.length)}while(used[k]);used[k]=1;if(i<10){tens[i].hx=tens[i].x=cells[k].x;tens[i].hy=tens[i].y=cells[k].y;tens[i].r=cs*.13}else gi=cells[k]}},
 fr:function(t){for(var i=0;i<cells.length;i+=3){var c=cells[i],a=Math.max(0,Math.sin(t*.6+c.ph))*.12;g.fillStyle='rgba(255,255,255,'+a+')';g.fillRect(c.x-cs/2,c.y-cs/2,cs,cs)}
  stepTen(t,SH.tile);if(GOLD){glow(gi.x,gi.y,cs*1.6,P.gold,.4);g.fillStyle=P.gold;g.fillRect(gi.x-cs*.44,gi.y-cs*.44,cs*.88,cs*.88)}}}},
rosette:function(){var c={x:rr(.3,.7)*W,y:H*rr(.42,.58)},n=10,st;
 return{bg:function(){sky();glow(c.x,c.y,M*.9,pick(P.acc),.22)},
 init:function(){st=P.light?[]:stars(60,1);mkTen(.2,.8,{ax:0,ay:0,r:1.1})},
 fr:function(t){drawStars(st,t);var rad=[.46,.34,.22],stp=[3,4,3];for(var k=0;k<3;k++){var r=M*rad[k],rot=t*(.05+k*.03)*(k%2?-1:1);g.strokeStyle=k==0?P.ten:P.ink+'.3)';g.globalAlpha=k==0?.5:1;g.lineWidth=1.2;g.beginPath();for(var i=0;i<=n;i++){var a=rot+i*stp[k]*TAU/n,x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();g.globalAlpha=1;
   g.strokeStyle=P.ink+'.12)';g.beginPath();g.arc(c.x,c.y,r,0,TAU);g.stroke();
   if(k==0)for(i=0;i<10;i++){var b=rot+i*TAU/n;tens[i].hx=c.x+Math.cos(b)*r;tens[i].hy=c.y+Math.sin(b)*r}}
  goldLight(c.x,c.y,M*.04,t);stepTen(t,null,1)}}},
ribbons:function(){var B=[],gp={x:rr(.1,.9)*W,y:H*rr(.1,.2)};
 return{bg:function(){sky()},init:function(){var n=Math.floor(rr(4,8));for(var i=0;i<n;i++)B.push({y:H*rr(.25,.95),h:H*rr(.05,.16),f:rr(.003,.009),a:rr(0,TAU),sp:rr(.1,.4)*(R()<.5?1:-1),A:H*rr(.05,.14),c:pick(P.acc)});mkTen(.2,.8,{ax:0,ay:0});for(i=0;i<10;i++){tens[i].ln=i%n;tens[i].v=rr(.02,.05)}},
 fr:function(t){function yy(b,x){return b.y+Math.sin(x*b.f+b.a+t*b.sp)*b.A+Math.sin(x*b.f*2.3+b.a*2-t*b.sp*.6)*b.A*.3}
  for(var i=0;i<B.length;i++){var b=B[i];g.fillStyle=b.c;g.globalAlpha=.5;g.beginPath();for(var x=0;x<=W;x+=14)x?g.lineTo(x,yy(b,x)):g.moveTo(x,yy(b,x));for(x=W;x>=0;x-=14)g.lineTo(x,yy(b,x)+b.h*(1+.4*Math.sin(x*.004+t*.3+i)));g.closePath();g.fill()}g.globalAlpha=1;
  for(i=0;i<10;i++){var o=tens[i];o.hx=((o.ph*W+t*o.v*W)%W+W)%W;o.hy=yy(B[o.ln],o.hx);if(Math.abs(o.hx-o.x)>W*.5)o.x=o.hx}
  goldLight(gp.x,gp.y,M*.03,t);stepTen(t,null,1)}}},
deepsea:function(){var bub,fishy=R()<.5,gp={x:rr(.15,.85)*W,y:H*rr(.55,.8)},dir=R()<.5?1:-1;
 return{dark:1,bg:function(){var q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,P.bot);q.addColorStop(1,P.top);g.fillStyle=q;g.fillRect(0,0,W,H);g.save();g.globalCompositeOperation='lighter';for(var i=0;i<7;i++){var x=rr(0,W),w=rr(.03,.1)*W;var r=g.createLinearGradient(0,0,0,H*.9);r.addColorStop(0,'rgba(255,255,255,.09)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.beginPath();g.moveTo(x,0);g.lineTo(x+w,0);g.lineTo(x+w*2.5+W*.1,H);g.lineTo(x+W*.1,H);g.fill()}g.restore();dune(H*.93,H*.03,P.g(1),rr(5,9));
  g.strokeStyle=P.g(.9);g.lineWidth=3;g.lineCap='round';for(i=0;i<14;i++){var sx=rr(0,W),sh=rr(.08,.3)*H;g.beginPath();g.moveTo(sx,H);g.quadraticCurveTo(sx+rr(-30,30),H-sh*.5,sx+rr(-20,20),H-sh);g.stroke()}},
 init:function(){bub=[];for(var i=0;i<40;i++)bub.push({x:rr(0,W),y:rr(0,H),r:rr(1,4),v:rr(10,34),ph:rr(0,TAU)});if(fishy){mkTen(.25,.6,{ax:.4,ay:.6,x0:.3,x1:.7});for(i=0;i<10;i++){tens[i].dir=dir;tens[i].off=tens[i].hx-W*.5}}else mkTen(.15,.7,{ay:1.8})},
 fr:function(t,dt){g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=1;for(var i=0;i<bub.length;i++){var b=bub[i];b.y-=b.v*dt*speed;if(b.y<-6)b.y=H+6;g.beginPath();g.arc(b.x+Math.sin(t+b.ph)*6,b.y,b.r,0,TAU);g.stroke()}
  if(fishy){var px=((t*W*.04)%(W*1.6));px=dir>0?px-W*.3:W*1.3-px;for(i=0;i<10;i++)tens[i].hx=px+tens[i].off*.6;stepTen(t,SH.fish);goldAs('fish',gp.x-dir*Math.sin(t*.2)*W*.08,gp.y,sz(3.4),t,-dir*(Math.cos(t*.2)>0?1:-1))}
  else{stepTen(t,SH.jelly);goldAs('jelly',gp.x+Math.sin(t*.2)*14,gp.y-H*.3+Math.cos(t*.3)*10,sz(3.6),t)}}}},
comets:function(){var st,cm=[],gc={y:H*rr(.2,.5),a:rr(.12,.3)};
 return{dark:1,bg:function(){sky();for(var i=0;i<3;i++)glow(rr(0,W),rr(0,H*.7),M*rr(.4,.9),hsl(P.h+rr(-70,70),70,50),.12);ridge(H*.9,H*.07,P.g(1),.9)},
 init:function(){st=stars(150,.85);mkTen(.1,.7)},
 fr:function(t,dt){drawStars(st,t);if(cm.length<5&&Math.random()<.035)cm.push({x:Math.random()*W*1.2,y:-10,v:500+Math.random()*400,l:60+Math.random()*120,a:1});
  for(var i=cm.length-1;i>=0;i--){var c=cm[i];c.x-=c.v*dt*.8;c.y+=c.v*dt*.5;c.a-=dt*.7;if(c.a<=0||c.y>H){cm.splice(i,1);continue}var q=g.createLinearGradient(c.x,c.y,c.x+c.l*.85,c.y-c.l*.53);q.addColorStop(0,'rgba(255,255,255,'+c.a+')');q.addColorStop(1,'rgba(255,255,255,0)');g.strokeStyle=q;g.lineWidth=1.5;g.beginPath();g.moveTo(c.x,c.y);g.lineTo(c.x+c.l*.85,c.y-c.l*.53);g.stroke()}
  if(GOLD){var gx=W*1.15-((t*W*.03)%(W*1.4)),gy=gc.y+(W-gx)*gc.a*.3,L=M*.5;var q2=g.createLinearGradient(gx,gy,gx+L,gy-L*gc.a);q2.addColorStop(0,'rgba(245,185,66,.6)');q2.addColorStop(1,'rgba(245,185,66,0)');g.fillStyle=q2;g.beginPath();g.moveTo(gx,gy-M*.012);g.lineTo(gx+L,gy-L*gc.a);g.lineTo(gx,gy+M*.012);g.fill();goldLight(gx,gy,M*.02,t)}stepTen(t)}}},
eclipse:function(){var d={x:rr(.3,.7)*W,y:H*rr(.4,.55),r:M*rr(.2,.3)},st,ba=rr(0,TAU);
 return{dark:1,bg:function(){sky();ridge(H*.92,H*.06,P.g(1),1)},init:function(){st=stars(120,.9);mkTen(.08,.8)},
 fr:function(t){drawStars(st,t);g.save();g.globalCompositeOperation='lighter';for(var k=0;k<3;k++)glow(d.x,d.y,d.r*(1.5+k*.5+.05*Math.sin(t*.7+k)),k?P.ten:'#fff',.16);g.restore();
  for(var i=0;i<28;i++){var a=i*TAU/28+t*.02,l=d.r*(1.12+.25*Math.abs(Math.sin(i*2.3+t*.3)));g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=1;g.beginPath();g.moveTo(d.x+Math.cos(a)*d.r,d.y+Math.sin(a)*d.r);g.lineTo(d.x+Math.cos(a)*l,d.y+Math.sin(a)*l);g.stroke()}
  dot(d.x,d.y,d.r,P.g(1,1,-2));goldLight(d.x+Math.cos(ba)*d.r,d.y+Math.sin(ba)*d.r,M*.02,t);stepTen(t)}}},
arches:function(){var win=[],gi;
 return{bg:function(){flat(P.g(.55));var q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(1,'rgba(0,0,0,.35)');g.fillStyle=q;g.fillRect(0,0,W,H);var rows=Math.floor(rr(2,4)),ah=H/(rows+.4),aw=ah*rr(.42,.6),gap=aw*rr(.35,.7),x0=rr(-aw,0);
  for(var r=0;r<rows;r++){for(var x=x0+(r%2)*aw*.5;x<W;x+=aw+gap){var y=ah*.3+r*ah;g.fillStyle=P.g(1);g.beginPath();g.moveTo(x,y+ah*.72);g.lineTo(x,y+aw*.5);g.arc(x+aw/2,y+aw*.5,aw/2,Math.PI,TAU);g.lineTo(x+aw,y+ah*.72);g.closePath();g.fill();if(x>0&&x+aw<W)win.push({x:x,y:y,w:aw,h:ah*.72})}g.fillStyle=P.g(.3,.5);g.fillRect(0,ah*.3+r*ah+ah*.74,W,ah*.035)}},
 init:function(){mkTen(.1,.9,{ax:0,ay:0});var used={};for(var i=0;i<11&&i<win.length;i++){var k;do{k=Math.floor(R()*win.length)}while(used[k]);used[k]=1;if(i<10)tens[i].w=win[k];else gi=win[k]}},
 fr:function(t){function lit(w,c,a){g.save();g.globalAlpha=a;g.fillStyle=c;g.beginPath();g.moveTo(w.x,w.y+w.h);g.lineTo(w.x,w.y+w.w*.5);g.arc(w.x+w.w/2,w.y+w.w*.5,w.w/2,Math.PI,TAU);g.lineTo(w.x+w.w,w.y+w.h);g.closePath();g.fill();g.restore();glow(w.x+w.w/2,w.y+w.h*.5,w.w*1.6,c,.18*a)}
  for(var i=0;i<10;i++){var o=tens[i];if(o.w)lit(o.w,P.ten,.55+.3*Math.sin(t*.7+o.ph))}if(gi&&GOLD)lit(gi,P.gold,.9)}}},
road:function(){var hz=H*rr(.46,.56),vx=W*rr(.35,.65),st;
 return{bg:function(){sky();glow(vx,hz,H*.8,P.gold,.3);ridge(hz,H*.05,P.g(.3),.8,30);g.fillStyle=P.g(.7);g.fillRect(0,hz,W,H-hz);g.fillStyle=P.g(1);g.beginPath();g.moveTo(vx-2,hz);g.lineTo(vx+2,hz);g.lineTo(vx+W*.42,H);g.lineTo(vx-W*.42,H);g.closePath();g.fill()},
 init:function(){st=P.light?[]:stars(80,hz/H);mkTen(.1,.9,{ax:0,ay:0});for(var i=0;i<10;i++){var k=Math.floor(i/2),s=i%2?1:-1,d=Math.pow((k+1)/5.6,1.9),o=tens[i];o.hx=o.x=vx+s*(W*.46*d+6);o.hy=o.y=hz+(H-hz)*d*.8-H*.3*d;o.r=sz(1.2)+d*sz(3.4);o.by=hz+(H-hz)*d*.8;o.ax=o.ay=0}},
 fr:function(t){drawStars(st,t);for(var k=0;k<7;k++){var z=((k/7+t*.12)%1),d=z*z,y=hz+(H-hz)*d,w=1+d*M*.02,l=(H-hz)*.07*d+2;g.fillStyle=P.ink+(.15+.5*d)+')';g.fillRect(vx-w/2+(vx<W/2?0:0),y,w,l)}
  g.strokeStyle=P.g(1,1,P.light?-5:8);for(var i=0;i<10;i++){var o=tens[i];g.lineWidth=Math.max(1,o.r*.35);g.beginPath();g.moveTo(o.hx,o.by);g.lineTo(o.hx,o.hy);g.stroke()}
  goldLight(vx,hz-H*.04,M*.05,t);stepTen(t,null,1)}}},
tree:function(){var tx=W*rr(.3,.7),gy=H*.88,cr=[],hang=[],st,gX=0,gY=0;
 return{bg:function(){sky();glow(W*rr(.1,.9),H*.3,H*.7,P.fog+'.5)',.2);dune(gy,H*.03,P.g(1),rr(3,6));g.fillStyle=P.g(1);var tw=M*.035;g.beginPath();g.moveTo(tx-tw*1.6,gy+H*.03);g.quadraticCurveTo(tx-tw*.5,gy-H*.1,tx-tw*.6,H*.45);g.lineTo(tx+tw*.6,H*.45);g.quadraticCurveTo(tx+tw*.5,gy-H*.1,tx+tw*1.6,gy+H*.03);g.fill();
  for(var i=0;i<16;i++){var a=rr(0,TAU),d=rr(0,1),c={x:tx+Math.cos(a)*M*.34*d,y:H*.36+Math.sin(a)*M*.2*d,r:M*rr(.09,.16)};cr.push(c);dot(c.x,c.y,c.r,P.g(1))}},
 init:function(){st=P.light?[]:stars(70,.8);mkTen(.5,.7,{ax:0,ay:0});for(var i=0;i<11;i++){var x=tx+M*(-.42+.84*(i+rr(.1,.9))/11),h={x:x,y0:H*.36+M*rr(.1,.18),l:M*rr(.06,.2),ph:rr(0,TAU)};hang.push(h)}hang.sort(function(){return R()-.5})},
 fr:function(t){drawStars(st,t);g.strokeStyle=P.g(1);g.lineWidth=1;for(var i=0;i<11;i++){var h=hang[i],sw=Math.sin(t*.9+h.ph)*.12,x=h.x+Math.sin(sw)*h.l,y=h.y0+Math.cos(sw)*h.l;g.beginPath();g.moveTo(h.x,h.y0-M*.05);g.lineTo(x,y);g.stroke();if(i<10){tens[i].hx=x;tens[i].hy=y}else{gX=x;gY=y}}
  stepTen(t,SH.lantern);goldAs('lantern',gX,gY,sz(3.4),t)}}},
bokeh:function(){var b=[],gp={x:rr(.15,.85)*W,y:H*rr(.2,.8)};
 return{bg:function(){sky()},init:function(){for(var i=0;i<16;i++)b.push({x:rr(0,W),y:rr(0,H),r:M*rr(.08,.3),c:pick(P.acc),ph:rr(0,TAU),sp:rr(.05,.2)});mkTen(.12,.88)},
 fr:function(t){g.save();if(!P.light)g.globalCompositeOperation='lighter';for(var i=0;i<b.length;i++){var o=b[i],x=o.x+Math.sin(t*o.sp+o.ph)*M*.1,y=o.y+Math.cos(t*o.sp*.8+o.ph)*M*.08;g.globalAlpha=.16+.08*Math.sin(t*.4+o.ph);g.fillStyle=o.c;g.beginPath();g.arc(x,y,o.r,0,TAU);g.fill();g.globalAlpha=.25;g.strokeStyle=o.c;g.lineWidth=1.5;g.stroke()}g.restore();g.globalAlpha=1;goldLight(gp.x,gp.y,M*.035,t);stepTen(t)}}},
retro:function(){var hz=H*rr(.56,.66),sun={x:W*rr(.3,.7),y:hz-H*.04,r:M*rr(.26,.36)},st;
 return{bg:function(){sky();g.save();g.beginPath();g.rect(0,0,W,hz);g.clip();var q=g.createLinearGradient(0,sun.y-sun.r,0,sun.y+sun.r);q.addColorStop(0,P.acc[1]);q.addColorStop(1,P.acc[3]);g.fillStyle=q;g.globalAlpha=.9;g.beginPath();g.arc(sun.x,sun.y,sun.r,0,TAU);g.fill();g.globalAlpha=1;
  g.globalCompositeOperation='destination-out';for(var i=0;i<6;i++){var y=sun.y-sun.r*.1+i*sun.r*.17;g.fillRect(sun.x-sun.r,y,sun.r*2,sun.r*(.02+i*.016))}g.restore();
  g.save();g.globalCompositeOperation='destination-over';sky();g.restore();g.fillStyle=P.g(1);g.fillRect(0,hz,W,H-hz)},
 init:function(){st=P.light?[]:stars(70,hz/H);mkTen(.08,hz/H-.12)},
 fr:function(t){drawStars(st,t);g.strokeStyle=P.ten;g.lineWidth=1;g.globalAlpha=.4;for(var i=-12;i<=12;i++){g.beginPath();g.moveTo(sun.x+i*W*.012,hz);g.lineTo(sun.x+i*W*.16,H);g.stroke()}for(var k=0;k<8;k++){var z=((k/8+t*.08)%1),y=hz+(H-hz)*z*z;g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}g.globalAlpha=1;
  goldLight(sun.x+sun.r*.9,sun.y-sun.r*.95,M*.022,t);stepTen(t)}}},
crowd:function(){var gy=H*rr(.76,.84),side=R()<.5?1:-1,gx,cl,hill;
 return{bg:function(){sky();glow(W*(side>0?.82:.18),H*.5,H*.8,P.gold,.22);dune(gy-H*.1,H*.03,P.g(.3),rr(3,6));g.fillStyle=P.g(1);g.fillRect(0,gy,W,H-gy);
  gx=W*(side>0?rr(.78,.9):rr(.1,.22));hill=H*rr(.1,.2);g.beginPath();g.moveTo(gx-W*.16,gy+1);g.quadraticCurveTo(gx,gy-hill*2,gx+W*.16,gy+1);g.fill()},
 init:function(){cl=clouds(4,.08,.4);mkTen(.5,.6,{ax:0,ay:0});var x0=W*(side>0?.08:.36),gap=W*.056;for(var i=0;i<10;i++){var o=tens[i];o.hx=o.x=x0+i*gap+rr(-4,4);o.hy=o.y=gy+2;o.r=sz(3.3)*rr(.9,1.12)}},
 fr:function(t,dt){drawClouds(cl,t,dt);for(var i=0;i<10;i++){var o=tens[i];o.x+=(o.hx-o.x)*.04;o.y+=(o.hy+Math.max(0,Math.sin(t*1.2+i*.5))*-1.5-o.y)*.2;var dx=o.x-ptr.x,dy=o.y-M*.1-ptr.y,d2=dx*dx+dy*dy,R2=M*M*.05;if(ptr.on&&react&&d2<R2)o.x+=(dx>0?1:-1)*(1-d2/R2)*3;SH.person(o.x,o.y,o.r,P.ten,t,o.ph)}
  goldAs('person',gx,gy-hill+2,sz(3.5),t)}}}};

function build(){var r=host.getBoundingClientRect();W=Math.max(300,Math.round(r.width));H=Math.max(160,Math.round(r.height));M=Math.min(W,H);dpr=Math.min(window.devicePixelRatio||1,2);
 cv.width=W*dpr;cv.height=H*dpr;cv.style.width='100%';cv.style.height='100%';
 R=mul(seed);var names=[],k;
 if(EP_VARIETY==='wild'){for(k in SC)if(EP_BANNED.indexOf(k)<0)names.push(k)}else names=(CF.scenes&&CF.scenes.length)?CF.scenes:['night'];
 var nm=CF.force||pick(names);if(!SC[nm])nm='night';
 var probe=SC[nm];R=mul(seed^0x9e3779b9);P=palette(/dark:1/.test(String(probe))?'dark':null);if(CF.mood&&MOODS[CF.mood]){R=mul(seed);var keep=EP_VARIETY;P=palette();for(var z=0;z<400&&P.name!==CF.mood;z++)P=palette()}
 R=mul(seed+7);tens=[];
 if(!bg)bg=document.createElement('canvas');bg.width=cv.width;bg.height=cv.height;
 var real=g;g=bg.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);S=SC[nm]();S.bg();g.setTransform(dpr,0,0,dpr,0,0);S.init();g=real;g.setTransform(dpr,0,0,dpr,0,0);host.classList.add('ready');host.setAttribute('data-scene',nm+'/'+P.name)}
var t0=0,last=0,run=false,vis=true;
function frame(ts){if(!run)return;requestAnimationFrame(frame);if(ts-last<FRAME)return;var dt=Math.min(.1,(ts-last)/1000||.033);last=ts;t0+=dt*speed;
 g.setTransform(1,0,0,1,0,0);g.drawImage(bg,0,0);g.setTransform(dpr,0,0,dpr,0,0);S.fr(t0,dt);if(ptr.on&&react)glow(ptr.x,ptr.y,60,P.ten,.1)}
function start(){if(run||reduce||!vis)return;run=true;last=0;requestAnimationFrame(frame)}
function still(){for(var i=0;i<40;i++){g.setTransform(1,0,0,1,0,0);g.drawImage(bg,0,0);g.setTransform(dpr,0,0,dpr,0,0);S.fr(3+i*.03,.03)}}
function move(e){var r=cv.getBoundingClientRect();ptr.x=(e.clientX-r.left)*(W/r.width);ptr.y=(e.clientY-r.top)*(H/r.height);ptr.on=true}
host.addEventListener('pointermove',move,{passive:true});host.addEventListener('pointerdown',move,{passive:true});
host.addEventListener('pointerleave',function(){ptr.on=false});host.addEventListener('pointerup',function(){ptr.on=false});
build();if(reduce)still();else start();
if('IntersectionObserver' in window)new IntersectionObserver(function(es){vis=es[0].isIntersecting;if(vis)start();else run=false}).observe(host);
var rz;window.addEventListener('resize',function(){clearTimeout(rz);rz=setTimeout(function(){build();if(reduce)still()},180)});
document.addEventListener('visibilitychange',function(){if(document.hidden)run=false;else start()});
})();
