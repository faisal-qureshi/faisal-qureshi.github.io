/* THE ONE consent component (main site and front door; the front door gets a copy of this same file at render time).
   Only on pages when analytics is switched on. window.EP_GA = {id, banner, sites: [the two sites' host names]}.
   The question is put ONCE: on the first page a visitor sees. The answer (or the fact that it was asked and left unanswered)
   is kept in this browser, in two places (local storage and a first-party cookie), and travels with the links between the two
   sites, which are separate addresses and cannot read each other's storage. Nothing is counted until the visitor allows it.
   The choice can be seen and changed on the Privacy page (any element with data-consent-choice). */
(function(){'use strict';
var cfg=window.EP_GA;if(!cfg||!cfg.id)return;
/* Count only on the published addresses (cfg.sites, from settings/release-url.yaml): a preview copy, a local file or any other
   host never asks and never counts, so FQ's own preview visits stay out of the figures. */
var here=location.host.toLowerCase().replace(/^www\./,'');
if(!(cfg.sites||[]).some(function(h){return String(h).toLowerCase().replace(/^www\./,'')===here}))return;
var KEY='ep-consent',PARAM='epc',YEAR=31536000,CODE={yes:'y',no:'n',asked:'a'},WORD={y:'yes',n:'no',a:'asked'},d=document;

/* ---- where the choice is kept ---- */
var Store={
 read:function(){var v=null;try{v=localStorage.getItem(KEY)}catch(e){}
  if(!CODE[v]){var m=d.cookie.match(new RegExp('(?:^|; )'+KEY+'=(\\w+)'));v=m?m[1]:null}
  return CODE[v]?v:null},
 write:function(v){var ok=false;try{localStorage.setItem(KEY,v);ok=localStorage.getItem(KEY)===v}catch(e){}
  try{d.cookie=KEY+'='+v+'; Max-Age='+YEAR+'; Path=/; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');ok=ok||d.cookie.indexOf(KEY+'='+v)>-1}catch(e){}
  return ok}   /* false = this browser keeps nothing (storage switched off): the caller must not ask again and again */
};

/* ---- the two sites share the choice through their links to each other ---- */
var Sites={
 hosts:(cfg.sites||[]).map(function(h){return String(h).toLowerCase()}),
 partner:function(host){host=String(host||'').toLowerCase();return host!==location.host.toLowerCase()&&this.hosts.indexOf(host)>-1},
 arrive:function(){   /* a choice brought along from the other site; taken only when the visitor really came from there */
  var m=location.search.match(new RegExp('[?&]'+PARAM+'=([yna])(?:&|$)'));if(!m)return;
  var from='';try{from=new URL(d.referrer).host}catch(e){}
  var have=Store.read(),got=WORD[m[1]];
  if(this.partner(from)&&(!have||(have==='asked'&&got!=='asked')))Store.write(got);
  try{var u=new URL(location.href);u.searchParams.delete(PARAM);history.replaceState(null,'',u.pathname+u.search+u.hash)}catch(e){}},
 carry:function(){   /* put the choice on every link to the other site */
  var v=Store.read();if(!v)return;var self=this;
  [].forEach.call(d.querySelectorAll('a[href]'),function(a){try{var u=new URL(a.href);if(!self.partner(u.host))return;u.searchParams.set(PARAM,CODE[v]);a.href=u.href}catch(e){}})}
};

/* ---- counting ---- */
function count(){if(window.__epga)return;window.__epga=1;var s=d.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(cfg.id);d.head.appendChild(s);
 window.dataLayer=window.dataLayer||[];window.gtag=function(){window.dataLayer.push(arguments)};gtag('js',new Date());gtag('config',cfg.id,{anonymize_ip:true})}

function choose(v){Store.write(v);window['ga-disable-'+cfg.id]=v!=='yes';if(v==='yes')count();Sites.carry();choices()}

/* ---- the question: small, in a corner, once ---- */
function ask(){
 if(!Store.write('asked'))return;   /* nothing can be remembered here: do not ask on every page, and do not count */
 var b=d.createElement('div');b.className='consent';b.setAttribute('role','dialog');b.setAttribute('aria-label','Counting visits');
 b.innerHTML='<span>May this site count your visit with Google Analytics?</span><div><button type="button" class="yes">Allow</button><button type="button" class="no">No thanks</button></div>';
 b.querySelector('.yes').onclick=function(){b.remove();choose('yes')};
 b.querySelector('.no').onclick=function(){b.remove();choose('no')};
 d.body.appendChild(b);Sites.carry()}

/* ---- the choice, shown where it can be changed (Privacy page) ---- */
function choices(){[].forEach.call(d.querySelectorAll('[data-consent-choice]'),function(box){var v=Store.read();
 box.innerHTML='<span>Counting your visits with Google Analytics is <b>'+(v==='yes'?'allowed':'not allowed')+'</b> in this browser.</span><div><button type="button" class="yes"'+(v==='yes'?' aria-pressed="true"':'')+'>Allow</button><button type="button" class="no"'+(v==='no'?' aria-pressed="true"':'')+'>No thanks</button></div>';
 box.querySelector('.yes').onclick=function(){choose('yes')};box.querySelector('.no').onclick=function(){choose('no')};box.hidden=false})}

function start(){Sites.arrive();var v=Store.read();
 if(v==='yes'||(!cfg.banner&&v!=='no'))count();
 else if(!v&&cfg.banner)ask();
 Sites.carry();choices()}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',start);else start();
})();
