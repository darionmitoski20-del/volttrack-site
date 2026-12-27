// Preview of the new website. Everything on the page is a made-up sample; nothing is sent anywhere.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const usd = v => '$' + Math.round(v).toLocaleString('en-US');
const hm = m => Math.floor(m / 60) + 'h ' + String(Math.floor(m % 60)).padStart(2, '0') + 'm';
const clock = m => { const h = Math.floor(m / 60) % 24; return (h % 12 || 12) + ':' + String(Math.floor(m % 60)).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); };
const at = (h, m = 0) => h * 60 + m;

// ---------- menu ----------
$('.menu').onclick = () => $('.menu').setAttribute('aria-expanded', String($('#nav').classList.toggle('open')));
$('#nav').onclick = () => { $('#nav').classList.remove('open'); $('.menu').setAttribute('aria-expanded', 'false'); };

// ---------- the work day ----------
const FROM = at(6, 15), TO = at(16, 45);
const CREW = [
  { n: 'Carlos Rivera', rate: 44, s: [['Lincoln Elementary Gym', at(6, 28), at(11)], ['Lincoln Elementary Gym', at(11, 30), at(14, 33)]] },
  { n: 'Mike Torres', rate: 48, s: [['Riverside High School', at(6, 56), at(12)], ['Riverside High School', at(12, 30), at(15, 31)]] },
  { n: 'Jake Sullivan', rate: 42, s: [['Oak Street Medical', at(7, 27), at(11, 35)], ['Main Street Retail', at(12, 10), at(16, 2)]] },
  { n: 'Danny Kowalski', rate: 38, s: [['Main Street Retail', at(8, 1), at(12)], ['Main Street Retail', at(12, 30), at(16, 28)]] },
];
const SITES = [...new Set(CREW.flatMap(c => c.s.map(x => x[0])))];
const EVENTS = CREW.flatMap(c => {
  const f = c.n.split(' ')[0], [a, b] = c.s;
  return [[a[1], f + ' clocked in at ' + a[0]], [a[2], f + ' started a break'], [b[1], f + ' is back, at ' + b[0]], [b[2], f + ' clocked out']];
}).concat([[at(8), 'Reminder sent: rough-in inspection at Riverside is in 3 days'], [at(14, 41), 'Carlos sent his hours for the week']]).sort((x, y) => x[0] - y[0]);
const pos = m => (m - FROM) / (TO - FROM) * 100;

for (let h = 7; h <= 16; h++) { const t = el('span', '', h === 7 ? '7 AM' : h === 12 ? '12 PM' : String(h > 12 ? h - 12 : h)); t.style.left = pos(h * 60) + '%'; $('.ticks').append(t); }
CREW.forEach(c => {
  const lane = el('div', 'lane', '<div class="p"><b>' + c.n + '</b><span></span></div><div class="track"></div>'), tr = lane.lastChild;
  c.state = lane.querySelector('span');
  c.fill = c.s.map(([job, a, b]) => {
    const seg = el('div', 'seg', '<i></i><em>' + job + '</em>'); seg.style.left = pos(a) + '%'; seg.style.width = pos(b) - pos(a) + '%'; tr.append(seg); return seg.firstChild;
  });
  $('.rows').append(lane);
});
SITES.forEach(s => $('.sites').append(el('li', '', '<span>' + s + '</span><b></b>')));

