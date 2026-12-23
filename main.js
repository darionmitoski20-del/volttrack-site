// ===== SETTINGS =====
// Early access sign-ups are emailed to this address through FormSubmit (formsubmit.co).
// The form posts normally (not in the background) so FormSubmit can also send the
// thank-you email to the person who signed up. FormSubmit shows a quick "I'm not a robot"
// step, then sends the visitor back here with ?joined=1.
const LEAD_EMAIL = 'contact@volttracking.app';

const THANK_YOU = first => [
  `Hi${first ? ' ' + first : ''},`,
  '',
  "Thanks for joining VoltTrack early access. You're on the list!",
  '',
  "We'll email you as soon as your account is ready. As an early access member, your first month is 50% off, and no credit card is needed to join.",
  '',
  'While you wait, try the live demo: https://darionmitoski20-del.github.io/volttrack-demo/',
  '',
  'Questions, or want a quick walkthrough for your crew? Just reply to this email.',
  '',
  'The VoltTrack team',
  LEAD_EMAIL,
].join('\n');

document.querySelectorAll('.lead-form').forEach(form => {
  form.addEventListener('submit', e => {
    const msg = form.querySelector('.formmsg');
    const data = new FormData(form);
    if (data.get('_honey')) { e.preventDefault(); return; } // bot trap
    const email = (data.get('email') || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      e.preventDefault();
      show(msg, 'Please enter a valid email.', 'err');
      form.querySelector('[name=email]').focus();
      return;
    }
    const nameField = form.querySelector('[name=name]');
    if (nameField && !nameField.value.trim()) { e.preventDefault(); show(msg, 'Please enter your name.', 'err'); nameField.focus(); return; }
    const name = nameField ? nameField.value.trim() : '';
    form.querySelector('[name=_autoresponse]').value = THANK_YOU(name.split(' ')[0]);
    form.querySelector('[name=_subject]').value = 'New VoltTrack early access: ' + (name || email);
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Sending...';
    // let the browser send the form to FormSubmit
  });
});

// Back from FormSubmit: show the thank-you message.
if (new URLSearchParams(location.search).get('joined') === '1') {
  const msg = document.querySelector('.lead-form .formmsg');
  show(msg, "You're on the list! Check your email for a message from us.", 'ok');
  if (window.gtag) gtag('event', 'generate_lead');
  if (window.fbq) fbq('track', 'Lead');
  history.replaceState(null, '', location.pathname + location.hash);
}

// Back button after sending: turn the button on again.
window.addEventListener('pageshow', () => document.querySelectorAll('.lead-form button[type=submit]').forEach(b => { b.disabled = false; b.textContent = 'Get early access'; }));

function show(el, text, kind) {
  if (!el) return;
  el.textContent = text;
  el.className = 'formmsg ' + kind;
}

// Plan buttons fill the Plan field of the early access form
document.addEventListener('click', e => {
  const a = e.target.closest('[data-plan]');
  const f = document.getElementById('f-plan');
  if (a && f) f.value = a.dataset.plan;
});

// ===== Design: feature tabs, savings calculator, pricing, mobile menu =====
const $=s=>document.querySelector(s),features=[
['AI Takeoffs','M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15M3 12H21M8 9V7H16V9M8 15V17H16V15','Count devices by room.','Upload your plans and review counts by floor, sheet or room. Ask a question about a specific device before you price the job.','Level 2 · Device count',['Receptacles|126','Light fixtures|84','Data outlets|32'],'242 devices'],
['Time Tracking','M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 6V12L16 14','See hours before payroll.','Crews log time from their phones. Review weekly totals and spot who is approaching overtime.','Weekly hours',['Mike J.|38 h','Sam R.|32 h','Alex T.|36 h'],'106 crew hours'],
['Job Sites','M2 21H22M5 21V3H15V21M15 9H20V21M8 7H11M8 11H11M8 15H11','Check progress from the office.','See completed installs, open punch items and upcoming inspections for each job site.','Riverside High School',['Installed devices|548 / 857','Open items|12','Rough-in inspection|Thu'],'64% installed'],
['Materials','M12 2L22 7V17L12 22L2 17V7ZM2 7L12 12L22 7M12 12V22M7 4.5L17 9.5','Turn receipts into job costs.','Take a photo of a supply receipt. AI reads the line items and prices so you can track material costs by site.','Supply receipt',['EMT conduit|$124','Couplings|$36','Junction boxes|$48'],'Total $208'],
['Bids & Reports','M5 2H15L20 7V22H5ZM14 2V8H20M9 13H16M9 17H14','Keep bid dates in sight.','Paste a bid invitation to capture the walkthrough and deadline. Owners can review the pipeline and export labor reports.','Bid calendar',['Oak Street Medical|Mon','Main Street Retail|Wed','Riverside High|Fri'],'3 bids due this week']]
features.forEach(([name,path,h,p,title,rows,total],i)=>{
let b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed','false');b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'+name;$('.tabs').append(b)
b.onclick=e=>{document.querySelectorAll('.tabs button').forEach(el=>el.setAttribute('aria-pressed',el===b));$('#category').textContent=name;$('#headline').textContent=h;$('#description').textContent=p;$('.sheet').innerHTML='<h3>'+title+'</h3>Demo project'+rows.map(r=>'<div>'+r.split('|')[0]+'<b>'+r.split('|')[1]+'</b></div>').join('')+'<strong>'+total+'</strong>';if(e)$('#features').scrollIntoView()};if(!i)b.onclick()})
function compute(){let h=+$('#time').value,r=+$('#rate').value;$('#hours').value=h;$('#dollars').value='$'+r;$('#cost').textContent='$'+Math.round(h*r*4.3).toLocaleString('en-US')}
$('#savings').oninput=compute;compute()
let yearly=false
function price(){ $('.cards').innerHTML=[['Starter',99,'Up to 10',6,30],['Pro',199,'Up to 25',15,100],['Business',399,'Unlimited',40,'Unlimited']].map(([n,c,w,a,q])=>'<article><h3>'+n+'</h3><p><b>$'+(yearly?10*c:c)+'</b> / '+(yearly?'year':'month')+'</p>'+w+' workers<p>'+a+' plan readings per month<br>'+q+' questions about plans</p><a class="btn access" href="#early-access" data-plan="'+n+'">Get early access</a></article>').join('')}
price();$('#annual').onclick=function(){yearly=!yearly;this.setAttribute('aria-pressed',yearly);this.textContent=yearly?'Switch to monthly':'Bill yearly · 2 months free';price()}
$('.menu').onclick=()=>$('.menu').setAttribute('aria-expanded',$('nav').classList.toggle('open'));$('nav').onclick=()=>{$('nav').classList.remove('open');$('.menu').setAttribute('aria-expanded',false)}

