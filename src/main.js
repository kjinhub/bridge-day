import 'impress.js/src/impress.js';
import 'impress.js/src/lib/gc.js';
import 'impress.js/src/lib/util.js';
import 'impress.js/src/plugins/resize/resize.js';
import { gsap } from 'gsap';
import { movePresentation } from './navigation.js';
import './style.css';

const root = document.querySelector('#impress');
const slides = [...root.querySelectorAll('.step')];
const revealCounts = slides.map((slide) => Number(slide.dataset.cues));
const previousButton = document.querySelector('#previous');
const nextButton = document.querySelector('#next');
const fullscreenButton = document.querySelector('#fullscreen');
const chapter = document.querySelector('#chapter');
const slideNumber = document.querySelector('#slide-number');
const announcement = document.querySelector('#slide-announcement');
const progress = document.querySelector('#progress-bar');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const formatter = new Intl.NumberFormat('ko-KR');
const counter = document.querySelector('[data-counter]');
const camera = window.impress?.supported && window.impress();

let position = { slide: Math.max(0, slides.findIndex((slide) => '#/' + slide.id === location.hash)), cue: 0 };
let typing;
let countAnimation;

function buildChessBoard() {
  const position = [
    'r.bq.rk.',
    'ppp..ppp',
    '..n..n..',
    '..bp....',
    '..BPP...',
    '..N..N..',
    'PP...PPP',
    'R.BQ.RK.',
  ];
  const pieces = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  const board = document.querySelector('.chess-board');
  const squares = document.createDocumentFragment();

  position.forEach((rank, row) => {
    [...rank].forEach((piece, column) => {
      const square = document.createElement('span');
      square.className = 'chess-square';
      square.classList.toggle('dark', (row + column) % 2 === 1);
      if (piece !== '.') {
        square.classList.add(piece === piece.toLowerCase() ? 'dark-piece' : 'light-piece');
        square.textContent = pieces[piece.toLowerCase()];
      }
      squares.append(square);
    });
  });
  board.append(squares);
}

function drawProjectRoute() {
  const map = document.querySelector('.project-map');
  const points = [...map.children].map((node) => ({
    x: parseFloat(node.style.getPropertyValue('--x')) / 100 * map.clientWidth,
    y: parseFloat(node.style.getPropertyValue('--y')) / 100 * map.clientHeight,
  }));
  for (let index = 1; index < points.length; index++) {
    const start = points[index - 1];
    const end = points[index];
    const line = document.createElement('span');
    line.className = 'map-link';
    line.setAttribute('aria-hidden', 'true');
    line.style.left = start.x + 'px';
    line.style.top = start.y + 'px';
    line.style.width = Math.hypot(end.x - start.x, end.y - start.y) + 'px';
    line.style.transform = 'rotate(' + Math.atan2(end.y - start.y, end.x - start.x) + 'rad)';
    map.before(line);
  }
}

function typeOpening() {
  if (reducedMotion.matches) return;
  const letters = [];
  for (const line of document.querySelectorAll('[data-typing]')) {
    const text = line.textContent;
    line.setAttribute('aria-hidden', 'true');
    line.replaceChildren(...[...text].map((character) => {
      const letter = document.createElement('span');
      letter.textContent = character;
      letters.push(letter);
      return letter;
    }));
  }
  typing = gsap.fromTo(letters, { opacity: 0 }, {
    opacity: 1,
    duration: 0.05,
    stagger: 0.048,
    ease: 'none',
  });
}

function updateSlide(slide, cue) {
  slide.dataset.cue = String(cue);

  for (const element of slide.querySelectorAll('[data-reveal]')) {
    const visible = cue >= Number(element.dataset.reveal);
    element.classList.toggle('visible', visible);
    element.inert = !visible;
  }

  for (const element of slide.querySelectorAll('[data-show-at]')) {
    const visible = cue === Number(element.dataset.showAt);
    element.classList.toggle('visible', visible);
    element.classList.toggle('concealed', !visible);
    element.inert = !visible;
  }

  for (const element of slide.querySelectorAll('[data-flip]')) {
    const flipped = cue >= Number(element.dataset.flip);
    element.parentElement.classList.toggle('flipped', flipped);
    element.inert = !flipped;
  }
}

