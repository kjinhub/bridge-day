import 'impress.js/src/impress.js';
import 'impress.js/src/lib/gc.js';
import 'impress.js/src/lib/util.js';
import 'impress.js/src/plugins/resize/resize.js';
import { chapterProgress, movePresentation, transitionFor } from './navigation.js';
import { createScenes, prepareScenes } from './scenes.js';
import './style.css';

const PLACES = {
  intro: { x: 0, y: 0, z: 0, rotateY: 0, scale: 1 },
  learn: { x: 2600, y: -900, z: -300, rotateY: 8, scale: 1 },
  imitate: { x: 5200, y: -2100, z: -700, rotateY: -10, scale: 1 },
  create: { x: 7800, y: -3300, z: -300, rotateY: 9, scale: 1 },
  experience: { x: 10400, y: -4500, z: -800, rotateY: -8, scale: 1 },
  summit: { x: 5200, y: -2250, z: 0, rotateY: 0, scale: 4 },
  overview: { x: 5200, y: -2250, z: 0, rotateY: 0, scale: 9 },
};

const CHAPTER_LABELS = {
  intro: '브릿지데이',
  learn: '01 배움',
  imitate: '02 모방',
  create: '03 창조',
  experience: '04 경험',
  outro: '브릿지데이',
};

const root = document.querySelector('#impress');
const slides = [...root.querySelectorAll('.step')];
const body = document.body;
const previousButton = document.querySelector('#previous');
const nextButton = document.querySelector('#next');
const fullscreenButton = document.querySelector('#fullscreen');
const chapter = document.querySelector('#chapter');
const slideNumber = document.querySelector('#slide-number');
const announcement = document.querySelector('#slide-announcement');
const progressCells = [...document.querySelectorAll('.progress li')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const camera = window.impress?.supported && window.impress();

const qrFiles = import.meta.glob('../media/ot-app-qr.*', { eager: true, query: '?url', import: 'default' });
const qrUrl = Object.entries(qrFiles).find(([path]) => /\.(png|svg|webp)$/i.test(path))?.[1];
prepareScenes(root, qrUrl);

const scenes = createScenes(root);
const revealCounts = slides.map((slide) => Number(slide.dataset.cues));
const colorStart = slides.findIndex((slide) => slide.id === 'dama');

function slideHash(slide) {
  return '#/' + slide.id;
}

function slideFromHash() {
  return slides.findIndex((slide) => slideHash(slide) === location.hash || '#' + slide.id === location.hash);
}

let position = { slide: Math.max(0, slideFromHash()), cue: 0 };
let arrival;

function setAccessible(element, visible) {
  element.inert = !visible;
  element.setAttribute('aria-hidden', String(!visible));
}

function renderCue(slide, cue, instant) {
  slide.dataset.cue = String(cue);
  slide.toggleAttribute('data-instant-cue', instant);
  for (const element of slide.querySelectorAll('[data-reveal], [data-show-at]')) {
    const visible = element.hasAttribute('data-show-at')
      ? cue === Number(element.dataset.showAt)
      : cue >= Number(element.dataset.reveal);
    element.classList.toggle('visible', visible);
    element.inert = !visible;
    if (!element.matches('svg, .strike-word > span')) {
      element.setAttribute('aria-hidden', String(!visible));
    }
  }
}

function renderControls() {
  const slide = slides[position.slide];
  const current = String(position.slide + 1).padStart(2, '0');
  const total = String(slides.length).padStart(2, '0');
  chapter.textContent = CHAPTER_LABELS[slide.dataset.chapter] + ' — ' + slide.dataset.label;
  slideNumber.textContent = current + ' / ' + total;

  chapterProgress(slide.dataset.chapter).forEach((state, index) => {
    progressCells[index].dataset.state = state;
  });
  previousButton.disabled = position.slide === 0 && position.cue === 0;
  nextButton.disabled = position.slide === slides.length - 1 && position.cue === revealCounts[position.slide];
}

function arrive() {
  if (!arrival) return;

  const { slide, kind, animate } = arrival;
  const motion = !reducedMotion.matches;
  arrival = undefined;
  body.dataset.color = position.slide >= colorStart ? 'on' : 'off';
  if (kind === 'camera') body.dataset.transition = 'rest';

  slide.dataset.entry = animate && kind !== 'cut' ? kind : 'instant';
  renderCue(slide, position.cue, !animate);
  setAccessible(slide, true);
  scenes.enter(slide, position.cue, { animate, motion });
  slide.classList.add('is-ready');
  announcement.textContent = (position.slide + 1) + '장, ' + slide.dataset.label;
}

function goTo(next) {
  const previous = position;
  if (next.slide === previous.slide && next.cue === previous.cue) return;

  position = next;
  const slide = slides[next.slide];
  const motion = !reducedMotion.matches;
  renderControls();

  if (previous.slide === next.slide) {
    if (arrival) {
      arrival.animate = false;
      return;
    }
    const animate = motion && next.cue > previous.cue;
    renderCue(slide, next.cue, !animate);
    scenes.update(slide, next.cue, { animate, motion });
    return;
  }

  const outgoing = slides[previous.slide];
  const transition = transitionFor(outgoing.dataset, slide.dataset);
  const duration = motion && camera ? transition.duration : 0;
  const kind = transition.kind === 'camera' && !camera ? slide.dataset.enter || 'fade' : transition.kind;
  const animate = motion && next.slide > previous.slide && next.cue === 0;

  if (next.slide < colorStart) body.dataset.color = 'off';
  body.dataset.section = slide.id;
  body.dataset.transition = kind;
  outgoing.classList.remove('is-ready');
  delete outgoing.dataset.entry;
  setAccessible(outgoing, false);
  scenes.leave();

  const hash = slideHash(slide);
  if (slideFromHash() !== next.slide) history.pushState(null, '', hash);
  arrival = { slide, kind, animate };

  if (camera) camera.goto(slide, duration);
  if (!duration) arrive();
}

function go(direction) {
  goTo(movePresentation(position, direction, revealCounts));
}

function fitFlatMode() {
  const fit = Math.min(window.innerWidth / 1440, window.innerHeight / 810);
  root.style.setProperty('--fit', fit);
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await document.documentElement.requestFullscreen();
    }
  } catch {
    announcement.textContent = '이 브라우저에서 전체 화면을 시작하지 못했습니다.';
  }
}

