// Preview of the new website. Everything on the page is a made-up sample; nothing is sent anywhere.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const usd = v => '$' + Math.round(v).toLocaleString('en-US');

// ---------- menu ----------
$('.menu').onclick = () => $('.menu').setAttribute('aria-expanded', String($('#nav').classList.toggle('open')));
$('#nav').onclick = () => { $('#nav').classList.remove('open'); $('.menu').setAttribute('aria-expanded', 'false'); };

// ---------- plan reader: the sheets and device positions come from plan/ ----------
const view = $('.view'), sheet = $('.sheet'), marks = $('#p-marks'), NS = 'http://www.w3.org/2000/svg';
const WHO = ['Mike Torres, Dec 21, 2:14 PM', 'Jake Sullivan, Dec 22, 10:35 AM', 'Mike Torres, Dec 23, 1:50 PM'];
const roomOf = Object.fromEntries(PLAN.rooms.map(r => [r[0], r])), title = r => r[0] + ' ' + r[1];
PLAN.sheets.forEach((s, n) => { s.dev = s.dev.map(([type, room, x, y], i) => ({ type, room, x, y, by: (n < 2 && room === '101') || (n === 0 && (room === '102' || (room === '103' && i % 2))) ? WHO[i % 3] : '' })); });
let cur, scale = 1, only = null, picked = null;
marks.setAttribute('viewBox', '0 0 ' + PLAN.w + ' ' + PLAN.h);
const box = (x, y, w, h, max = 1.7) => { scale = Math.min(view.clientWidth / w, view.clientHeight / h, max); size(); view.scrollLeft = (x + w / 2) * scale - view.clientWidth / 2; view.scrollTop = (y + h / 2) * scale - view.clientHeight / 2; };
const size = () => { sheet.style.width = PLAN.w * scale + 'px'; sheet.style.height = PLAN.h * scale + 'px'; $$('#p-marks .hit').forEach(h => h.setAttribute('r', Math.min(30, Math.max(16, 15 / scale)))); };
const fit = () => box(0, 0, PLAN.w, PLAN.h);
const start = () => view.clientWidth > 600 ? box(150, 180, 1010, 800) : box(150, 215, 520, 560);
const zoomBy = f => { const cx = (view.scrollLeft + view.clientWidth / 2) / scale, cy = (view.scrollTop + view.clientHeight / 2) / scale; scale = Math.min(2.4, Math.max(view.clientWidth / PLAN.w, scale * f)); size(); view.scrollLeft = cx * scale - view.clientWidth / 2; view.scrollTop = cy * scale - view.clientHeight / 2; };
$$('.zoom button').forEach(b => b.onclick = () => +b.dataset.z ? zoomBy(+b.dataset.z > 0 ? 1.35 : 1 / 1.35) : fit());
const say = t => { $('#p-tip').textContent = t; };

