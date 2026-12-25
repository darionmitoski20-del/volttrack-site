// "Which plan fits you?" quiz, shown right before the pricing.
// Links to it: #quiz, or ?quiz=1 for ads and messages (opens the page at the quiz).
(function () {
  var box = document.getElementById('quiz');
  if (!box) return;
  box.hidden = false;

  // [question, [[answer, short text for the sign-up email], ...]]
  var Q = [
    ['How many people work in the field?', [['1 to 3', '1-3 people'], ['4 to 10', '4-10 people'], ['11 to 25', '11-25 people'], ['More than 25', '25+ people']]],
    ['How many jobs do you run at the same time?', [['1 or 2', '1-2 jobs'], ['3 to 5', '3-5 jobs'], ['6 or more', '6+ jobs']]],
    ['How many sets of plans do you review a month?', [['None', '0 plans'], ['1 to 6', '1-6 plans'], ['7 to 15', '7-15 plans'], ['More than 15', '15+ plans']]],
    ['What do you want to fix first?', [['Crew hours and payroll', 'hours'], ['Counting devices on plans', 'counts'], ['Job costs and receipts', 'costs'], ['Bids and deadlines', 'bids'], ['Nothing, it all works fine', 'nothing']]],
  ];
  var DEMO = 'https://darionmitoski20-del.github.io/volttrack-demo/app';
  var a = [], out = box.querySelector('.quiz-body'), bar = box.querySelector('.quiz-bar i');
  var ev = function (n, k, v) { if (window.track) window.track(n, k, v); };

  function ask(focus) {
    var i = a.length;
    if (i === Q.length) return result();
    bar.style.width = (i + 1) * 100 / Q.length + '%';
    out.innerHTML = '<p class="quiz-step">Question ' + (i + 1) + ' of ' + Q.length + '</p><h3 tabindex="-1">' + Q[i][0] + '</h3>'
      + Q[i][1].map(function (o, k) { return '<button type="button" class="quiz-opt" data-k="' + k + '">' + o[0] + '</button>'; }).join('')
      + (i ? '<button type="button" class="quiz-link" data-back>Back</button>' : '');
    if (focus) out.querySelector('h3').focus({ preventScroll: true });
  }

  function result() {
    bar.style.width = '100%';
    var people = a[0], jobs = a[1], plans = a[2], fix = a[3];
    var again = '<button type="button" class="quiz-link" data-again>Start again</button>';
    if (fix === 4 || (people === 0 && jobs === 0 && plans === 0)) {
      out.innerHTML = '<p class="quiz-step">Our honest answer</p><h3 tabindex="-1">You may not need VoltTrack yet.</h3><ul class="feat"><li>'
        + (fix === 4 ? 'If your current way works, keep it.' : 'With a small crew and one or two jobs, paper can still do the job.')
        + '</li><li>Try the free demo, and come back when you add people or jobs.</li></ul><div class="quiz-actions"><a class="btn access" href="' + DEMO + '">Try the free demo</a></div>' + again;
      ev('quiz_done', 'result', 'not yet');
    } else {
      // Workers decide first. More than 6 sets of plans, or bids and receipts, need Pro.
      // Only a crew over 25 is sent straight to Business; many plans alone get Pro with Business as the option.
      var n = Math.max(people < 2 ? 0 : people - 1, plans > 1 ? 1 : 0, fix === 2 || fix === 3 ? 1 : 0), more = n === 1 && plans === 3, p = PLANS[n], why = [];
      why.push(['Room for up to ' + (n ? 25 : 10) + ' workers.', '', 'You need room for up to 25 workers.', 'You have more than 25 workers, so you need unlimited.'][people < 2 ? 0 : people]);
      if (plans) why.push(['', 'Up to 6 sets of plans a month is covered by the AI plan readings.', 'You review 7 to 15 sets of plans a month. This plan includes ' + (n === 2 ? 40 : 15) + ' AI readings.', n === 2 ? 'You review a lot of plans. This plan includes 40 AI readings a month.' : 'Includes 15 AI plan readings a month.'][plans]);
      if (fix === 0) why.push('Clock in and out by phone, with weekly totals ready for payroll.');
      if (fix === 1) why.push('AI counts devices by floor, sheet or room.');
      if (fix === 2) why.push('AI reads your receipts, so you see material costs by job.');
      if (fix === 3) why.push('Bid dates and deadlines in one place.');
      if (fix !== 0 && !more) why.push('Your crew logs hours by phone.');
      if (jobs === 2) why.push('All your job sites on one screen.');
      out.innerHTML = '<p class="quiz-step">Best fit for you</p><h3 tabindex="-1">VoltTrack ' + p.n + '</h3><p class="quiz-price"><b>' + money(p.c) + '</b> / month</p><p class="quiz-offer">Early access: first month ' + money(p.c / 2) + '</p><ul class="feat">'
        + why.slice(0, 4).map(function (t) { return '<li>' + t + '</li>'; }).join('')
        + '</ul>' + (more ? '<p class="quiz-more">Want AI on more than 15 sets a month? <a href="#early-access" data-plan="Business">Business</a> includes 40 for ' + money(PLANS[2].c) + ' a month.</p>' : '')
        + '<div class="quiz-actions"><a class="btn access" href="#early-access" data-plan="' + p.n + '">Get early access</a><a class="btn ghost" href="' + DEMO + '">Try live demo</a></div>' + again;
      ev('quiz_done', 'result', p.n);
      fillForm();
    }
    out.querySelector('h3').focus({ preventScroll: true });
    var top = box.getBoundingClientRect().top;
    if (top < -40) out.parentNode.scrollIntoView({ block: 'start' });
  }

  // The answers travel with the sign-up, so they show in the email under "Form".
  function fillForm() {
    var form = document.querySelector('.lead-form'), crew = document.getElementById('f-crew');
    var txt = a.map(function (k, i) { return Q[i][1][k][1]; });
    form.querySelector('[name=source]').value = 'quiz: ' + txt.join(', ');
    var label = Q[0][1][a[0]][0];
    if (![].some.call(crew.options, function (o) { return o.value === label; })) crew.add(new Option(label, label));
    crew.value = label;
  }

  out.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k !== undefined) { if (!a.length) ev('quiz_started'); a.push(+b.dataset.k); ask(true); }
    else if ('back' in b.dataset) { a.pop(); ask(true); }
    else if ('again' in b.dataset) { a = []; ask(true); }
  });
  ask(false);
  if (new URLSearchParams(location.search).has('quiz')) window.addEventListener('load', function () { box.scrollIntoView(); });
})();
