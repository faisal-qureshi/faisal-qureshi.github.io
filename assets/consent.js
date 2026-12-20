/* THE ONE consent component (main site and front door; the front door gets a copy of this same file at render time).
   Only on pages when analytics is switched on. window.EP_GA = {id, banner, sites, ask, words, privacy}, all from
   settings/analytics.yaml (no wording or place list lives here).
   WHO IS ASKED (FQ 2026-12-20, "Ask only in Europe"): the time zone the visitor's own browser reports decides it; nothing is
   looked up anywhere else.
   - In the "ask first" places (cfg.ask), or when the browser reports no time zone: the Allow question appears, and nothing is
     sent to Google until the visitor presses Allow.
   - Everywhere else: the visit is counted at once, and a quiet note appears ONCE with a "No thanks" button.
   - A "No thanks" given earlier always stays a no.
   The answer (or the fact that the question or note was shown) is kept in this browser, in two places (local storage and a
   first-party cookie), and travels with the links between the two sites, which are separate addresses and cannot read each
   other's storage. The choice can be seen and changed on the Privacy page (any element with data-consent-choice). */
(function(){'use strict';
var cfg=window.EP_GA;if(!cfg||!cfg.id)return;
/* Count only on the published addresses (cfg.sites, from settings/release-url.yaml): a preview copy, a local file or any other
   host never asks and never counts, so FQ's own preview visits stay out of the figures. */
var here=location.host.toLowerCase().replace(/^www\./,'');
if(!(cfg.sites||[]).some(function(h){return String(h).toLowerCase().replace(/^www\./,'')===here}))return;
var KEY='ep-consent',PARAM='epc',YEAR=31536000,CODE={yes:'y',no:'n',asked:'a',told:'t'},WORD={y:'yes',n:'no',a:'asked',t:'told'},d=document,W=cfg.words||{};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

/* ---- where the visitor is: from the browser's own time zone; unsure = ask first ---- */
var askFirst=(function(){var tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){}
 if(!tz)return true;var a=cfg.ask||{};
 if(!(a.zone_prefixes||[]).length&&!(a.zones||[]).length)return true;     /* no list in the settings: ask everyone */
 return (a.zone_prefixes||[]).some(function(p){return tz.indexOf(p)===0})||(a.zones||[]).indexOf(tz)>-1})();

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
  var m=location.search.match(new RegExp('[?&]'+PARAM+'=([ynat])(?:&|$)'));if(!m)return;
  var from='';try{from=new URL(d.referrer).host}catch(e){}
  var have=Store.read(),got=WORD[m[1]];
  if(this.partner(from)&&(!have||((have==='asked'||have==='told')&&(got==='yes'||got==='no'))))Store.write(got);
  try{var u=new URL(location.href);u.searchParams.delete(PARAM);history.replaceState(null,'',u.pathname+u.search+u.hash)}catch(e){}},
 carry:function(){   /* put the choice on every link to the other site */
  var v=Store.read();if(!v)return;var self=this;
  [].forEach.call(d.querySelectorAll('a[href]'),function(a){try{var u=new URL(a.href);if(!self.partner(u.host))return;u.searchParams.set(PARAM,CODE[v]);a.href=u.href}catch(e){}})}
};

/* ---- counting ---- */
function counts(v){   /* does this visit count, given the stored answer? */
 if(v==='yes')return true;if(v==='no')return false;
 return !cfg.banner||!askFirst}
function count(){if(window.__epga)return;window.__epga=1;var s=d.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(cfg.id);d.head.appendChild(s);
 window.dataLayer=window.dataLayer||[];window.gtag=function(){window.dataLayer.push(arguments)};gtag('js',new Date());gtag('config',cfg.id,{anonymize_ip:true})}
function forget(){   /* "No thanks" after counting began: stop sending and remove Google's cookies from this site */
 window['ga-disable-'+cfg.id]=true;
 d.cookie.split('; ').forEach(function(c){var n=c.split('=')[0];if(/^_ga/.test(n)){var h=location.hostname;
  [h,'.'+h,h.replace(/^www\./,'.')].forEach(function(dom){d.cookie=n+'=; Max-Age=0; Path=/; Domain='+dom});d.cookie=n+'=; Max-Age=0; Path=/'}})}

function choose(v){Store.write(v);window['ga-disable-'+cfg.id]=v!=='yes';if(v==='yes')count();else forget();Sites.carry();choices()}

/* ---- the box in the corner: the question (ask first) or the quiet note (everywhere else), each shown once ---- */
function box(state,text,buttons){
 if(!Store.write(state))return false;   /* nothing can be remembered here: do not show it on every page */
 var b=d.createElement('div');b.className='consent';b.setAttribute('role',state==='asked'?'dialog':'status');b.setAttribute('aria-label',W.label||'');
 b.innerHTML='<span>'+esc(text)+(cfg.privacy&&W.more?' <a href="'+esc(cfg.privacy)+'">'+esc(W.more)+'</a>':'')+'</span><div>'+
  buttons.map(function(x){return '<button type="button" class="'+x[0]+'">'+esc(x[1])+'</button>'}).join('')+'</div>';
 buttons.forEach(function(x){b.querySelector('.'+x[0]).onclick=function(){b.remove();if(x[2])choose(x[2])}});
 d.body.appendChild(b);Sites.carry();return true}
function ask(){box('asked',W.ask,[['yes',W.allow,'yes'],['no',W.refuse,'no']])}
function tell(){return box('told',W.told,[['ok',W.ok,null],['no',W.refuse,'no']])}

/* ---- the choice, shown where it can be changed (Privacy page) ---- */
function choices(){[].forEach.call(d.querySelectorAll('[data-consent-choice]'),function(el){var v=Store.read(),on=counts(v);
 el.innerHTML='<span>'+esc(W.choice||'').replace('{state}','<b>'+esc(on?W.state_on:W.state_off)+'</b>')+'</span><div><button type="button" class="yes"'+(on?' aria-pressed="true"':'')+'>'+esc(W.allow)+'</button><button type="button" class="no"'+(!on?' aria-pressed="true"':'')+'>'+esc(W.refuse)+'</button></div>';
 el.querySelector('.yes').onclick=function(){choose('yes')};el.querySelector('.no').onclick=function(){choose('no')};el.hidden=false})}

function start(){Sites.arrive();var v=Store.read();
 if(v==='yes'||v==='no'||!cfg.banner){if(counts(v))count()}
 else if(askFirst){if(v!=='asked')ask()}                  /* never counted before Allow; asked once */
 else if(v==='told'||tell())count();                       /* counted at once; the note shows once (not counted if nothing can be remembered) */
 Sites.carry();choices()}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',start);else start();
})();
