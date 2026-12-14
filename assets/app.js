(function(){
'use strict';
var d=document,r=d.documentElement;
function $(s,c){return (c||d).querySelector(s)}function $$(s,c){return Array.prototype.slice.call((c||d).querySelectorAll(s))}
function get(k){try{return localStorage.getItem(k)}catch(e){return null}}function set(k,v){try{localStorage.setItem(k,v)}catch(e){}}
r.classList.remove('nojs');
/* theme */
var tb=$('#theme');
function applyTheme(t){r.setAttribute('data-theme',t);var m=$('meta[name=theme-color]');if(m)m.setAttribute('content',t==='light'?'#f6f1e7':'#0a0e18')}
if(tb)tb.addEventListener('click',function(){var t=r.getAttribute('data-theme')==='light'?'dark':'light';applyTheme(t);set('ep-theme',t);window.dispatchEvent(new Event('ep-theme'))});
/* text size */
/* every [data-fsize] button (top bar, phone menu) steps through the sizes; [data-fsize-name] says which one is on */
var sizes=[1,1.12,1.25],names=['Normal','Large','Largest'],fi=parseInt(get('ep-fs')||'0',10)||0;if(!sizes[fi])fi=0;
function applyFs(){r.style.setProperty('--fs',sizes[fi]);$$('[data-fsize-name]').forEach(function(n){n.textContent=names[fi]})}applyFs();
$$('[data-fsize]').forEach(function(b){b.addEventListener('click',function(){fi=(fi+1)%sizes.length;set('ep-fs',fi);applyFs()})});
/* mobile menu */
var mb=$('#menu'),mn=$('#mnav');
if(mb&&mn){mb.addEventListener('click',function(){var o=mn.classList.toggle('open');mb.setAttribute('aria-expanded',o)});
 function closeMenu(){mn.classList.remove('open');mb.setAttribute('aria-expanded',false)}
 d.addEventListener('keydown',function(e){if(e.key==='Escape'&&mn.classList.contains('open'))closeMenu()});
 d.addEventListener('click',function(e){if(mn.classList.contains('open')&&!mn.contains(e.target)&&!mb.contains(e.target))closeMenu()})}
/* top bar drop-down ("Read"): opens on click or tap, and on hover with a mouse; Escape or a click outside closes it; arrow keys move; Tab leaves it */
$$('.mgrp').forEach(function(g){var b=$('.mb',g),links=$$('.mdrop a',g),pinned=false,timer=null;
 function open(o){g.classList.toggle('open',o);b.setAttribute('aria-expanded',o);if(!o)pinned=false}
 function focusAt(i){if(links.length)links[(i+links.length)%links.length].focus()}
 b.addEventListener('click',function(){var o=g.classList.contains('open');if(o&&!pinned){pinned=true}else open(!o)});
 g.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse'){clearTimeout(timer);open(true)}});
 g.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse'&&!pinned){timer=setTimeout(function(){open(false)},180)}});
 g.addEventListener('keydown',function(e){var i=links.indexOf(d.activeElement),k=e.key;
  if(k==='Escape'&&g.classList.contains('open')){open(false);b.focus();e.preventDefault()}
  else if(k==='ArrowDown'){open(true);focusAt(i<0?0:i+1);e.preventDefault()}
  else if(k==='ArrowUp'&&i>=0){focusAt(i-1);e.preventDefault()}
  else if(k==='Home'&&i>=0){focusAt(0);e.preventDefault()}else if(k==='End'&&i>=0){focusAt(-1);e.preventDefault()}});
 g.addEventListener('focusout',function(e){if(!g.contains(e.relatedTarget))open(false)});
 d.addEventListener('click',function(e){if(!g.contains(e.target))open(false)});
 window.addEventListener('resize',function(){open(false)})});
/* share option: links built from the page's own address; copy link with visible and spoken feedback */
$$('.share').forEach(function(b){var title=b.getAttribute('data-title'),fb=b.getAttribute('data-url'),cb=b.querySelector('[data-copy]'),st=b.querySelector('.stt');
 function here(){return location.protocol==='file:'?fb:location.href.split('#')[0].split('?')[0]}
 function fill(a){a.href=a.getAttribute('data-tpl').replace(/\{url\}/g,encodeURIComponent(here())).replace(/\{title\}/g,encodeURIComponent(title))}
 $$('[data-tpl]',b).forEach(function(a){fill(a);a.addEventListener('click',function(){fill(a)})});
 var nb=b.querySelector('[data-native]');if(nb&&navigator.share){nb.hidden=false;nb.addEventListener('click',function(){navigator.share({title:title,url:here()}).catch(function(){})})}
 if(cb)cb.addEventListener('click',function(){var url=here(),sn=cb.querySelector('.sn'),o=sn.textContent,
  done=function(){cb.classList.add('done');sn.textContent='Copied';cb.setAttribute('aria-label','Link copied');cb.title='Link copied';if(st)st.textContent='Link copied';
   setTimeout(function(){cb.classList.remove('done');sn.textContent=o;cb.setAttribute('aria-label',o);cb.title=o;if(st)st.textContent=''},1800)};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(url).then(done,function(){});else{var t=d.createElement('textarea');t.value=url;d.body.appendChild(t);t.select();try{d.execCommand('copy');done()}catch(e){}t.parentNode.removeChild(t)}})});
/* icon bars (Share, Social): named buttons if they fit on one row, then tighter, then icon-only */
var bars=$$('.ibar');bars.forEach(function(b){b.classList.add('js')});
function fitBar(b){b.classList.remove('tight','io');if(b.scrollWidth<=b.clientWidth+1)return;b.classList.add('tight');if(b.scrollWidth<=b.clientWidth+1)return;b.classList.add('io')}
function fitBars(){bars.forEach(fitBar)}
fitBars();window.addEventListener('resize',fitBars);if(d.fonts&&d.fonts.ready)d.fonts.ready.then(fitBars);
/* reveal */
var rv=$$('.rv');
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px',threshold:.06});rv.forEach(function(el){io.observe(el)})}else rv.forEach(function(el){el.classList.add('in')});
/* progress + totop + toc */
var bar=$('.progress i'),tt=$('#totop'),art=$('.prose'),tl=$$('.toc a'),hs=tl.map(function(a){return d.getElementById(a.getAttribute('href').slice(1))});
var tick=false;
function onScroll(){tick=false;var y=window.scrollY||r.scrollTop,h=r.scrollHeight-window.innerHeight;
 if(bar){var p=0;if(art){var b=art.getBoundingClientRect();var t=b.top+y,hh=b.height-window.innerHeight*.5;p=Math.min(1,Math.max(0,(y-t+80)/Math.max(hh,1)))}else p=h>0?y/h:0;bar.style.width=(p*100)+'%'}
 if(tt)tt.classList.toggle('show',y>700);
 if(hs.length){var cur=-1;for(var i=0;i<hs.length;i++){if(hs[i]&&hs[i].getBoundingClientRect().top<140)cur=i}tl.forEach(function(a,i){a.classList.toggle('on',i===cur)})}}
window.addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(onScroll)}},{passive:true});onScroll();
if(tt)tt.addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'})});
/* search: full text, data loaded on first use, snippets under each result */
var so=$('#srch'),si=$('#sinput'),sl=$('#slist'),sel=-1,res=[],data=null,loading=false,Q=[];
var ROOT=(d.body.getAttribute('data-root')||'');
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function norm(s){return (s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]+/g,' ')}
function rx(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}
function loadData(cb){if(data){cb();return}
 if(window.EP_SEARCH){data=window.EP_SEARCH;cb();return}
 if(loading)return;loading=true;sl.innerHTML='<li class="none">Loading search…</li>';
 var s=d.createElement('script');s.src=ROOT+'assets/search-data.js?v='+(document.body.getAttribute('data-v')||'');
 s.onload=function(){data=window.EP_SEARCH||[];loading=false;cb()};
 s.onerror=function(){loading=false;sl.innerHTML='<li class="none">Search could not load. Try again.</li>'};d.head.appendChild(s)}