function open(i) {
  cur = PLAN.sheets[i]; only = null; picked = null; $('#p-img').src = 'plan/' + cur.no + '.svg'; $('#p-img').alt = 'Sample drawing ' + cur.no + ', first floor ' + cur.name.toLowerCase() + ' plan';
  marks.innerHTML = '';
  cur.dev.forEach(d => {
    d.g = document.createElementNS(NS, 'g'); d.g.setAttribute('transform', 'translate(' + d.x + ' ' + d.y + ')'); d.g.innerHTML = '<circle class="hit" r="16"/><circle class="m" r="' + (d.type === 'light' || d.type === 'em' ? 19 : 14.5) + '"/>';
    d.g.onclick = () => { if (moved) return; d.by = d.by ? '' : 'you, just now'; picked = d; say(PLAN.kinds[d.type] + ', ' + title(roomOf[d.room]) + (d.by ? '. Done by ' + d.by + '.' : '. Not done.')); draw(); };
    marks.append(d.g);
  });
  $('.types').innerHTML = ''; $('.rooms').innerHTML = '';
  [...new Set(cur.dev.map(d => d.type))].forEach(t => { const b = el('button', '', '<span>' + PLAN.kinds[t] + '</span><b></b>'); b.type = 'button'; b.dataset.t = t; b.onclick = () => { only = only === t ? null : t; if (only) { box(110, 190, 1780, 1110); say('Only this type: ' + PLAN.kinds[t].toLowerCase() + '.'); } else say('All devices.'); draw(); }; $('.types').append(b); });
  PLAN.rooms.filter(r => cur.dev.some(d => d.room === r[0])).forEach(r => {
    const li = el('li', '', '<button type="button" class="go"></button><em></em><button type="button"></button>'), all = cur.dev.filter(d => d.room === r[0]); li.all = all; li.name = title(r);
    li.firstChild.textContent = li.name; li.firstChild.onclick = () => { box(r[2] - 30, r[3] - 30, r[4] + 60, r[5] + 60); say(li.name + '. ' + all.filter(d => d.by).length + ' of ' + all.length + ' done.'); };
    li.lastChild.onclick = () => { const v = all.every(d => d.by) ? '' : 'you, just now'; all.forEach(d => { if (!v || !d.by) d.by = v; }); box(r[2] - 30, r[3] - 30, r[4] + 60, r[5] + 60); say(li.name + (v ? ' is done.' : ' is open again.')); draw(); };
    $('.rooms').append(li);
  });
  $$('.sheets button').forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  say('Tap a device to mark it done. Drag to move the sheet.'); start(); draw();
}
function draw() {
  const hide = $('#p-open').checked, done = cur.dev.filter(d => d.by).length;
  cur.dev.forEach(d => d.g.setAttribute('class', (d.by ? 'done' : '') + ((only && d.type !== only) || (hide && d.by) ? ' off' : '') + (d === picked ? ' sel' : '')));
  $('#p-done').textContent = done; $('#p-all').textContent = 'of ' + cur.dev.length + ' done on ' + cur.no; $('#p-bar').style.width = done / cur.dev.length * 100 + '%';
  $$('.types button').forEach(b => { const all = cur.dev.filter(d => d.type === b.dataset.t); b.lastChild.textContent = all.filter(d => d.by).length + ' of ' + all.length; b.setAttribute('aria-pressed', String(only === b.dataset.t)); });
  $$('.rooms li').forEach(li => { const n = li.all.filter(d => d.by).length, ok = n === li.all.length; li.className = ok ? 'ok' : ''; li.children[1].textContent = n + ' of ' + li.all.length; li.lastChild.textContent = ok ? 'Done' : 'Mark done'; li.lastChild.setAttribute('aria-label', li.name + (ok ? ': done, tap to undo' : ': mark done')); });
}
PLAN.sheets.forEach((s, i) => { const b = el('button', '', s.name); b.type = 'button'; b.onclick = () => open(i); $('.sheets').append(b); });
$('#p-open').onchange = draw;
// Mouse: drag moves the sheet. Fingers scroll it, the browser does that by itself.
let drag = null, moved = false;
view.addEventListener('pointerdown', e => { moved = false; if (e.pointerType === 'mouse' && !e.button) drag = { x: e.clientX, y: e.clientY, l: view.scrollLeft, t: view.scrollTop }; });
addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!moved && Math.hypot(dx, dy) < 5) return; moved = true; view.classList.add('drag'); view.scrollLeft = drag.l - dx; view.scrollTop = drag.t - dy; });
addEventListener('pointerup', () => { drag = null; view.classList.remove('drag'); });
view.addEventListener('keydown', e => { const k = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] }[e.key]; if (k) { e.preventDefault(); view.scrollBy(...k); } });
open(0);
let vw = view.clientWidth; addEventListener('resize', () => { if (view.clientWidth !== vw) { vw = view.clientWidth; start(); } });

