/* Listing views: buttons (or a dropdown) switch the list. A title filter searches every view.
   A tab shows only its latest posts (data-limit) and a "More" link opens the full, sortable list.
   On the full page data-limit is 0 (no limit) and the Date / Title buttons sort. */
(function(){'use strict';
var L=document.getElementById('list');if(!L)return;
var items=[].slice.call(L.children),btns=[].slice.call(document.querySelectorAll('.vbtn')),sel=document.getElementById('vsel'),
 more=document.getElementById('morelink'),filt=document.getElementById('filt'),none=document.getElementById('none'),slide=document.getElementById('vslide'),views=document.getElementById('views'),
 sbtns=[].slice.call(document.querySelectorAll('.sorts .sbtn'));
var SK={date:'data-d',title:'data-t',group:'data-g'},LIMIT=parseInt(L.getAttribute('data-limit'),10)||0,cur='all',q='',skey='date',sdir=-1;
function place(b){if(!slide||!b||!b.offsetWidth)return;slide.style.width=b.offsetWidth+'px';slide.style.height=b.offsetHeight+'px';slide.style.transform='translate('+b.offsetLeft+'px,'+b.offsetTop+'px)'}
function active(){return btns.filter(function(b){return b.getAttribute('data-view')===cur})[0]}
function label(){var b=active();return b&&cur!=='all'?b.textContent:''}
function sortItems(){if(!sbtns.length)return;
 items.sort(function(a,b){var A=a.getAttribute(SK[skey]),B=b.getAttribute(SK[skey]);return A<B?-sdir:A>B?sdir:0});
 items.forEach(function(it){L.appendChild(it)});
 sbtns.forEach(function(s){var on=s.getAttribute('data-sort')===skey;s.classList.toggle('on',on);s.setAttribute('aria-pressed',on);
  s.querySelector('i').textContent=on?(sdir<0?(skey==='date'?'newest first':'Z to A'):(skey==='date'?'oldest first':'A to Z')):''})}
var ph=document.querySelector('.phead'),H=null;try{H=JSON.parse(ph.getAttribute('data-heads'))}catch(e){}
/* the heading, the small line above it and the tab title follow the chosen view (all views while a title is being searched) */
function heading(){if(!H)return;var h=H[q||!H[cur]?'all':cur],h1=ph.querySelector('h1'),eb=ph.querySelector('.eyebrow');h1.textContent=h.t;eb.textContent=h.k;document.title=h.d}
function apply(anim){var shown=0,matches=0,vis=[];
 items.forEach(function(it){var inV=q?true:(cur==='all'||it.getAttribute('data-view')===cur),inQ=!q||it.getAttribute('data-t').indexOf(q)>-1,ok=inV&&inQ;
  it.hidden=true;if(ok){matches++;if(q||!LIMIT||shown<LIMIT){it.hidden=false;shown++;vis.push(it)}}});
 if(more){var show=!q&&LIMIT&&matches>LIMIT;more.hidden=!show;
  if(show){more.href=more.getAttribute('data-base')+(cur==='all'?'':'#v-'+cur);more.firstChild.nodeValue=label()?'More in '+label()+' ':'More '}}
 heading();
 if(none)none.hidden=matches>0;
 if(views)views.classList.toggle('dim',!!q);
 if(anim){vis.forEach(function(it,i){it.style.setProperty('--i',Math.min(i,14))});L.classList.remove('swap');void L.offsetWidth;L.classList.add('swap')}}
function setView(v,anim,push){var b=btns.filter(function(x){return x.getAttribute('data-view')===v})[0];if(!b){v='all';b=btns[0]}
 cur=v;btns.forEach(function(x){x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});if(sel)sel.value=v;place(b);apply(anim);
 if(push&&history.replaceState)history.replaceState(null,'',v==='all'?location.pathname+location.search:'#v-'+v)}
btns.forEach(function(b){b.addEventListener('click',function(){setView(b.getAttribute('data-view'),true,true)})});
if(sel)sel.addEventListener('change',function(){setView(sel.value,true,true)});
sbtns.forEach(function(s){s.addEventListener('click',function(){var k=s.getAttribute('data-sort');if(k===skey)sdir=-sdir;else{skey=k;sdir=k==='date'?-1:1}sortItems();apply(true)})});
if(filt)filt.addEventListener('input',function(){q=filt.value.toLowerCase().trim();apply(true)});
window.addEventListener('resize',function(){place(active())});
var h=location.hash.match(/^#v-(.+)$/);sortItems();setView(h?decodeURIComponent(h[1]):'all',false,false);
window.addEventListener('hashchange',function(){var m=location.hash.match(/^#v-(.+)$/);setView(m?decodeURIComponent(m[1]):'all',true,false)});
document.documentElement.classList.add('vjs');
place(active());   /* the bar only has a size once it is shown: put the highlight on the chosen button now */
})();
