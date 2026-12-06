/* Ten voices agree and move as one. One stands apart and watches. It answers mouse and touch:
   the ten follow the pointer together, the one never follows. */
(function(){
var c=document.getElementById('hero-canvas');if(!c)return;
var x=c.getContext('2d'),reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var W,H,DPR,N=10,nodes=[],gold,ten,t0=0,vis=true,scroll=0,mobile=false,raf;
var px=-1,py=-1,pin=false,pt=0;           /* pointer position, inside?, last time it moved */
var hx,hy,fx,fy,vx=0,vy=0;                /* home of the ten, flock centre and its speed */
var gx,gy,ex,ey;                          /* home of the eleventh and its drift */
var R,ripples=[];
function colors(){var s=getComputedStyle(document.documentElement);ten=s.getPropertyValue('--ten').trim();gold=s.getPropertyValue('--gold').trim()}
function rgba(h,a){if(h.charAt(0)!=='#')return h;var n=parseInt(h.slice(1),16);return'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')'}
function size(){DPR=Math.min(window.devicePixelRatio||1,2);var b=c.getBoundingClientRect();W=b.width;H=b.height;c.width=W*DPR;c.height=H*DPR;x.setTransform(DPR,0,0,DPR,0,0);mobile=W<700;init()}
function init(){
 hx=mobile?W*.5:W*.72;hy=mobile?H*.2:H*.42;R=Math.min(W,H)*(mobile?.2:.2);
 gx=mobile?W*.74:W*.56;gy=mobile?H*.43:H*.8;
 var art=document.getElementById('hero-art');if(art){var ar=art.getBoundingClientRect(),cb=c.getBoundingClientRect();hx=ar.left-cb.left+ar.width/2;hy=ar.top-cb.top+ar.height/2;R=ar.width*.5;gx=Math.min(W-24,hx+R*1.05);gy=hy+R*1.05}
 fx=hx;fy=hy;vx=vy=0;ex=ey=0;
 nodes=[];for(var i=0;i<N;i++){var a=i/N*Math.PI*2;nodes.push({a:a,k:.82+((i*37)%10)/28,x:hx+Math.cos(a)*R,y:hy+Math.sin(a)*R,r:3.4+((i*13)%5)*.5})}}
function frame(t){
 var tt=t/1000,dt=Math.min(.05,tt-t0||.016);t0=tt;
 x.clearRect(0,0,W,H);
 var calm=Math.min(1,scroll/Math.max(H,1)*1.6),amp=1-calm*.7;
 /* the ten: one body. It drifts toward the pointer if there is one, otherwise toward home. */
 var active=pin||(tt-pt<2.5&&px>=0),tx=active?px:hx,ty=active?py:hy;
 if(!active){tx+=Math.sin(tt*.35)*R*.25;ty+=Math.cos(tt*.28)*R*.15}
 var k=active?5:1.6;vx+=(tx-fx)*k*dt;vy+=(ty-fy)*k*dt;vx*=Math.pow(.02,dt);vy*=Math.pow(.02,dt);fx+=vx*dt*3;fy+=vy*dt*3;
 var sq=Math.min(1,Math.hypot(vx,vy)/400);                     /* flock stretches a little as it moves */
 var spin=tt*.22;
 nodes.forEach(function(n,i){
  var a=n.a+spin,rr=R*n.k*(1+Math.sin(tt*.9)*.07*amp)*(1-sq*.2);   /* same breath for everyone: they agree */
  var tx2=fx+Math.cos(a)*rr+vx*.03*Math.cos(a+1),ty2=fy+Math.sin(a)*rr*.82+vy*.03;
  n.x+=(tx2-n.x)*Math.min(1,dt*7);n.y+=(ty2-n.y)*Math.min(1,dt*7)});
 /* agreeing lines: calm, steady, every voice tied to its neighbours */
 for(var i=0;i<N;i++)for(var j=i+1;j<N;j++){var A=nodes[i],B=nodes[j],d=Math.hypot(A.x-B.x,A.y-B.y),m=R*1.3;
  if(d<m){x.strokeStyle=rgba(ten,(1-d/m)*.5*(.6+amp*.4));x.lineWidth=1;x.beginPath();x.moveTo(A.x,A.y);x.lineTo(B.x,B.y);x.stroke()}}
 nodes.forEach(function(n){var g=x.createRadialGradient(n.x,n.y,0,n.x,n.y,n.r*5);g.addColorStop(0,rgba(ten,.45*amp+.1));g.addColorStop(1,rgba(ten,0));x.fillStyle=g;x.beginPath();x.arc(n.x,n.y,n.r*5,0,7);x.fill();x.fillStyle=rgba(ten,.95);x.beginPath();x.arc(n.x,n.y,n.r,0,7);x.fill()});
 /* the eleventh: apart. It leans away from the pointer and glows when the pointer comes near. It never follows. */
 var near=0,ox=0,oy=0;
 if(px>=0&&(pin||tt-pt<2.5)){var dx=gx-px,dy=gy-py,dd=Math.hypot(dx,dy)||1;near=Math.max(0,1-dd/260);ox=dx/dd*near*34;oy=dy/dd*near*34}
 ex+=(ox-ex)*Math.min(1,dt*3);ey+=(oy-ey)*Math.min(1,dt*3);
 var qx=gx+ex,qy=gy+ey+Math.sin(tt*.8)*3,pulse=(Math.sin(tt*1.1)+1)/2,hr=70+pulse*26+calm*40+near*30;
 var gl=x.createRadialGradient(qx,qy,0,qx,qy,hr*2.4);gl.addColorStop(0,rgba(gold,.42+near*.2));gl.addColorStop(.4,rgba(gold,.12));gl.addColorStop(1,rgba(gold,0));x.fillStyle=gl;x.beginPath();x.arc(qx,qy,hr*2.4,0,7);x.fill();
 x.strokeStyle=rgba(gold,.35-pulse*.15);x.lineWidth=1;x.beginPath();x.arc(qx,qy,hr*.55,0,7);x.stroke();
 x.strokeStyle=rgba(gold,.16);x.beginPath();x.arc(qx,qy,hr*.95,0,7);x.stroke();
 x.fillStyle=gold;x.beginPath();x.arc(qx,qy,9+near*3,0,7);x.fill();
 /* gaze: a faint thread toward the ten */
 x.strokeStyle=rgba(gold,.22);x.setLineDash([2,7]);x.beginPath();x.moveTo(qx,qy);x.lineTo(fx,fy+R*.1);x.stroke();x.setLineDash([]);
 /* ripples where you touch or click */
 ripples=ripples.filter(function(r){return tt-r.t<1.4});
 ripples.forEach(function(r){var p=(tt-r.t)/1.4;x.strokeStyle=rgba(ten,(1-p)*.6);x.lineWidth=1.5;x.beginPath();x.arc(r.x,r.y,10+p*120,0,7);x.stroke()});
}
function loop(t){if(vis&&!document.hidden)frame(t);raf=requestAnimationFrame(loop)}
function start(){colors();size();if(reduce){frame(4200);return}raf=requestAnimationFrame(loop)}
function pos(e){var b=c.getBoundingClientRect();px=e.clientX-b.left;py=e.clientY-b.top;pt=performance.now()/1000}
var host=c.parentNode;
host.style.touchAction='pan-y';
host.addEventListener('pointermove',function(e){pos(e)},{passive:true});
host.addEventListener('pointerdown',function(e){pin=true;pos(e);ripples.push({x:px,y:py,t:performance.now()/1000})},{passive:true});
['pointerup','pointercancel'].forEach(function(n){host.addEventListener(n,function(){pin=false;pt=performance.now()/1000},{passive:true})});
host.addEventListener('pointerleave',function(){pin=false;px=py=-1});
window.addEventListener('resize',function(){size();if(reduce)frame(4200)});
window.addEventListener('ep-theme',function(){colors();if(reduce)frame(4200)});
window.addEventListener('scroll',function(){scroll=window.scrollY},{passive:true});
if('IntersectionObserver' in window)new IntersectionObserver(function(e){vis=e[0].isIntersecting}).observe(c);
start();
})();
