let scroll;
let chapterFade;
let nativeNavigation;
const reducedNavigation = matchMedia('(prefers-reduced-motion: reduce)');

function interruptNavigation() {
  nativeNavigation?.kill();
  nativeNavigation = undefined;
}

window.addEventListener('wheel', interruptNavigation, { passive: true });
window.addEventListener('touchstart', interruptNavigation, { passive: true });
window.addEventListener('popstate', () => {
  interruptNavigation();
  chapterFade?.cancel();
  scroll?.resize();
});

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  target.tabIndex = -1;
  const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const destination = Math.max(0, target.getBoundingClientRect().top + window.scrollY - padding);
  const focus = () => target.focus({ preventScroll: true });
  const duration = Math.min(1.6, 0.7 + Math.abs(destination - window.scrollY) / 3700);

  chapterFade?.cancel();
  interruptNavigation();
  if (reducedNavigation.matches) {
    const main = document.querySelector('main');
    const fadeOut = main.animate([{ opacity: 1 }, { opacity: 0.32 }], {
      duration: 120, fill: 'forwards'
    });
    chapterFade = fadeOut;
    fadeOut.onfinish = () => {
      window.scrollTo({ top: destination, behavior: 'instant' });
      focus();
      fadeOut.cancel();
      chapterFade = main.animate([{ opacity: 0.32 }, { opacity: 1 }], { duration: 200 });
    };
    return;
  }
  focus();
  if (scroll) {
    scroll.resize();
    scroll.scrollTo(destination, {
      duration,
      easing: t => 0.5 - 0.5 * Math.cos(Math.PI * t)
    });
  } else if (window.gsap) {
    const position = { y: window.scrollY };
    nativeNavigation = gsap.to(position, {
      y: destination, duration, ease: 'sine.inOut',
      onUpdate: () => window.scrollTo({ top: position.y, behavior: 'instant' })
    });
  } else {
    window.scrollTo({ top: destination, behavior: 'smooth' });
  }
});

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const motion = gsap.matchMedia();
  const root = document.documentElement;
  motion.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', () => {
    if (!window.Lenis) return;
    const instance = new Lenis({ lerp: 0.12, syncTouch: false });
    const tick = seconds => instance.raf(seconds * 1000);
    const artwork = document.querySelector('dialog');
    const modalState = new MutationObserver(() => {
      if (artwork.open) instance.stop();
      else instance.start();
    });
    scroll = instance;
    instance.on('scroll', ScrollTrigger.update);
    modalState.observe(artwork, { attributes: true, attributeFilter: ['open'] });
    if (artwork.open) instance.stop();
    gsap.ticker.add(tick);
    root.dataset.scrollAuthority = 'lenis';
    return () => {
      gsap.ticker.remove(tick);
      modalState.disconnect();
      instance.destroy();
      scroll = undefined;
      delete root.dataset.scrollAuthority;
    };
  });

  motion.add('(prefers-reduced-motion: no-preference)', () => {
    const research = document.querySelector('.pesquisa');
    const chapters = document.querySelectorAll('.passagem');
    const researchScroll = { trigger: research, start: 'top 65%', end: 'bottom 65%', scrub: true };

    gsap.fromTo(research, { '--progresso-pesquisa': 0 }, {
      '--progresso-pesquisa': 1, ease: 'none', scrollTrigger: researchScroll
    });
    gsap.fromTo('.basquiat-quadro img', { scale: 1.24, xPercent: 4 }, {
      scale: 1, xPercent: 0, ease: 'none', scrollTrigger: researchScroll
    });
    chapters.forEach(chapter => ScrollTrigger.create({
      trigger: chapter, start: 'top 58%', end: 'bottom 58%', toggleClass: 'em-leitura'
    }));

    gsap.utils.toArray('[data-entrada]').forEach(element => {
      gsap.from(element, {
        y: 44, opacity: 0.45, duration: 0.78, ease: 'power3.out',
        scrollTrigger: { trigger: element, start: 'top 93%', once: true }
      });
    });
    gsap.utils.toArray('.moldura-obra').forEach(frame => {
      gsap.fromTo(frame, { clipPath: 'inset(0 0 23% 0)' }, {
        clipPath: 'inset(0 0 0% 0)', ease: 'none',
        scrollTrigger: { trigger: frame, start: 'top bottom', end: 'top 47%', scrub: true }
      });
    });
  });
}

const chapterLinks = [...document.querySelectorAll('body > header nav a')];
if ('IntersectionObserver' in window) {
  const activeChapter = new IntersectionObserver(entries => {
    const active = entries.find(entry => entry.isIntersecting);
    if (!active) return;
    chapterLinks.forEach(link => {
      const matches = link.hash === '#' + active.target.id;
      link.classList.toggle('nav-atual', matches);
      if (matches) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }, { rootMargin: '-41% 0px -57% 0px' });
  chapterLinks.forEach(link => activeChapter.observe(document.getElementById(link.hash.slice(1))));
}