function day(t) {
  let on = 0, mins = 0, cost = 0; const here = {};
  CREW.forEach(c => {
    let label = 'Starts at ' + clock(c.s[0][1]), cls = '';
    c.s.forEach(([job, a, b], i) => {
      const w = Math.min(Math.max(t - a, 0), b - a); mins += w; cost += w / 60 * c.rate;
      c.fill[i].style.width = w / (b - a) * 100 + '%';
      if (t >= a && t < b) { on++; here[job] = (here[job] || 0) + 1; label = 'On site since ' + clock(a); cls = 'on'; }
      else if (t >= b) { label = i ? 'Done for today' : 'On break'; cls = i ? '' : 'brk'; }
    });
    c.state.textContent = label; c.state.className = cls;
  });
  $('#b-time').textContent = clock(t); $('#k-on').textContent = on; $('#k-hours').textContent = hm(mins); $('#k-cost').textContent = usd(cost);
  $('.rows').style.setProperty('--at', pos(t) / 100);
  $$('.sites li').forEach((li, i) => { const n = here[SITES[i]] || 0; li.className = n ? 'on' : ''; li.lastChild.textContent = n ? n + ' on site' : 'Nobody'; });
  $('.feed').innerHTML = EVENTS.filter(e => e[0] <= t).slice(-2).reverse().map(e => '<li><time>' + clock(e[0]) + '</time>' + e[1] + '</li>').join('') || '<li>Nobody has clocked in yet.</li>';
  const r = $('#b-range'); r.value = t; r.setAttribute('aria-valuetext', clock(t) + ', ' + on + ' on the clock, ' + usd(cost) + ' labor');
}
let raf = 0;
const stop = () => { cancelAnimationFrame(raf); raf = 0; $('#b-play').textContent = 'Play the day'; };
$('#b-range').oninput = e => { stop(); day(+e.target.value); };
$('#b-play').onclick = () => {
  if (raf) return stop();
  let t = +$('#b-range').value >= TO - 10 ? FROM : +$('#b-range').value, last = performance.now();
  $('#b-play').textContent = 'Pause';
  const go = now => { t = Math.min(TO, t + (now - last) * .055); last = now; day(t); if (t >= TO) return stop(); raf = requestAnimationFrame(go); };
  raf = requestAnimationFrame(go);
};
// Dragging anywhere on the rows moves the time too. A vertical swipe on a phone still scrolls the page.
const pick = e => { const b = $('.track').getBoundingClientRect(); stop(); day(Math.round((FROM + Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)) * (TO - FROM)) / 5) * 5); };
$('.rows').style.touchAction = 'pan-y';
$('.rows').addEventListener('pointerdown', e => { if (e.button) return; $('.rows').setPointerCapture(e.pointerId); pick(e); });
$('.rows').addEventListener('pointermove', e => { if ($('.rows').hasPointerCapture(e.pointerId)) pick(e); });
day(at(10, 20));

