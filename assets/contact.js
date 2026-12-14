/* THE ONE contact form sender (theme: contact_form() writes the form; only the Contact page loads this file).
   The form is the site's own; its answers go to the Google Form that is the inbox (form data-send = its formResponse address,
   the boxes carry the Google Form's own names). Google gives no answer a page can read, so "sent" means the request left
   the browser; a network failure shows the fallback note with the button to the Google Form itself. Nothing typed is lost. */
(function(){'use strict';
var d=document,MAIL=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var SAY={};   /* the words come from the form itself (data-say, from settings/social.yaml) */

function Field(box){this.box=box;this.wrap=box.closest('label')||box.parentNode;this.msg=null}
Field.prototype.problem=function(){var v=this.box.value.trim();
 if(this.box.required&&!v)return SAY.empty||'?';
 if(this.box.type==='email'&&v&&!MAIL.test(v))return SAY.bad_email||'?';return ''};
Field.prototype.show=function(text){   /* an error sits right under its own box, in the error look */
 if(!text){if(this.msg){this.msg.remove();this.msg=null}this.box.removeAttribute('aria-invalid');return}
 if(!this.msg){this.msg=d.createElement('span');this.msg.className='ferr';this.msg.id='e-'+Math.random().toString(36).slice(2);this.wrap.appendChild(this.msg);this.box.setAttribute('aria-describedby',this.msg.id)}
 this.msg.textContent=text;this.box.setAttribute('aria-invalid','true')};

function ContactForm(form){
 this.form=form;this.page=form.parentNode;try{SAY=JSON.parse(form.getAttribute('data-say')||'{}')}catch(e){SAY={}}
 this.send=form.getAttribute('data-send');
 this.fields=[].map.call(form.querySelectorAll('input[required],textarea[required]'),function(b){return new Field(b)});
 this.button=form.querySelector('button[type=submit]');this.done=this.page.querySelector('.cdone');this.fail=this.page.querySelector('.cfail');
 var self=this;
 form.addEventListener('submit',function(e){e.preventDefault();self.submit()});
 this.fields.forEach(function(f){f.box.addEventListener('input',function(){if(f.msg)f.show(f.problem())})})}
ContactForm.prototype.valid=function(){var first=null;
 this.fields.forEach(function(f){var p=f.problem();f.show(p);if(p&&!first)first=f});
 if(first)first.box.focus();return !first};
ContactForm.prototype.busy=function(on){var b=this.button;
 if(on){b.disabled=true;b.setAttribute('data-label',b.innerHTML);b.textContent=SAY.sending||'…'}else{b.disabled=false;b.innerHTML=b.getAttribute('data-label')||b.innerHTML}};
ContactForm.prototype.submit=function(){var self=this;
 if(this.fail)this.fail.hidden=true;
 if(!this.valid())return;
 this.busy(true);
 fetch(this.send,{method:'POST',mode:'no-cors',body:new URLSearchParams(new FormData(this.form))})
  .then(function(){self.form.hidden=true;if(self.done){self.done.hidden=false;self.done.focus()}})
  .catch(function(){self.busy(false);if(self.fail){self.fail.hidden=false;self.fail.scrollIntoView({block:'nearest',behavior:'smooth'})}})};

[].forEach.call(d.querySelectorAll('form.cform[data-send]'),function(f){new ContactForm(f)});
})();
