/* Ava — Patel Aviation Detailing concierge.
   Runs fully in the browser: answers FAQs and walks visitors through a quote request,
   then hands it to Shri by call or pre-filled text message. */
(() => {
  const PHONE = '+19012990039';
  const PHONE_LABEL = '(901) 299-0039';
  const $ = s => document.querySelector(s);
  const fab = $('#botFab'), panel = $('#bot'), log = $('#botLog'),
        chips = $('#botChips'), form = $('#botForm'), input = $('#botText'),
        hint = $('#botHint');

  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const SERVICES = [
    'Exterior detailing', 'Interior detailing', 'Paint protection',
    'Window & windshield care', 'Engine & component cleaning', 'Full detail (inside & out)'
  ];

  const KB = [
    { k: ['exterior', 'wash', 'polish', 'wax', 'shine', 'outside'], a: `<b>Exterior detailing</b> covers a full aircraft wash, exterior cleaning, machine polishing and wax application — leaving a deep, mirror-grade finish that also makes future cleaning easier.` },
    { k: ['interior', 'cabin', 'leather', 'carpet', 'upholstery', 'seat', 'inside'], a: `<b>Interior detailing</b> includes cabin cleaning, leather care and conditioning, carpet cleaning and upholstery detailing. Galley and lav surfaces get attention too.` },
    { k: ['paint', 'protect', 'ceramic', 'coating', 'sealant', 'uv'], a: `<b>Paint protection</b>: paint-safe care, sealants and available protective coating services that help guard against UV, exhaust staining and environmental grime.` },
    { k: ['window', 'windshield', 'glass', 'acrylic', 'streak'], a: `<b>Window & windshield care</b>: streak-free cleaning and specialized care using products that are safe for aircraft acrylic and coated windshields.` },
    { k: ['engine', 'nacelle', 'component', 'intake', 'prop'], a: `<b>Engine & component cleaning</b>: specialized exterior cleaning of nacelles and components — performed only where appropriate and authorized by the operator.` },
    { k: ['mobile', 'fbo', 'hangar', 'come to', 'on-site', 'onsite', 'location', 'where', 'airport', 'travel', 'memphis'], a: `We're fully <b>mobile</b> — we come to your FBO, hangar or ramp, so your aircraft never has to move. Tell me your airport and Shri will confirm availability.` },
    { k: ['insur', 'bond', 'liability', 'safe', 'faa', 'damage'], a: `Patel Aviation Detailing is <b>fully insured & bonded</b> and follows <b>FAA-safe practices</b> with aviation-approved, paint-safe products. Certificates can be shared on request.` },
    { k: ['woman', 'women', 'owner', 'who', 'about', 'shri', 'ada', 'certif'], a: `We're a <b>woman-owned</b> business led by Shri, <b>ADA certified</b>, fully insured & bonded — built on precision, prestige and perfection.` },
    { k: ['how long', 'time', 'duration', 'hours', 'turnaround', 'fast'], a: `Turnaround depends on aircraft size and scope. A light jet exterior is often same-day; full inside-and-out details on larger cabins can take longer. We'll schedule around your departures.` },
    { k: ['hello', 'hi', 'hey', 'good morning', 'good evening'], a: `Hello! ✈️ How can I help with your aircraft today?` },
    { k: ['thank', 'thanks', 'great', 'awesome'], a: `My pleasure. Anything else I can help with?` }
  ];

  let state = { flow: null, step: 0, data: {} };
  let greeted = false;

  /* ---------- UI ---------- */
  function add(html, who = 'bot', extra = '') {
    const el = document.createElement('div');
    el.className = `msg ${who === 'me' ? 'me' : 'bot-m'} ${extra}`;
    el.innerHTML = html;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }
  function say(html, opts = {}) {
    return new Promise(res => {
      const t = document.createElement('div');
      t.className = 'msg bot-m typing';
      t.innerHTML = '<i></i><i></i><i></i>';
      log.appendChild(t); log.scrollTop = log.scrollHeight;
      const delay = Math.min(1300, 350 + html.replace(/<[^>]+>/g, '').length * 9);
      setTimeout(() => { t.remove(); add(html, 'bot', opts.cls || ''); res(); }, delay);
    });
  }
  function setChips(list) {
    chips.innerHTML = '';
    list.forEach(label => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = label;
      b.onclick = () => handle(label);
      chips.appendChild(b);
    });
  }
  const MAIN = ['Get a quote', 'Services', 'Do you come to my hangar?', 'Insured?', 'Talk to Shri'];

  function open() {
    panel.hidden = false;
    fab.setAttribute('aria-expanded', 'true');
    hint.classList.remove('show');
    window.__lenis?.stop();
    if (!greeted) {
      greeted = true;
      (async () => {
        await say(`Welcome to <b>Patel Aviation Detailing</b>. I'm Ava, your flight-line concierge.`);
        await say(`I can explain our services, answer questions, or put together a quote request for Shri in about a minute.`);
        setChips(MAIN);
      })();
    }
    setTimeout(() => input.focus(), 350);
  }
  function close() {
    panel.hidden = true;
    fab.setAttribute('aria-expanded', 'false');
    window.__lenis?.start();
  }
  fab.addEventListener('click', () => panel.hidden ? open() : close());
  $('#botClose').addEventListener('click', close);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) close(); });
  document.querySelectorAll('[data-open-bot]').forEach(b => b.addEventListener('click', () => {
    open();
    if (greeted && !state.flow) setTimeout(() => handle('Get a quote'), 300);
    else if (!greeted) setTimeout(() => handle('Get a quote'), 2600);
  }));
  setTimeout(() => { if (panel.hidden) hint.classList.add('show'); }, 4500);
  setTimeout(() => hint.classList.remove('show'), 12000);

  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = input.value.trim();
    if (!v) return;
    input.value = '';
    handle(v);
  });

  /* ---------- brain ---------- */
  async function handle(text) {
    add(esc(text), 'me');
    setChips([]);
    const t = text.toLowerCase();

    if (state.flow === 'quote') return quoteStep(text);

    if (/start over/.test(t)) return startQuote();
    if (/quote|price|cost|how much|book|schedul|estimate|appointment/.test(t)) return startQuote();
    if (/talk|call|phone|human|person|contact|text|shri/.test(t) && !/who is/.test(t)) return contact();
    if (/^services?$|what do you|offer|services/.test(t)) {
      await say(`We offer six disciplines:<br>• Exterior detailing<br>• Interior detailing<br>• Paint protection<br>• Window & windshield care<br>• Engine & component cleaning<br>• FBO & mobile service`);
      await say(`Which one would you like to know more about?`);
      return setChips(['Exterior', 'Interior', 'Paint protection', 'Windows', 'Engine', 'Get a quote']);
    }

    let best = null, score = 0;
    for (const item of KB) {
      const s = item.k.reduce((n, k) => n + (new RegExp('\\b' + k).test(t) ? k.length : 0), 0);
      if (s > score) { score = s; best = item; }
    }
    if (best) {
      await say(best.a);
      return setChips(['Get a quote', 'Services', 'Talk to Shri']);
    }
    await say(`Good question — I want to get that exactly right, so it's best answered by Shri directly. You can call or text <a href="tel:${PHONE}">${PHONE_LABEL}</a>, or I can start a quote request for you.`);
    setChips(MAIN);
  }

  async function contact() {
    await say(`You can reach Shri directly:<div class="actions"><a class="primary" href="tel:${PHONE}">Call ${PHONE_LABEL}</a><a href="sms:${PHONE}">Send a text</a></div>`);
    setChips(['Get a quote', 'Services']);
  }

  /* ---------- quote flow ---------- */
  const STEPS = [
    { key: 'aircraft', q: `Wonderful. What aircraft are we detailing? <span style="color:var(--muted)">(e.g. Citation CJ3, King Air 350, Gulfstream G450)</span>`, chips: ['Light jet', 'Midsize jet', 'Heavy jet', 'Turboprop', 'Piston'] },
    { key: 'service', q: `Which service are you interested in?`, chips: SERVICES },
    { key: 'where', q: `Where is the aircraft based? An airport code or FBO name works.`, chips: ['MEM', 'Not sure yet'] },
    { key: 'when', q: `When would you like it done?`, chips: ['As soon as possible', 'This week', 'Next week', 'Flexible'] },
    { key: 'name', q: `Almost done — what's your name?`, chips: [] }
  ];

  async function startQuote() {
    state = { flow: 'quote', step: 0, data: {} };
    ask();
  }
  async function ask() {
    const s = STEPS[state.step];
    await say(s.q);
    setChips([...s.chips, 'Cancel']);
    input.focus();
  }
  async function quoteStep(text) {
    if (/^cancel$/i.test(text.trim())) {
      state = { flow: null, step: 0, data: {} };
      await say(`No problem — quote request cancelled. What else can I help with?`);
      return setChips(MAIN);
    }
    const s = STEPS[state.step];
    state.data[s.key] = text.trim().slice(0, 120);
    state.step++;
    if (state.step < STEPS.length) return ask();
    return finishQuote();
  }
  async function finishQuote() {
    const d = state.data;
    state = { flow: null, step: 0, data: {} };
    const first = d.name.split(' ')[0];
    const body = `Hi Shri, this is ${d.name}. I'd like a quote for ${d.service} on my ${d.aircraft}, based at ${d.where}. Timing: ${d.when}. (Sent via the Patel Aviation website)`;
    await say(`Thank you, ${esc(first)}. Here's your request:`);
    await say(`<b>Quote request</b><dl>
      <dt>Aircraft</dt><dd>${esc(d.aircraft)}</dd>
      <dt>Service</dt><dd>${esc(d.service)}</dd>
      <dt>Location</dt><dd>${esc(d.where)}</dd>
      <dt>Timing</dt><dd>${esc(d.when)}</dd>
    </dl>Tap below to send it straight to Shri — your messaging app opens with everything filled in.
    <div class="actions"><a class="primary" href="sms:${PHONE}?&body=${encodeURIComponent(body)}">Text it to Shri</a><a href="tel:${PHONE}">Call instead</a></div>`, { cls: 'summary' });
    setChips(['Services', 'Insured?', 'Start over']);
  }
})();
