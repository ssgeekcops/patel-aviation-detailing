(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  $('#yr').textContent = new Date().getFullYear();

  // Split statement into words (works with or without GSAP)
  const st = $('[data-words]');
  const words = st.textContent.trim().split(/\s+/);
  st.innerHTML = words.map(w => `<span class="w">${w}</span>`).join(' ');
  const wordEls = $$('.w', st);

  // Card spotlight
  $$('.card').forEach(c => c.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', `${e.clientX - r.left}px`);
    c.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));

  const nav = $('.nav');
  const bar = $('.progress span');
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle('scrolled', y > 40);
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!window.gsap || !window.ScrollTrigger || reduce) {
    wordEls.forEach(w => { w.style.opacity = 1; w.classList.add('hl'); });
    return; // Static but fully readable fallback
  }

  document.documentElement.classList.add('js');
  gsap.registerPlugin(ScrollTrigger);

  // Smooth scroll
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    window.__lenis = lenis;
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const el = id.length > 1 ? $(id) : document.body;
    if (!el) return;
    e.preventDefault();
    lenis ? lenis.scrollTo(el, { offset: id === '#top' ? 0 : -20, duration: 1.6 }) : el.scrollIntoView({ behavior: 'smooth' });
  }));

  /* HERO — pinned cinematic zoom into the jet, then copy reveals */
  const heroTl = gsap.timeline({
    scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=160%', pin: true, scrub: 1 }
  });
  heroTl
    .to('.hero-img', { scale: 2.1, ease: 'power1.in', duration: 1 }, 0)
    .to('.hero-vignette', { opacity: 1, duration: .6 }, 0.1)
    .to('.hero-img', { filter: 'brightness(.28) blur(3px)', duration: .45 }, 0.35)
    .to('.scroll-cue', { opacity: 0, duration: .15 }, 0)
    .fromTo('.hw', { opacity: 0, y: 80, letterSpacing: '.4em' },
      { opacity: 1, y: 0, letterSpacing: '0em', stagger: .12, duration: .35, ease: 'power3.out' }, .5)
    .fromTo('.hero-line', { opacity: 0, y: 30 }, { opacity: 1, y: 0, stagger: .08, duration: .25 }, .75);

  // Intro: gentle settle on load
  gsap.from('.hero-img', { scale: 1.12, duration: 2.4, ease: 'power3.out' });
  gsap.from('.nav', { y: -30, opacity: 0, duration: 1, delay: .4, ease: 'power3.out' });

  /* STATEMENT — words light up as you scroll */
  ScrollTrigger.create({
    trigger: st, start: 'top 80%', end: 'bottom 45%', scrub: true,
    onUpdate: s => {
      const n = Math.round(s.progress * wordEls.length);
      wordEls.forEach((w, i) => {
        const on = i < n;
        w.style.opacity = on ? 1 : .14;
        w.classList.toggle('hl', on);
      });
    }
  });

  /* MARQUEE — loops, speeds up with scroll velocity */
  const marq = gsap.to('.marquee-track', { xPercent: -33.333, repeat: -1, duration: 28, ease: 'none' });
  marq.totalTime(28 * 200); // headroom so reverse scrolling never hits t=0
  ScrollTrigger.create({
    onUpdate: s => {
      const v = Math.min(Math.abs(s.getVelocity()) / 300, 6);
      gsap.to(marq, { timeScale: (s.direction) * (1 + v), duration: .3, overwrite: true });
      gsap.to(marq, { timeScale: s.direction, duration: 1.2, delay: .3 });
    }
  });

  /* Section heading reveals */
  $$('.services-head > *, .process-head > *, .commitment > .eyebrow, .commitment > .h2, .contact-inner > *').forEach(el => {
    gsap.fromTo(el, { opacity: 0, y: 50 }, {
      opacity: 1, y: 0, duration: 1.1, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%' }
    });
  });

  const mm = gsap.matchMedia();

  /* SERVICES — horizontal pinned scroll (desktop) */
  mm.add('(min-width: 901px)', () => {
    const track = $('.services-track');
    const dist = () => track.scrollWidth - innerWidth;
    const tween = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: '.services', start: 'top top', end: () => '+=' + dist(),
        pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1
      }
    });
    $$('.card', track).forEach(card => {
      gsap.fromTo(card, { opacity: .25, scale: .9, rotateY: -12 }, {
        opacity: 1, scale: 1, rotateY: 0, ease: 'power2.out',
        scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 95%', end: 'left 55%', scrub: true }
      });
      const ico = $('.ico', card);
      if (ico) gsap.fromTo(ico, { rotate: -25, y: 20 }, {
        rotate: 0, y: 0, ease: 'none',
        scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 100%', end: 'left 40%', scrub: true }
      });
    });
  });
  mm.add('(max-width: 900px)', () => {
    $$('.card').forEach(card => gsap.fromTo(card, { opacity: 0, y: 60 }, {
      opacity: 1, y: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: card, start: 'top 90%' }
    }));
  });

  /* PROCESS — line draws, steps light up */
  gsap.to('.steps-line span', {
    scaleY: 1, ease: 'none',
    scrollTrigger: { trigger: '.steps', start: 'top 60%', end: 'bottom 60%', scrub: true }
  });
  $$('.step').forEach(step => {
    ScrollTrigger.create({ trigger: step, start: 'top 62%', onToggle: s => step.classList.toggle('on', s.isActive || s.progress === 1), end: 'max' });
    gsap.fromTo(step, { opacity: .2, x: 40 }, {
      opacity: 1, x: 0, ease: 'power2.out',
      scrollTrigger: { trigger: step, start: 'top 85%', end: 'top 55%', scrub: true }
    });
  });

  /* COMMITMENT — icons draw themselves */
  $$('.badge').forEach((b, i) => {
    const shapes = $$('path, circle, rect', b);
    shapes.forEach(p => {
      const len = p.getTotalLength ? p.getTotalLength() : 300;
      gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
    });
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.badges', start: 'top 80%' } });
    tl.from(b, { opacity: 0, y: 40, duration: .8, delay: i * .15, ease: 'power3.out' })
      .to(shapes, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut', stagger: .15 }, '-=.4');
  });

  /* CONTACT — parallax background */
  gsap.fromTo('.contact-bg', { yPercent: -12 }, {
    yPercent: 12, ease: 'none',
    scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'bottom top', scrub: true }
  });

  addEventListener('load', () => ScrollTrigger.refresh());
})();

// Quote form → pre-filled SMS to Shri
document.getElementById('quoteForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const body = `Hi Shri, this is ${f.get('name')}. I'd like a quote for ${f.get('service')} on my ${f.get('aircraft')}${f.get('where') ? ' at ' + f.get('where') : ''}.`;
  location.href = `sms:+19012990039?&body=${encodeURIComponent(body)}`;
});
