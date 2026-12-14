/* THE ONE verse tile (Quran links, project Z30). Loaded only on pages with a Quran verse link (theme: quran/links.py, which also saves
   the verse text into the page as the JSON block #ep-verses, so nothing is fetched from anywhere).
   Mouse: hovering a verse link shows the tile; a click keeps it open. Phone: the first tap opens the tile (the page stays).
   Keyboard: Enter on the link opens it and moves into it; Tab moves between its buttons; Escape closes it and returns to the link.
   A click outside or Escape closes it. Ctrl / Cmd / Shift / middle click still open the link itself. Its look: "verse tile" in style.css. */
(function(){'use strict';
var d=document,src=d.getElementById('ep-verses');if(!src)return;
var DATA;try{DATA=JSON.parse(src.textContent)}catch(e){return}
var W=DATA.words||{},V=DATA.verses||{},AR='٠١٢٣٤٥٦٧٨٩',GAP=8,OPEN_DELAY=80,CLOSE_DELAY=220;
var X_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
var GO_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/></svg>';

function el(tag,cls,text){var n=d.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
function arabicNo(n){return String(n).replace(/\d/g,function(c){return AR[c]})}

function VerseTile(){
 var t=this;t.link=null;t.pinned=false;t.timer=0;t.muted=null;
 t.box=el('div','vtile');t.box.id='vtile';t.box.hidden=true;t.box.tabIndex=-1;
 t.box.setAttribute('role','dialog');t.box.setAttribute('aria-modal','false');t.box.setAttribute('aria-labelledby','vtile-ref');
 var head=el('div','vt-head');t.ref=el('b');t.ref.id='vtile-ref';
 t.x=el('button','ib vt-x');t.x.type='button';t.x.innerHTML=X_ICON;t.x.setAttribute('aria-label',W.close||'Close');t.x.title=(W.close||'Close')+' (Esc)';
 head.appendChild(t.ref);head.appendChild(t.x);
 var body=el('div','vt-body');t.ar=el('p','vt-ar');t.ar.lang='ar';t.ar.dir='rtl';t.en=el('div','vt-en');t.by=el('p','vt-by');
 body.appendChild(t.ar);body.appendChild(t.en);body.appendChild(t.by);
 var foot=el('div','vt-foot');t.go=el('a','btn gold vt-go');t.go.target='_blank';t.go.rel='noopener';
 foot.appendChild(t.go);t.box.appendChild(head);t.box.appendChild(body);t.box.appendChild(foot);d.body.appendChild(t.box);
 t.x.addEventListener('click',function(){t.close(true)});
 t.box.addEventListener('pointerenter',function(){clearTimeout(t.timer)});
 t.box.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse'&&!t.pinned)t.later(false)});
 t.box.addEventListener('keydown',function(e){if(e.key==='Tab')t.tab(e)});
}
VerseTile.prototype.fill=function(v){var t=this;
 t.ref.textContent=v.ref;t.ar.textContent='';t.en.textContent='';
 v.verses.forEach(function(x){
  var a=el('span',null,x.ar+' ');a.appendChild(el('span','vn','﴿'+arabicNo(x.n)+'﴾'));t.ar.appendChild(a);t.ar.appendChild(d.createTextNode(' '));
  var p=el('p');if(v.verses.length>1)p.appendChild(el('sup',null,String(x.n)));p.appendChild(d.createTextNode(x.en));t.en.appendChild(p)});
 t.by.textContent=(W.interpretation||'')+' '+v.tr;
 t.go.href=v.url;t.go.innerHTML='';t.go.appendChild(d.createTextNode(W.open||''));t.go.insertAdjacentHTML('beforeend',GO_ICON)};
VerseTile.prototype.place=function(){var t=this;if(!t.link)return;   /* below the link, else above it, else as near as it can be while all of it shows */
 var rs=t.link.getClientRects(),r=rs.length?rs[0]:t.link.getBoundingClientRect(),vw=d.documentElement.clientWidth,vh=window.innerHeight;
 var hdr=d.querySelector('.hdr'),ceil=Math.max(0,hdr?hdr.getBoundingClientRect().bottom:0)+GAP;   /* never under the sticky top bar */
 t.box.style.setProperty('--vt-room',(vh-ceil-GAP)+'px');
 var w=t.box.offsetWidth,h=t.box.offsetHeight,left=Math.max(GAP,Math.min(r.left,vw-w-GAP)),below=vh-r.bottom-2*GAP,above=r.top-GAP-ceil,top;
 if(h<=below)top=r.bottom+GAP;else if(h<=above)top=r.top-GAP-h;else top=below>=above?Math.max(ceil,vh-GAP-h):ceil;
 t.box.style.left=(left+window.scrollX)+'px';t.box.style.top=(top+window.scrollY)+'px'};
VerseTile.prototype.open=function(link,pin,focus){var t=this,v=V[link.getAttribute('data-verse')];if(!v)return;
 clearTimeout(t.timer);
 if(t.link&&t.link!==link)t.close(false);
 t.pinned=t.pinned&&t.link===link||!!pin;
 if(t.link!==link||t.box.hidden){t.link=link;t.fill(v);t.box.hidden=false;t.place();
  requestAnimationFrame(function(){t.box.classList.add('on')})}
 link.setAttribute('aria-expanded','true');link.setAttribute('aria-controls','vtile');
 if(focus)t.box.focus({preventScroll:true})};
VerseTile.prototype.close=function(back){var t=this,l=t.link;clearTimeout(t.timer);if(!l)return;
 t.box.classList.remove('on');t.box.hidden=true;t.pinned=false;t.link=null;l.setAttribute('aria-expanded','false');
 t.muted=l;   /* once closed, the browser may re-send "pointer entered" for the link under a still mouse: stay shut until the mouse moves off the link */
 if(back)l.focus()};
VerseTile.prototype.later=function(open,link){var t=this;clearTimeout(t.timer);
 t.timer=setTimeout(function(){open?t.open(link,false,false):t.close(false)},open?OPEN_DELAY:CLOSE_DELAY)};
VerseTile.prototype.tab=function(e){   /* Tab moves between the tile's two buttons (Safari too, which skips links by default); past either end it closes and returns to the link */
 var t=this,f=[t.x,t.go],i=f.indexOf(d.activeElement),n=i===-1?(e.shiftKey?f.length-1:0):i+(e.shiftKey?-1:1);
 e.preventDefault();
 if(n<0||n>=f.length)t.close(true);else f[n].focus()};

var tile=new VerseTile();
[].forEach.call(d.querySelectorAll('a[data-verse]'),function(a){
 a.addEventListener('click',function(e){
  if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;   /* the reader asked for the link itself */
  e.preventDefault();
  if(tile.link===a&&tile.pinned){tile.close(false);return}
  tile.open(a,true,e.detail===0)});                                     /* detail 0 = Enter on the keyboard: move into the tile */
 a.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse'&&tile.muted!==a&&!(tile.pinned&&tile.link!==a))tile.later(true,a)});
 a.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse'&&!tile.pinned)tile.later(false)});
});
d.addEventListener('keydown',function(e){if(e.key==='Escape'&&tile.link){var inside=tile.box.contains(d.activeElement)||tile.pinned;tile.close(inside);e.stopPropagation()}});
d.addEventListener('pointermove',function(e){if(tile.muted&&!tile.muted.contains(e.target))tile.muted=null});
d.addEventListener('pointerdown',function(e){if(tile.link&&!tile.box.contains(e.target)&&!tile.link.contains(e.target))tile.close(false)});
window.addEventListener('resize',function(){tile.place()});
})();