function handleKey(event) {
  const { key, target } = event;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (target?.matches?.('input[type="range"]')) {
    if (key === 'Escape') target.blur();
    if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key)) return;
  } else if (target?.matches?.('input, textarea, select, [contenteditable]')) {
    return;
  }

  const forward = key === 'ArrowRight' || key === 'ArrowDown' || key === 'PageDown' || (key === ' ' && !event.shiftKey);
  const backward = key === 'ArrowLeft' || key === 'ArrowUp' || key === 'PageUp' || (key === ' ' && event.shiftKey);
  const fullscreen = key.toLowerCase() === 'f';
  if (!(forward || backward || fullscreen || key === 'Home' || key === 'End')) return;
  if (key === ' ' && target?.matches?.('a, button')) return;

  event.preventDefault();
  event.stopImmediatePropagation();
  if (event.type !== 'keydown' || event.repeat) return;

  if (forward) go(1);
  if (backward) go(-1);
  if (fullscreen && !fullscreenButton.hidden) void toggleFullscreen();
  if (key === 'Home') goTo({ slide: 0, cue: 0 });
  if (key === 'End') goTo({ slide: slides.length - 1, cue: revealCounts.at(-1) });
}

for (const slide of slides) {
  Object.assign(slide.dataset, PLACES[slide.dataset.place]);
  renderCue(slide, 0, true);
  setAccessible(slide, false);
}

for (const island of root.querySelectorAll('.island')) {
  const { x, y, z, rotateY } = PLACES[island.dataset.place];
  island.style.transform = 'translate(-50%, -50%) translate3d(' + x + 'px,' + y + 'px,' + (z - 230) + 'px) rotateY(' + rotateY + 'deg)';
}

// impress also listens for hash changes. Route these through the same duration/cue path as keys.
window.addEventListener('hashchange', (event) => {
  const index = slideFromHash();
  if (index < 0) return;
  event.stopImmediatePropagation();
  if (index !== position.slide) goTo({ slide: index, cue: 0 });
}, true);

const firstSlide = slides[position.slide];
if (slideFromHash() < 0) history.replaceState(null, '', slideHash(firstSlide));
body.dataset.section = firstSlide.id;
body.dataset.transition = firstSlide.dataset.enter === 'cut' ? 'cut' : 'rest';
arrival = { slide: firstSlide, kind: firstSlide.dataset.enter === 'cut' ? 'cut' : 'instant', animate: !reducedMotion.matches };

if (camera) {
  root.addEventListener('impress:steprefresh', ({ target }) => {
    if (arrival?.slide === target) arrive();
  });
  camera.init();
} else {
  body.classList.add('flat-mode');
  fitFlatMode();
  window.addEventListener('resize', fitFlatMode);
}

renderControls();
arrive();

reducedMotion.addEventListener('change', () => {
  const slide = slides[position.slide];
  scenes.leave();
  if (arrival) {
    arrival.animate = false;
    camera?.goto(slide, 0);
    arrive();
  } else {
    renderCue(slide, position.cue, true);
    scenes.enter(slide, position.cue, { animate: false, motion: !reducedMotion.matches });
  }
});

window.addEventListener('keydown', handleKey, true);
window.addEventListener('keyup', handleKey, true);
previousButton.addEventListener('click', () => go(-1));
nextButton.addEventListener('click', () => go(1));
fullscreenButton.addEventListener('click', toggleFullscreen);
fullscreenButton.hidden = !document.fullscreenEnabled;
document.addEventListener('fullscreenchange', () => {
  const label = document.fullscreenElement ? '전체 화면 닫기' : '전체 화면';
  fullscreenButton.setAttribute('aria-label', label);
  fullscreenButton.title = label + ' (F)';
});
