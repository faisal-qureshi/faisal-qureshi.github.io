/* THE ONE picture gallery (theme gallery.py writes the HTML). Every word, key and the swipe distance arrive in data-gallery
   (from settings/site.yaml `gallery`); sizes are CSS variables (--gal-*). Without this script the gallery stays a plain list. */
(function(){
'use strict';
function $$(s,c){return Array.prototype.slice.call(c.querySelectorAll(s))}
function Gallery(el){
  this.el=el;this.cfg=JSON.parse(el.getAttribute('data-gallery'));
  this.items=$$('.gal-item',el);this.thumbs=$$('.gal-th',el);this.box=el.querySelector('.gal-box');
  this.i=0;this.swiped=0;this.build()}
Gallery.prototype={
  build:function(){var g=this,el=this.el;
    el.classList.add('on');el.tabIndex=0;
    $$('[hidden]',el).forEach(function(n){if(!n.closest('dialog'))n.hidden=false});
    $$('[data-gal]',el).forEach(function(b){b.addEventListener('click',function(){g.act(b.getAttribute('data-gal'))})});
    this.thumbs.forEach(function(t){t.addEventListener('click',function(){g.show(+t.getAttribute('data-i'))})});
    $$('.gal-item img',el).forEach(function(im){im.addEventListener('click',function(){if(Date.now()-g.swiped>g.cfg.guard)g.act('zoom')})});
    el.addEventListener('keydown',function(e){g.key(e)});
    this.swipe(el.querySelector('.gal-list'));
    if(this.box){this.swipe(this.box.querySelector('figure'));
      this.box.addEventListener('click',function(e){if(e.target===g.box)g.act('close')});
      this.box.addEventListener('close',function(){el.focus({preventScroll:true})})}
    this.show(0)},
  has:function(act,k){return (this.cfg.keys[act]||[]).indexOf(k)>=0},
  key:function(e){var inBox=this.box&&this.box.open,k=e.key;
    if(this.has('prev',k)){this.act('prev');e.preventDefault()}
    else if(this.has('next',k)){this.act('next');e.preventDefault()}
    else if(inBox&&this.has('close',k)){this.act('close');e.preventDefault()}
    else if(!inBox&&e.target===this.el&&this.has('zoom',k)){this.act('zoom');e.preventDefault()}},
  act:function(a){var n=this.items.length;
    if(a==='prev')this.show((this.i-1+n)%n);
    else if(a==='next')this.show((this.i+1)%n);
    else if(a==='zoom'&&this.box){this.fillBox();if(!this.box.open)this.box.showModal()}
    else if(a==='close'&&this.box&&this.box.open)this.box.close()},
  count:function(){return this.cfg.count.replace('{n}',this.i+1).replace('{total}',this.items.length)},
  show:function(i){var g=this;this.i=i;
    this.items.forEach(function(li,j){li.classList.toggle('cur',j===i);if(j===i){var im=li.querySelector('img');if(im)im.loading='eager'}});
    this.thumbs.forEach(function(t,j){if(j===i){t.setAttribute('aria-current','true');t.scrollIntoView({block:'nearest',inline:'nearest'})}else t.removeAttribute('aria-current')});
    $$('.gal-count',this.el).forEach(function(c){c.textContent=g.count()});
    if(this.box&&this.box.open)this.fillBox()},
  fillBox:function(){var li=this.items[this.i],im=li.querySelector('img'),cap=li.querySelector('figcaption'),b=this.box;
    var bi=b.querySelector('img');bi.src=im.currentSrc||im.src;bi.alt=im.alt;
    b.querySelector('figcaption').textContent=cap?cap.textContent:''},
  swipe:function(area){var g=this,x=null,y=0;if(!area)return;
    area.addEventListener('pointerdown',function(e){if(e.pointerType!=='mouse'){x=e.clientX;y=e.clientY}});
    area.addEventListener('pointerup',function(e){if(x===null)return;var dx=e.clientX-x,dy=e.clientY-y;x=null;
      if(Math.abs(dx)>=g.cfg.swipe&&Math.abs(dx)>Math.abs(dy)){g.swiped=Date.now();g.act(dx<0?'next':'prev')}});
    area.addEventListener('pointercancel',function(){x=null})}
};
$$('.gal[data-gallery]',document).forEach(function(el){new Gallery(el)});
})();