function snip(b){if(!b||!Q.length)return '';var lo=b.toLowerCase(),at=-1;
 for(var i=0;i<Q.length;i++){var k=lo.indexOf(Q[i]);if(k>-1&&(at<0||k<at))at=k}
 if(at<0)return '';var a=Math.max(0,at-60),z=Math.min(b.length,at+110),t=esc(b.slice(a,z));
 Q.forEach(function(w){t=t.replace(new RegExp('('+rx(esc(w))+')','gi'),'<mark>$1</mark>')});
 return (a>0?'…':'')+t+(z<b.length?'…':'')}
function run(q){var all=data||[];var qn=norm(q).trim();Q=q.toLowerCase().split(/\s+/).filter(Boolean);
 if(!qn){res=all.slice(0,8);Q=[];return}
 var w=qn.split(/\s+/);
 res=all.map(function(it){var s=0,t=norm(it.t),dd=norm(it.d),tg=norm(it.g),b=norm(it.b);
  w.forEach(function(x){var hit=false;if(t.indexOf(x)>-1){s+=6;hit=true}if(tg.indexOf(x)>-1){s+=3;hit=true}if(dd.indexOf(x)>-1){s+=2;hit=true}if(b.indexOf(x)>-1){s+=1;hit=true}if(!hit)s-=100});
  return{it:it,s:s}}).filter(function(x){return x.s>0}).sort(function(a,b){return b.s-a.s}).slice(0,12).map(function(x){return x.it})}