// ---------- phone and office ----------
const now = () => new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const OFF = [['Carlos Rivera', 'Lincoln Elementary Gym', '6:28 AM', 'w', 'Working'], ['Jake Sullivan', 'Oak Street Medical', '7:27 AM', 'w', 'Working'], ['Danny Kowalski', 'Main Street Retail', '8:01 AM', 'w', 'Working'], ['Luis Ortega', '', '', 'o', 'Off shift'], ['Ryan Mitchell', '', '', 'o', 'Off shift']];
const mike = { start: 0, sec: 0, state: 'off', inAt: '' };
let tick = 0;
function office() {
  const m = mike.state === 'off' ? ['Mike Torres', '', '', 'o', 'Off shift'] : ['Mike Torres', 'Riverside High School', mike.inAt, mike.state === 'break' ? 'b' : 'w', mike.state === 'break' ? 'On break' : 'Working'];
  $('#of-rows').innerHTML = [m, ...OFF].map((r, i) => '<tr' + (!i && mike.state !== 'off' ? ' class="new"' : '') + '><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td><td><span class="' + r[3] + '">' + r[4] + '</span></td></tr>').join('');
  $('#of-on').textContent = mike.state === 'off' ? 3 : 4;
}
function phone(state, text, note) {
  mike.state = state; clearInterval(tick);
  if (state === 'work') { const base = Date.now() - mike.sec * 1000; tick = setInterval(() => { mike.sec = Math.floor((Date.now() - base) / 1000); time(); }, 250); }
  $('#ph-in').hidden = state !== 'off'; $('#ph-on').hidden = state === 'off'; $('#ph-break').textContent = state === 'break' ? 'End break' : 'Start break';
  $('#ph-state').textContent = text; $('#ph-state').className = 'state' + (state === 'work' ? ' on' : '');
  $('#of-note').textContent = note; $('#of-note').className = 'note hit'; time(); office();
}
const time = () => { const s = mike.sec; $('#ph-timer').textContent = Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); $('#ph-now').textContent = now(); };
$('#ph-in').onclick = () => { mike.sec = 0; mike.inAt = now(); phone('work', 'Clocked in at ' + mike.inAt + '. Location saved.', 'Mike Torres clocked in at Riverside High School, ' + mike.inAt + '.'); $('#ph-break').focus({ preventScroll: true }); };
$('#ph-break').onclick = () => mike.state === 'work' ? phone('break', 'On break since ' + now() + '. The timer is paused.', 'Mike Torres started a break, ' + now() + '.') : phone('work', 'Back to work. Clocked in at ' + mike.inAt + '.', 'Mike Torres is back from break, ' + now() + '.');
$('#ph-out').onclick = () => { phone('off', 'Clocked out at ' + now() + '. Location saved.', 'Mike Torres clocked out, ' + now() + '.'); $('#ph-in').focus({ preventScroll: true }); };
time(); office();

