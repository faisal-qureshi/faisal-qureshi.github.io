/* Ten voices agree and move as one. One stands apart and watches. It answers mouse and touch:
   the ten rush to the finger together, the one never follows. Loop, input and effects: stage.js. */
(function(){
var c=document.getElementById('hero-canvas');if(!c)return;
var N=10,nodes=[],gold,ten,light,scroll=0,W,H,hx,hy,fx,fy,vx=0,vy=0,gx,gy,ex=0,ey=0,R;
function colors(){var s=getComputedStyle(document.documentElement);ten=s.getPropertyValue('--ten').trim();gold=s.getPropertyValue('--gold').trim();
 light=document.documentElement.getAttribute('data-theme')!=='dark'}
function resize(st){
 W=st.W;H=st.H;var mobile=W<700;
 hx=mobile?W*.5:W*.72;hy=mobile?H*.2:H*.42;R=Math.min(W,H)*.2;
 gx=mobile?W*.74:W*.56;gy=mobile?H*.43:H*.8;
 var art=document.getElementById('hero-art');if(art){var ar=art.getBoundingClientRect(),cb=c.getBoundingClientRect();hx=ar.left-cb.left+ar.width/2;hy=ar.top-cb.top+ar.height/2;R=ar.width*.5;gx=Math.min(W-24,hx+R*1.05);gy=hy+R*1.05}
 fx=hx;fy=hy;vx=vy=0;ex=ey=0;
 nodes=[];for(var i=0;i<N;i++){var a=i/N*Math.PI*2;nodes.push({a:a,k:.82+((i*37)%10)/28,x:hx+Math.cos(a)*R,y:hy+Math.sin(a)*R,r:4+((i*13)%5)*.6})}}
function draw(t,dt,st){
 var x=st.g,p=st.ptr,k0=Math.min(1,p.k*st.react);
 x.clearRect(0,0,W,H);
 var calm=Math.min(1,scroll/Math.max(H,1)*1.6),amp=1-calm*.5;
 /* the ten: one body. It rushes to the finger if there is one, otherwise it roams round home. */
 var tx=p.on?p.x:hx+Math.sin(t*.6)*R*.45,ty=p.on?p.y:hy+Math.cos(t*.47)*R*.3;
 var k=p.on?14:2.6;vx+=(tx-fx)*k*dt;vy+=(ty-fy)*k*dt;vx*=Math.pow(.02,dt);vy*=Math.pow(.02,dt);fx+=vx*dt*3;fy+=vy*dt*3;
 var sq=Math.min(1,Math.hypot(vx,vy)/400),spin=t*(.35+k0*.5),size=R*(1-k0*.55);   /* they close in round the finger */
 nodes.forEach(function(n){
  var a=n.a+spin,rr=size*n.k*(1+Math.sin(t*1.5)*.16*amp)*(1-sq*.2);   /* same breath for everyone: they agree */
  var tx2=fx+Math.cos(a)*rr+vx*.03*Math.cos(a+1),ty2=fy+Math.sin(a)*rr*.82+vy*.03;
  n.x+=(tx2-n.x)*Math.min(1,dt*7);n.y+=(ty2-n.y)*Math.min(1,dt*7)});
 /* agreeing lines: every voice tied to its neighbours, and to the finger */
 for(var i=0;i<N;i++)for(var j=i+1;j<N;j++){var A=nodes[i],B=nodes[j],d=Math.hypot(A.x-B.x,A.y-B.y),m=R*1.3;
  if(d<m){x.strokeStyle=st.rgba(ten,(1-d/m)*(.65+k0*.35)*(.6+amp*.4));x.lineWidth=1.3;x.beginPath();x.moveTo(A.x,A.y);x.lineTo(B.x,B.y);x.stroke()}}
 if(k0>.05)nodes.forEach(function(n){x.strokeStyle=st.rgba(ten,.55*k0);x.lineWidth=1.2;x.beginPath();x.moveTo(n.x,n.y);x.lineTo(p.x,p.y);x.stroke()});
 nodes.forEach(function(n){var r=n.r*(1+k0*.4);st.halo(n.x,n.y,r*6,ten,.5*amp+.15+k0*.2);x.fillStyle=ten;x.beginPath();x.arc(n.x,n.y,r,0,7);x.fill()});
 /* the eleventh: apart. It leans away from the finger and flares when it comes near. It never follows. */
 var near=st.near(gx,gy,320),ox=0,oy=0;
 if(near){var dx=gx-p.x,dy=gy-p.y,dd=Math.hypot(dx,dy)||1;ox=dx/dd*near*70;oy=dy/dd*near*70}
 ex+=(ox-ex)*Math.min(1,dt*4);ey+=(oy-ey)*Math.min(1,dt*4);
 var qx=gx+ex+Math.sin(t*.7)*7,qy=gy+ey+Math.sin(t*1.1)*8,pulse=(Math.sin(t*1.9)+1)/2,hr=66+pulse*38+calm*40+near*45;
 st.halo(qx,qy,hr*2.4,gold,.5+near*.3);
 x.lineWidth=1.4;x.strokeStyle=st.rgba(gold,.6-pulse*.3);x.beginPath();x.arc(qx,qy,hr*.55,0,7);x.stroke();
 x.strokeStyle=st.rgba(gold,.28);x.beginPath();x.arc(qx,qy,hr*.95,0,7);x.stroke();
 x.fillStyle=gold;x.beginPath();x.arc(qx,qy,9+pulse*2+near*5,0,7);x.fill();
 /* gaze: a thread toward the ten */
 x.strokeStyle=st.rgba(gold,.4);x.setLineDash([2,7]);x.lineDashOffset=-t*18;x.beginPath();x.moveTo(qx,qy);x.lineTo(fx,fy+size*.1);x.stroke();x.setLineDash([])}
colors();
window.EPStage(c.parentNode,c,{resize:resize,draw:draw,theme:colors,
 colors:function(){return[gold,ten]},light:function(){return light},
 press:function(px,py){nodes.forEach(function(n){var d=Math.hypot(n.x-px,n.y-py)||1;n.x+=(n.x-px)/d*40;n.y+=(n.y-py)/d*40})}});
window.addEventListener('scroll',function(){scroll=window.scrollY},{passive:true});
})();
