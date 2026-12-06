/* Consent banner and Google Analytics loader. Only added to pages when analytics is switched on. */
(function(){'use strict';
var cfg=window.EP_GA;if(!cfg||!cfg.id)return;
function get(){try{return localStorage.getItem('ep-consent')}catch(e){return null}}
function set(v){try{localStorage.setItem('ep-consent',v)}catch(e){}}
function load(){if(window.__epga)return;window.__epga=1;var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(cfg.id);document.head.appendChild(s);
 window.dataLayer=window.dataLayer||[];window.gtag=function(){window.dataLayer.push(arguments)};gtag('js',new Date());gtag('config',cfg.id,{anonymize_ip:true})}
var c=get();
if(c==='yes'){load();return}
if(c==='no')return;
if(!cfg.banner){load();return}
var b=document.createElement('div');b.className='consent';b.setAttribute('role','dialog');b.setAttribute('aria-label','Cookie choice');
b.innerHTML='<span>This site would like to count visits with Google Analytics. Nothing else is tracked.</span><div><button class="yes">Allow</button><button class="no">No thanks</button></div>';
b.querySelector('.yes').onclick=function(){set('yes');b.remove();load()};
b.querySelector('.no').onclick=function(){set('no');b.remove()};
document.body.appendChild(b);
})();