// ---------- plan reader ----------
const TYPES = { rec: 'Receptacles', light: 'Lights', sw: 'Switches', data: 'Data outlets', fire: 'Fire alarm' };
// name, x, y, w, h, door [x, y, along], devices as "type x y"
const ROOMS = [
  ['Classroom 101', 10, 10, 270, 230, [214, 240], 'rec 30 70,rec 30 170,rec 96 30,rec 196 30,rec 260 90,rec 110 220,light 92 88,light 196 88,light 92 176,light 196 176,data 146 30,data 260 140,sw 194 220,fire 260 40'],
  ['Classroom 102', 280, 10, 270, 230, [484, 240], 'rec 300 70,rec 300 170,rec 366 30,rec 466 30,rec 530 90,rec 380 220,light 362 88,light 466 88,light 362 176,light 466 176,data 416 30,data 530 140,sw 464 220,fire 530 40'],
  ['Office', 550, 10, 160, 230, [654, 240], 'rec 570 90,rec 690 60,rec 690 170,light 630 78,light 630 172,data 630 30,sw 634 220'],
  ['Corridor', 10, 240, 700, 80, null, 'light 110 280,light 280 280,light 450 280,light 620 280,rec 195 300,rec 535 300,fire 30 280,fire 365 260'],
  ['Classroom 103', 10, 320, 270, 230, [214, 320], 'rec 30 380,rec 30 480,rec 96 530,rec 196 530,rec 260 470,light 92 392,light 196 392,light 92 480,light 196 480,data 146 530,sw 194 340,fire 260 340'],
  ['Media room', 280, 320, 270, 230, [484, 320], 'rec 300 380,rec 300 480,rec 366 530,rec 466 530,rec 530 430,light 362 392,light 466 392,light 362 480,light 466 480,data 334 530,data 416 530,data 498 530,data 530 480,sw 464 340,fire 530 340'],
  ['Electrical room', 550, 320, 160, 230, [654, 320], 'rec 570 490,light 630 410,sw 634 340'],
];
const SHAPE = {
  rec: '<circle class="s" r="11"/><path d="M-4-10V10M4-10V10"/>', light: '<rect class="s" x="-24" y="-11" width="48" height="22" rx="2"/>',
  sw: '<circle class="s" r="11"/><text y="4.6">S</text>', data: '<path class="s" d="M0-11 12 10H-12Z"/>', fire: '<rect class="s" x="-11" y="-11" width="22" height="22"/><text y="4.6">F</text>',
};
const plan = $('#plan'), DEV = []; let show = null;
plan.innerHTML = ROOMS.map(([n, x, y, w, h], i) => '<rect class="rm" data-r="' + i + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/>').join('')
  + ROOMS.map(([n, x, y, w, h, d]) => (d ? '<path class="door" d="M' + d[0] + ' ' + d[1] + 'h34"/><path class="swing" d="M' + d[0] + ' ' + d[1] + 'v' + (y < 200 ? -34 : 34) + 'a34 34 0 0 ' + (y < 200 ? 1 : 0) + ' 34 ' + (y < 200 ? 34 : -34) + '"/>' : '')
    + '<text class="nm" x="' + (x + (n === 'Corridor' ? 365 - 10 : w / 2)) + '" y="' + (n === 'Corridor' ? 300 : y + h / 2 + (h > 100 ? (y < 200 ? 12 : 1) : 0)) + '">' + n + '</text>').join('')
  + '<rect x="690" y="470" width="14" height="52" fill="#0d1526"/><text class="nm" x="664" y="501">LP-1</text>';
ROOMS.forEach((r, i) => r[6].split(',').forEach(d => {
  const [type, x, y] = d.split(' '), g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('class', 'd'); g.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
  g.innerHTML = '<circle class="hit" r="19"/>' + SHAPE[type]; plan.append(g);
  const dev = { type, room: i, done: i === 0 || (i === 3 && type === 'light'), g }; DEV.push(dev);
  g.addEventListener('click', () => { dev.done = !dev.done; draw(); });
}));
[['', 'All'], ...Object.entries(TYPES)].forEach(([k, n]) => {
  const b = el('button', '', n + '<b>' + DEV.filter(d => !k || d.type === k).length + '</b>'); b.type = 'button'; b.dataset.k = k;
  b.onclick = () => { show = k || null; draw(); }; $('.types').append(b);
});
ROOMS.forEach((r, i) => {
  const li = el('li', '', '<span>' + r[0] + '</span><em></em><button type="button"></button>'), all = DEV.filter(d => d.room === i);
  li.lastChild.onclick = () => { const v = !all.every(d => d.done); all.forEach(d => d.done = v); draw(); };
  li.onmouseenter = () => plan.querySelector('[data-r="' + i + '"]').classList.add('hot'); li.onmouseleave = () => plan.querySelector('[data-r="' + i + '"]').classList.remove('hot');
  $('.rooms').append(li);
});
function draw() {
  const set = DEV.filter(d => !show || d.type === show), done = set.filter(d => d.done).length;
  DEV.forEach(d => d.g.setAttribute('class', 'd' + (d.done ? ' done' : '') + (show && d.type !== show ? ' off' : '')));
  $('#p-done').textContent = done; $('#p-all').textContent = 'of ' + set.length + ' ' + (show ? TYPES[show].toLowerCase() : 'devices') + ' installed';
  $('#p-bar').style.width = done / set.length * 100 + '%';
  $$('.types button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === (show || ''))));
  $$('.rooms li').forEach((li, i) => {
    const all = DEV.filter(d => d.room === i), n = all.filter(d => d.done).length, ok = n === all.length;
    li.className = ok ? 'ok' : ''; li.children[1].textContent = n + ' of ' + all.length;
    li.lastChild.textContent = ok ? 'Done' : 'Mark done'; li.lastChild.setAttribute('aria-label', ROOMS[i][0] + ': ' + (ok ? 'done, tap to undo' : 'mark done'));
  });
}
draw();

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