function animateCue(slide, cue) {
  if (slide.id === 'opening' && cue === 1) {
    typing?.progress(1);
    gsap.fromTo(slide.querySelector('.opening-answer'), { y: 12 }, {
      y: 0, duration: 0.35, ease: 'power2.out', clearProps: 'transform',
    });
  }

  if (slide.id === 'chess' && cue === 1) {
    gsap.fromTo(slide.querySelector('.chess-ban'), { x: -9, skewX: -4 }, {
      keyframes: [{ x: 8, skewX: 3 }, { x: -3, skewX: 0 }, { x: 0 }],
      duration: 0.16, clearProps: 'transform',
    });
  }

  if (slide.id === 'results' && cue === 2) {
    const amount = { value: 0 };
    counter.textContent = '0원';
    countAnimation = gsap.to(amount, {
      value: 5_000_000,
      duration: 1.4,
      ease: 'power2.out',
      onUpdate: () => { counter.textContent = formatter.format(Math.round(amount.value)) + '원'; },
      onComplete: () => { counter.textContent = '500만 원+'; },
    });
  }
}

function render(previous) {
  const slide = slides[position.slide];
  const total = String(slides.length).padStart(2, '0');
  const current = String(position.slide + 1).padStart(2, '0');
  const chapterName = slide.getAttribute('aria-label');
  updateSlide(slide, position.cue);
  if (!previous || previous.slide !== position.slide) {
    for (const [index, panel] of slides.entries()) {
      panel.inert = index !== position.slide;
      panel.setAttribute('aria-hidden', String(panel.inert));
    }
    announcement.textContent = current + '장, ' + chapterName;
  }

  chapter.textContent = chapterName;
  slideNumber.textContent = current + ' / ' + total;
  document.body.dataset.section = slide.id;
  document.body.dataset.cue = String(position.cue);
  document.body.dataset.accent = String(position.slide > 2 || (slide.id === 'formula' && position.cue === 4));
  progress.style.width = ((position.slide + 1) / slides.length * 100) + '%';
  previousButton.disabled = position.slide === 0 && position.cue === 0;
  nextButton.disabled = position.slide === slides.length - 1 && position.cue === revealCounts[position.slide];

  countAnimation?.kill();
  counter.textContent = '500만 원+';
  if (!reducedMotion.matches && previous?.slide === position.slide && previous.cue < position.cue) {
    animateCue(slide, position.cue);
  }
}

function fitFlatMode() {
  const fit = Math.min(window.innerWidth / 1440, window.innerHeight / 810);
  root.style.setProperty('--fit', fit);
}

function goTo(next) {
  const previous = position;
  if (next.slide === previous.slide && next.cue === previous.cue) return;
  position = next;
  render(previous);
  if (previous.slide === next.slide) return;

  if (camera) {
    const outgoing = slides[previous.slide];
    if (!reducedMotion.matches) {
      outgoing.classList.add('leaving');
      window.setTimeout(() => outgoing.classList.remove('leaving'), 235);
    }
    camera.goto(slides[next.slide], reducedMotion.matches ? 0 : undefined);
  } else {
    slides[previous.slide].classList.remove('active');
    slides[next.slide].classList.add('active');
    history.replaceState(null, '', '#/' + slides[next.slide].id);
  }
}

function go(direction) {
  goTo(movePresentation(position, direction, revealCounts));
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
  if (event.altKey || event.ctrlKey || event.metaKey || target?.matches?.('input, textarea, select, [contenteditable]')) return;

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

buildChessBoard();
drawProjectRoute();

for (const slide of slides) updateSlide(slide, 0);
if (camera) {
  root.addEventListener('impress:stepenter', ({ target }) => {
    const index = slides.indexOf(target);
    if (index === -1 || index === position.slide) return;
    const previous = position;
    position = { slide: index, cue: 0 };
    render(previous);
  });
  camera.init();
} else {
  document.body.classList.add('flat-mode');
  slides[position.slide].classList.add('active');
  fitFlatMode();
  window.addEventListener('resize', fitFlatMode);
}

render();
if (position.slide === 0) typeOpening();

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
