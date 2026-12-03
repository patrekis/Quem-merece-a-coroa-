const intro = document.querySelector('.intro');
const hero = document.querySelector('.hero');
const heroVideo = hero.querySelector('video');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const skip = intro.querySelector('.pular');
const backgroundElements = document.querySelectorAll('body > header, body > main, body > footer, body > .skip, body > .trilha');
let earliestExit;
let latestExit;

function retryAfterGesture() {
  document.addEventListener('click', () => {
    if (heroVideo.paused) heroVideo.play().catch(() => {});
  }, { once: true });
}

function finishIntro() {
  if (intro.classList.contains('saindo')) return;
  clearTimeout(earliestExit);
  clearTimeout(latestExit);
  heroVideo.removeEventListener('loadeddata', finishIntro);
  document.removeEventListener('visibilitychange', beginLoading);

  const moveFocus = intro.contains(document.activeElement);
  intro.inert = true;
  backgroundElements.forEach(element => element.inert = false);
  if (moveFocus) hero.querySelector('.cta').focus({ preventScroll: true });

  heroVideo.muted = true;
  heroVideo.play().catch(error => {
    if (error.name === 'NotAllowedError') retryAfterGesture();
  });
  hero.classList.add('entrando');
  intro.classList.add('saindo');
  document.dispatchEvent(new Event('exposicao:aberta'));
  setTimeout(() => intro.remove(), 850);
}

function beginLoading() {
  if (document.hidden || intro.classList.contains('visivel')) return;
  document.removeEventListener('visibilitychange', beginLoading);
  intro.classList.add('visivel');
  earliestExit = setTimeout(() => {
    if (heroVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA || heroVideo.error) {
      finishIntro();
    } else {
      heroVideo.addEventListener('loadeddata', finishIntro, { once: true });
    }
  }, reduced.matches ? 2400 : 4200);
  latestExit = setTimeout(finishIntro, 6500);
}

backgroundElements.forEach(element => element.inert = true);
document.addEventListener('visibilitychange', beginLoading);
requestAnimationFrame(beginLoading);
skip.addEventListener('click', finishIntro);

const enlarge = document.querySelector('.ampliar');
const dialog = document.querySelector('dialog');
enlarge.addEventListener('click', event => {
  if (!dialog.showModal) return;
  event.preventDefault();
  dialog.querySelector('img').src = enlarge.href;
  dialog.showModal();
});
dialog.querySelector('button').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => enlarge.focus({ preventScroll: true }));
