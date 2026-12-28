// ===== Questions (FAQ) =====
// Edit the text here. q = question, a = answer. **Text** in an answer is shown in bold.
// id = name in Google Analytics: opening a question counts as the event faq_<id>.
const FAQ = [
  { id: 'hours', q: 'Will I still be chasing my crew for hours every Friday?',
    a: 'Your crew clocks in and out from their phones and submits their weekly hours directly through VoltTracking. You review and approve everything in a few taps.' },
  { id: 'location', q: "Can I see who's working where without making a single call?",
    a: "Yes. Open your dashboard and see who's clocked in at each job site. Location is recorded when workers clock in and out." },
  { id: 'job_cost', q: "How do I know what a job is costing me before it's finished?",
    a: 'Every job has its own breakdown of recorded labor hours, labor costs, and material expenses. You can check where your money is going while the job is still underway.' },
  { id: 'per_worker', q: 'Do I pay for every employee separately?',
    a: 'No. You pay **one monthly price for your company**. Our Starter plan covers up to 10 workers for **$99/month**, while Pro covers up to 25 workers for **$199/month**.' },
  { id: 'trial', q: 'Can I try VoltTracking before I commit?',
    a: "Absolutely. Try VoltTracking **free for 14 days**. Then get **50% off your first month**. With the Starter plan, that's just **$49.50** for your first paid month, then **$99/month**. There's **no setup fee** for the standalone app. Fill out the form and we'll email you when your account is ready." },
  { id: 'cancel', q: 'Can I cancel anytime?',
    a: 'Yes. There are **no long contracts**, and you can cancel your monthly plan anytime.' },
  { id: 'ai_count', q: 'Can VoltTracking actually count devices from my electrical plans?',
    a: 'Yes. Upload your electrical plans and let AI identify and count devices. Review the results before putting together your bid.' },
  { id: 'website', q: 'Can you also build a website for my electrical business?',
    a: 'Yes. A website is **$1,500**. Website + app is also **$1,500 upfront**, with crew setup and your **first 2 months of the app free**. Your monthly plan starts in month three.' },
];

(function () {
  const list = document.querySelector('.faq-list');
  if (!list) return;
  const bold = t => t.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  list.innerHTML = FAQ.map((x, i) =>
    '<div class="faq-item"><h3><button type="button" id="faq-q' + i + '" aria-expanded="false" aria-controls="faq-a' + i + '">'
    + '<span>' + x.q + '</span><i aria-hidden="true"></i></button></h3>'
    + '<div class="faq-panel" id="faq-a' + i + '" role="region" aria-labelledby="faq-q' + i + '"><div><p>' + bold(x.a) + '</p></div></div></div>').join('');

  // One open at a time. Clicking the open question closes it.
  const buttons = [...list.querySelectorAll('button')];
  buttons.forEach((btn, i) => btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    if (open && window.track) track('faq_' + FAQ[i].id);
    buttons.forEach(b => {
      const on = b === btn && open;
      b.setAttribute('aria-expanded', String(on));
      b.closest('.faq-item').classList.toggle('open', on);
    });
  }));
})();
