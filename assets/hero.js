/* Ten voices agree and move as one. One stands apart and watches. It answers mouse and touch, quietly:
   the ten lean toward the finger together, the one never follows. A click or tap gathers the ten into a ring
   at that spot. Loop, input and effects: stage.js. */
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
 /* the ten: one body. It roams round home and leans part of the way toward the finger. */
 var tx=hx+Math.sin(t*.6)*R*.45*(1-k0*.6)+(p.gx-hx)*.35*k0,ty=hy+Math.cos(t*.47)*R*.3*(1-k0*.6)+(p.gy-hy)*.35*k0;
 var k=2.6;vx+=(tx-fx)*k*dt;vy+=(ty-fy)*k*dt;vx*=Math.pow(.02,dt);vy*=Math.pow(.02,dt);fx+=vx*dt*3;fy+=vy*dt*3;
 var sq=Math.min(1,Math.hypot(vx,vy)/400),spin=t*.35,size=R*(1-k0*.1);   /* they close up a little */
 nodes.forEach(function(n){
  var a=n.a+spin,rr=size*n.k*(1+Math.sin(t*1.5)*.16*amp)*(1-sq*.2);   /* same breath for everyone: they agree */
  var tx2=fx+Math.cos(a)*rr+vx*.03*Math.cos(a+1),ty2=fy+Math.sin(a)*rr*.82+vy*.03;
  n.x+=(tx2-n.x)*Math.min(1,dt*7);n.y+=(ty2-n.y)*Math.min(1,dt*7)});
 /* where they are seen: drawn into a ring when the visitor clicks or taps */
 var seen=nodes.map(function(n,i){return st.gathered(n.x,n.y,null,i)}),drawn=0,mx=0,my=0;
 seen.forEach(function(q){drawn=Math.max(drawn,q.n);mx+=q.x/N;my+=q.y/N});
 /* agreeing lines: every voice tied to its neighbours, and to the finger */
 for(var i=0;i<N;i++)for(var j=i+1;j<N;j++){var A=seen[i],B=seen[j],d=Math.hypot(A.x-B.x,A.y-B.y),m=R*1.3;
  if(d<m){x.strokeStyle=st.rgba(ten,(1-d/m)*(.65+k0*.1)*(.6+amp*.4)*(1-drawn*.7));x.lineWidth=1.3;x.beginPath();x.moveTo(A.x,A.y);x.lineTo(B.x,B.y);x.stroke()}}
 seen.forEach(function(q,i){var r=nodes[i].r*(1+k0*.1)*(1-q.n*.3);st.halo(q.x,q.y,r*(6-q.n*3),ten,(.5*amp+.15+k0*.06)*(1-q.n*.35));x.fillStyle=ten;x.beginPath();x.arc(q.x,q.y,r,0,7);x.fill()});
 /* the eleventh: apart. It leans a little away from the finger and warms when it comes near. It never follows. */
 var near=st.near(gx,gy,320),ox=0,oy=0;
 if(near){var dx=gx-p.gx,dy=gy-p.gy,dd=Math.hypot(dx,dy)||1;ox=dx/dd*near*24;oy=dy/dd*near*24}
 ex+=(ox-ex)*Math.min(1,dt*2);ey+=(oy-ey)*Math.min(1,dt*2);
 var qx=gx+ex+Math.sin(t*.7)*7,qy=gy+ey+Math.sin(t*1.1)*8,pulse=(Math.sin(t*1.9)+1)/2,hr=66+pulse*38+calm*40+near*12;
 st.halo(qx,qy,hr*2.4,gold,.5+near*.08);
 x.lineWidth=1.4;x.strokeStyle=st.rgba(gold,.6-pulse*.3);x.beginPath();x.arc(qx,qy,hr*.55,0,7);x.stroke();
 x.strokeStyle=st.rgba(gold,.28);x.beginPath();x.arc(qx,qy,hr*.95,0,7);x.stroke();
 x.fillStyle=gold;x.beginPath();x.arc(qx,qy,9+pulse*2+near*1.5,0,7);x.fill();
 /* gaze: a thread toward the ten */
 x.strokeStyle=st.rgba(gold,.4);x.setLineDash([2,7]);x.lineDashOffset=-t*18;x.beginPath();x.moveTo(qx,qy);x.lineTo(fx+(mx-fx)*drawn,fy+size*.1+(my-fy-size*.1)*drawn);x.stroke();x.setLineDash([])}
/* the portrait lies over the canvas: a click on it gathers just outside its rim, where it can be seen */
function spot(px,py,st){
 if(!document.getElementById('hero-art'))return{x:px,y:py};
 var clear=R+40*st.z,dx=px-hx,dy=py-hy,d=Math.hypot(dx,dy);
 if(d>=clear)return{x:px,y:py};
 if(d<1){dx=dy=d=1;d=Math.SQRT2}
 var x=hx+dx/d*clear,y=hy+dy/d*clear;
 return x<24||x>st.W-24||y<24||y>st.H-24?{x:hx,y:hy+clear}:{x:x,y:y}}
colors();
window.EPStage(c.parentNode,c,{resize:resize,draw:draw,theme:colors,spot:spot,
 colors:function(){return[gold,ten]},light:function(){return light}});
window.addEventListener('scroll',function(){scroll=window.scrollY},{passive:true});
})();
