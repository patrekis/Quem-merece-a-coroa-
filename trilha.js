const soundtrack = document.querySelector('.trilha');
const track = soundtrack.querySelector('audio');
const playback = soundtrack.querySelector('.trilha-reproducao');
const mute = soundtrack.querySelector('.trilha-mudo');
const volume = soundtrack.querySelector('input');
const notice = soundtrack.querySelector('.trilha-aviso');

let lastAudibleVolume = Number(volume.value);
track.volume = lastAudibleVolume / 100;
const nativeVolume = track.volume === lastAudibleVolume / 100;
const AudioContextClass = window.AudioContext || window.webkitAudioContext;
let context;
let gain;

function applyVolume() {
  const level = Number(volume.value) / 100;
  if (nativeVolume) track.volume = level;
  if (gain) gain.gain.value = track.muted ? 0 : level;
  volume.setAttribute('aria-valuetext', volume.value + '%');
}

function updateMute() {
  const silent = track.muted || Number(volume.value) === 0;
  mute.setAttribute('aria-pressed', String(silent));
  mute.setAttribute('aria-label', silent ? 'Reativar o som da trilha' : 'Silenciar a trilha');
}

function startTrack(fromGesture = false) {
  notice.textContent = '';
  if (!nativeVolume && AudioContextClass && !context) {
    if (!fromGesture) return;
    context = new AudioContextClass();
    gain = context.createGain();
    context.createMediaElementSource(track).connect(gain);
    gain.connect(context.destination);
    applyVolume();
  }
  if (context?.state === 'suspended') {
    if (!fromGesture) return;
    context.resume().catch(() => {});
  }
  if (track.ended) track.currentTime = 0;
  track.play().catch(error => {
    if (error.name === 'AbortError' || error.name === 'NotAllowedError') return;
    notice.textContent = 'Não foi possível carregar a trilha.';
  });
}

volume.addEventListener('input', () => {
  if (Number(volume.value) > 0) {
    lastAudibleVolume = Number(volume.value);
    track.muted = false;
  }
  applyVolume();
  updateMute();
});

mute.addEventListener('click', () => {
  if (Number(volume.value) === 0) {
    volume.value = lastAudibleVolume;
    track.muted = false;
  } else {
    track.muted = !track.muted;
  }
  applyVolume();
  updateMute();
});

playback.addEventListener('click', () => {
  if (track.paused) startTrack(true);
  else track.pause();
});
track.addEventListener('playing', () => { playback.textContent = 'Pausar'; });
track.addEventListener('pause', () => { playback.textContent = 'Ouvir'; });
track.addEventListener('ended', () => { playback.textContent = 'Recomeçar'; });
track.addEventListener('error', () => { notice.textContent = 'Não foi possível carregar a trilha.'; });
document.addEventListener('exposicao:aberta', () => startTrack(navigator.userActivation?.isActive), { once: true });

if (!nativeVolume && !AudioContextClass) {
  volume.disabled = true;
  notice.textContent = 'Use o volume do aparelho.';
}
applyVolume();
soundtrack.hidden = false;