// ---------- steps ----------
const rows = list => '<ul>' + list.map(([a, b, c]) => '<li' + (c ? ' class="' + c + '"' : '') + '><span>' + a + '</span><b>' + b + '</b></li>').join('') + '</ul>';
const STEPS = [
  ['Schedule', 'Everyone knows where to go', 'Pick the job site and the people for each day. One tap sends the plan to the crew, and they see it on their phones.',
    '<h4>Monday, December 28</h4><p>Schedule</p>' + rows([['Riverside High School', 'Mike, Luis'], ['Oak Street Medical', 'Jake'], ['Lincoln Elementary Gym', 'Carlos, Ryan'], ['Main Street Retail', 'Danny']]) + '<button type="button" class="btn" data-done="Sent to 6 people">Send to crew</button>'],
  ['Timesheets', 'Hours come in without chasing anyone', 'Workers get a reminder by email and on the phone to send their hours. You check the week and approve it.',
    '<h4>Mike Torres, this week</h4><p>Riverside High School</p>' + rows([['Monday', '8h 05m'], ['Tuesday', '8h 00m'], ['Wednesday', '7h 25m'], ['Thursday', '8h 00m'], ['Total', '31h 30m', 'sum']]) + '<button type="button" class="btn" data-done="Approved">Approve</button>'],
  ['Receipts', 'Take a photo, not a shoebox', 'Photograph the supply house receipt. AI reads the items and prices and puts them on the right job site.',
    '<h4>Supply receipt</h4><p>Added to Oak Street Medical</p>' + rows([['3/4 in. EMT, 10 ft', '$124'], ['Couplings and connectors', '$36'], ['4 in. square boxes', '$48'], ['Total', '$208', 'sum']])],
  ['Inspections', 'Nobody forgets the inspector', 'You and your crew are reminded 3 days before and 1 day before, by email and on the phone.',
    '<h4>Rough-in inspection</h4><p>Riverside High School, Thursday at 9:00 AM</p>' + rows([['Monday, 3 days before', 'You and 3 workers told'], ['Wednesday, 1 day before', 'You and 3 workers told'], ['Thursday', 'Inspection day']])],
  ['Reports', 'Hours and labor, ready to export', 'Choose the dates, the job site or the worker. Export the report for payroll or for your own records.',
    '<h4>Labor report, December</h4><p>By job site</p>' + rows([['Riverside High School', '118h, $5,428'], ['Lincoln Elementary Gym', '96h, $4,224'], ['Oak Street Medical', '71h, $2,982'], ['Total', '285h, $12,634', 'sum']])],
];
STEPS.forEach(([n], i) => {
  const b = el('button', '', n); b.type = 'button'; b.setAttribute('role', 'tab'); b.id = 'tab' + i; b.setAttribute('aria-controls', 'step');
  b.onclick = () => step(i);
  b.onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const j = (i + d + STEPS.length) % STEPS.length; step(j); $('#tab' + j).focus(); } };
  $('.wire').append(b);
});
function step(i) {
  $$('.wire button').forEach((b, j) => { b.setAttribute('aria-selected', String(i === j)); b.tabIndex = i === j ? 0 : -1; b.className = j < i ? 'past' : ''; });
  const [, h, p, slip] = STEPS[i];
  $('#step').setAttribute('aria-labelledby', 'tab' + i);
  $('#step').innerHTML = '<div class="say"><h3>' + h + '</h3><p>' + p + '</p></div><div class="slip">' + slip + '</div>';
}
$('#step').addEventListener('click', e => { const b = e.target.closest('[data-done]'); if (b) { b.textContent = b.dataset.done; b.disabled = true; } });
step(0);

// ---------- savings ----------
const save = () => { const h = +$('#s-h').value, r = +$('#s-r').value; $('#o-h').value = h; $('#o-r').value = '$' + r; $('#o-c').textContent = usd(h * r * 4.3); };
$('#savings').oninput = save; save();

// ---------- pricing (same plans and prices as the live website) ----------
const PRICES = [
  ['Starter', 99, 'For small shops getting started.', ['Up to 10 workers', '6 AI plan readings a month', '30 questions about plans', 'Clock in and out with location', 'Timesheets and job costs', 'Team chat']],
  ['Pro', 199, 'For contractors with several jobs at once.', ['Everything in Starter', 'Up to 25 workers', '15 AI plan readings a month', '100 questions about plans', 'Inspections and reports', 'Receipts scanned by AI']],
  ['Business', 399, 'For bigger shops with several crews.', ['Everything in Pro', 'Bids: due dates, walkthroughs and amounts', 'Unlimited workers', '40 AI plan readings a month', 'Unlimited questions about plans', 'Setup help with your first job', 'Monthly data backups']],
];
const cash = v => '$' + (Number.isInteger(v) ? v.toLocaleString('en-US') : v.toFixed(2));
function price(y) {
  $('.plans').innerHTML = PRICES.map(([n, c, d, f], i) => '<article class="plan"><h3>' + n + '</h3><p class="d">' + d + '</p><p class="a"><b>' + cash(y ? Math.round(c * 10 / 12) : c) + '</b>a month</p><p class="f">'
    + (y ? cash(c * 10) + ' a year. After the trial, ' + cash(c / 2) + ' off the first year.' : cash(c / 2) + ' for the first month after the trial.') + '</p>'
    + '<a class="btn' + (i === 1 ? '' : ' line') + '" href="https://volttracking.app/#early-access">Start free trial</a><ul>' + f.map(x => '<li>' + x + '</li>').join('') + '</ul></article>').join('');
}
$$('[data-bill]').forEach(b => b.onclick = () => { $$('[data-bill]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); price(b.dataset.bill === 'y'); });
price(false);