function draw(){if(!res.length){sl.innerHTML='<li class="none">Nothing found. Try another word.</li>';return}
 sl.innerHTML=res.map(function(it,i){var sn=snip(it.b);return'<li><a href="'+ROOT+it.u+'" class="'+(i===sel?'sel':'')+'"><b>'+esc(it.t)+'</b><span>'+esc(it.s||'')+'</span>'+(sn?'<em>'+sn+'</em>':'')+'</a></li>'}).join('')}
function openS(){if(!so)return;so.classList.add('open');si.value='';sel=-1;d.body.style.overflow='hidden';loadData(function(){run(si.value);draw()});setTimeout(function(){si.focus()},30)}
function closeS(){if(!so)return;so.classList.remove('open');d.body.style.overflow='';if(location.hash==='#search')history.replaceState(null,'',location.pathname+location.search)}
$$('[data-search]').forEach(function(b){b.addEventListener('click',openS)});
if(so){so.addEventListener('click',function(e){if(e.target===so)closeS()});
 si.addEventListener('input',function(){sel=-1;loadData(function(){run(si.value);draw()})});
 si.addEventListener('keydown',function(e){var a=$$('a',sl);if(e.key==='ArrowDown'){e.preventDefault();sel=Math.min(a.length-1,sel+1);draw();var x=$$('a',sl)[sel];x&&x.scrollIntoView({block:'nearest'})}else if(e.key==='ArrowUp'){e.preventDefault();sel=Math.max(0,sel-1);draw()}else if(e.key==='Enter'){var t=a[sel>=0?sel:0];if(t)location.href=t.href}})}
d.addEventListener('keydown',function(e){var tg=(e.target.tagName||'').toLowerCase();if((e.key==='/'&&tg!=='input'&&tg!=='textarea')||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')){e.preventDefault();openS()}else if(e.key==='Escape')closeS()});
if(location.hash==='#search')setTimeout(openS,60);
/* video: click-to-play (nothing loads from YouTube until you click) */
d.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('.vid a');if(!a)return;var f=a.parentNode,id=f.getAttribute('data-yt');
 if(!id||location.protocol==='file:')return;e.preventDefault();var st=f.getAttribute('data-start');
 var fr=d.createElement('iframe');fr.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0'+(st?'&start='+st:'');fr.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';fr.allowFullscreen=true;fr.title='Video';
 f.classList.add('on');f.innerHTML='';f.appendChild(fr)});
})();
