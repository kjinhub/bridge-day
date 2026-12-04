import { gsap } from 'gsap';
import damaShot from '../media/dama-current.webp';
import sandanShot from '../media/sandan.webp';

// 비교 화면이 끝난 뒤에도 이전 화면이 왼쪽에 조금 남아 두 화면이 함께 보이게 한다.
const REVEALED_SPLIT = 24;
const SERVER_SERVICES = [
  { name: '담아', image: damaShot },
  { name: '산단IT다', image: sandanShot },
];

function buildChessBoard(board) {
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

function addParticles(container, count, center = false) {
  const particles = Array.from({ length: count }, (_, index) => {
    const particle = document.createElement('i');
    particle.style.setProperty('--x', center ? '66%' : (index * 43 % 97) + '%');
    particle.style.setProperty('--y', center ? '54%' : (index * 61 % 89) + '%');
    return particle;
  });
  container.append(...particles);
}

function addQrImages(root, url) {
  const qr = document.createElement('img');
  qr.src = url;
  qr.alt = 'OT 앱 접속 QR 코드';

  const otQr = document.createElement('figure');
  const caption = document.createElement('figcaption');
  caption.textContent = '지금 접속해 보세요';
  otQr.dataset.reveal = '1';
  otQr.className = 'ot-qr';
  otQr.append(qr, caption);
  root.querySelector('#ot .ot-media').append(otQr);
  root.querySelector('#ot').dataset.cues = '1';

  const endingQr = qr.cloneNode();
  endingQr.className = 'closing-qr';
  root.querySelector('.closing-copy').append(endingQr);
}

export function prepareScenes(root, qrUrl) {
  buildChessBoard(root.querySelector('.chess-board'));
  const server = document.querySelector('#server-box');
  for (const model of root.querySelectorAll('.server-model')) {
    model.append(server.content.cloneNode(true));
  }

  const orbit = root.querySelector('.orbit');
  SERVER_SERVICES.forEach(({ name, image }, index) => {
    const item = document.createElement('li');
    const shot = document.createElement('img');
    const label = document.createElement('span');
    shot.src = image;
    shot.alt = '';
    label.textContent = name;
    item.append(shot, label);
    item.style.setProperty('--angle', (64 + index * 180) + 'deg');
    orbit.append(item);
  });

  for (const line of root.querySelectorAll('[data-type]')) {
    if (line.dataset.type === 'opening') line.setAttribute('aria-hidden', 'true');
    line.replaceChildren(...[...line.textContent].map((character) => {
      const letter = document.createElement('span');
      letter.textContent = character;
      return letter;
    }));
  }

  addParticles(root.querySelector('.dust'), 20);
  addParticles(root.querySelector('.confetti'), 32, true);
  if (qrUrl) addQrImages(root, qrUrl);
}

function rise(timeline, element, distance = 28) {
  timeline.from(element, { y: distance, opacity: 0, duration: .62, ease: 'power3.out' });
}

function draw(timeline, path) {
  timeline.fromTo(path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .62, ease: 'power2.out' }, 0);
}

function animateFigure(timeline, figure, angle, start = 0) {
  timeline.from(figure, {
    x: Math.sign(angle) * 70, rotateY: angle, opacity: 0, duration: .78, ease: 'power3.out',
  }, start);
}

const entrances = {
  opening(timeline, slide) {
    const letters = slide.querySelectorAll('[data-type] > span');
    timeline.set(letters, { opacity: 0 })
      .from(slide.querySelector('.opening-copy'), { opacity: 0, duration: 1.6, ease: 'sine.out' }, 0)
      .to(letters, { opacity: 1, duration: .065, stagger: .048, ease: 'none' }, 1.6);
    const photo = slide.querySelector('.opening-photo');
    if (photo) timeline.fromTo(photo, { scale: 1 }, { scale: 1.08, duration: 24, ease: 'none' }, 0);
  },
  toc(timeline, slide) {
    timeline.from(slide.querySelectorAll('.card-turn'), {
      rotateY: -180, duration: .64, stagger: .25, delay: .36, ease: 'power2.out',
    });
  },
  peers(timeline, slide) {
    rise(timeline, slide.querySelector('.peer-lines p'));
  },
  dropout(timeline, slide) {
    timeline.fromTo(slide.querySelector('p'), { opacity: 0 }, { opacity: 1, duration: 2, ease: 'sine.inOut' });
  },
  dama(timeline) {
    timeline.fromTo(document.querySelector('.color-wave'), { opacity: .5, clipPath: 'circle(0% at 50% 50%)' }, {
      opacity: 0, clipPath: 'circle(74% at 50% 50%)', duration: .95, ease: 'power2.out',
    });
  },
  hackathon(timeline, slide) {
    animateFigure(timeline, slide.querySelector('.paired figure'), -25);
  },
  ot(timeline, slide) {
    timeline.from(slide.querySelectorAll('.ot-media figure:not(.ot-qr)'), {
      opacity: 0, y: 52, duration: .8, stagger: .11, ease: 'power3.out',
    });
  },
  strength(timeline, slide) {
    timeline.from(slide.querySelectorAll('.mirror-then'), {
      y: 18, opacity: 0, duration: .5, stagger: .22, ease: 'power3.out',
    });
  },
  ending(timeline, slide) {
    const nodes = [...slide.querySelectorAll('.project-map li:not(.future-point)')];
    const links = [...slide.querySelectorAll('.map-route path:not(.future-link)')];
    timeline.set(nodes, { opacity: 0 }).set(links, { strokeDashoffset: 1 }, 0);
    timeline.to(nodes[0], { opacity: 1, duration: .27 }, 0);
    links.forEach((link, index) => {
      const time = .18 + index * .24;
      timeline.to(link, { strokeDashoffset: 0, duration: .28 }, time)
        .to(nodes[index + 1], { opacity: 1, duration: .22 }, time + .13);
    });
  },
};

const cues = {
  peers(timeline, slide, cue) {
    rise(timeline, slide.querySelector('[data-reveal="' + cue + '"]'));
  },
  study(timeline, slide) {
    timeline.from(slide.querySelector('.strike-word span'), { scaleX: 0, duration: .61, ease: 'power2.out' })
      .from(slide.querySelector('.aside-copy'), { opacity: 0, duration: .38 }, .28);
  },
  linux(timeline, slide) {
    const windows = slide.querySelector('.windows');
    const terminal = slide.querySelector('.terminal');
    const rows = [...terminal.querySelectorAll('[data-type]')];
    timeline.set(rows, { opacity: 0 })
      .fromTo(windows, { autoAlpha: 1 }, { autoAlpha: 0, x: 23, duration: .26, ease: 'steps(5)' }, 0)
      .to(windows.querySelectorAll('.windows-grid i'), {
        x: (index) => [-39, 44, -23, 38][index],
        y: (index) => [-24, -13, 21, 28][index],
        skewX: 17, duration: .22, ease: 'steps(4)',
      }, 0)
      .from(terminal, { opacity: 0, y: 15, duration: .4, ease: 'power2.out' }, .22);

    rows.forEach((row, index) => {
      timeline.set(row, { opacity: 1 }, '+=0.15');
      if (index % 2 === 0) {
        timeline.from(row.children, { opacity: 0, duration: .045, stagger: .032, ease: 'none' }, '<');
      }
    });
  },
  server(timeline, slide) {
    const days = slide.querySelector('.server-days');
    const title = slide.querySelector('.server-neglect strong');
    const count = { days: 0 };
    days.textContent = '0일';
    days.hidden = false;
    timeline.from(title, { opacity: 0, scale: .76, duration: .6, ease: 'back.out(1.7)' }, 0)
      .to(count, {
        days: 730, duration: 1.25, ease: 'power2.out',
        onUpdate: () => { days.textContent = Math.round(count.days) + '일'; },
      }, .1)
      .to(days, { opacity: 0, duration: .2 }, '+=.16')
      .call(() => { days.hidden = true; });
  },
  chess(timeline, slide, cue) {
    if (cue === 2) {
      rise(timeline, slide.querySelector('.chess-lesson'), 16);
      return;
    }
    timeline.from(slide.querySelector('.chess-ban'), { scale: 2.4, opacity: 0, duration: .33, ease: 'power3.in' })
      .to(slide.querySelector('.slide-body'), {
        keyframes: [{ x: 12 }, { x: -8 }, { x: 4 }, { x: 0 }], duration: .23, ease: 'none',
      }, '-=.04');
  },
  hackathon(timeline, slide) {
    draw(timeline, slide.querySelector('.lineage-arrow path'));
    animateFigure(timeline, slide.querySelector('.paired figure:last-child'), 25, .21);
  },
  capstone(timeline, slide, cue) {
    const [arrow, card] = slide.querySelectorAll('[data-reveal="' + cue + '"]');
    draw(timeline, arrow.querySelector('path'));
    timeline.from(card, { opacity: 0, x: 17, duration: .48, ease: 'power2.out' }, .29);
  },
  erpsim(timeline, slide) {
    const result = slide.querySelector('.award-result');
    timeline.from(result.querySelector('img'), { opacity: 0, scale: .92, duration: .58, ease: 'power3.out' })
      .from(result.querySelector('figcaption'), { opacity: 0, scale: .33, duration: .67, ease: 'back.out(1.4)' }, .18)
      .fromTo(result.querySelectorAll('.confetti i'), { opacity: 1, scale: .4 }, {
        x: (index) => 80 + Math.cos(index * 2.4) * (160 + index * 6),
        y: (index) => Math.sin(index * 2.4) * (100 + index * 4),
        rotate: (index) => index * 31,
        immediateRender: false,
        opacity: 0, scale: 1.1, duration: 1.12, stagger: .014, ease: 'power2.out',
      }, .25);
  },
  'server-live'(timeline, slide) {
    timeline.from(slide.querySelectorAll('.lineage > *'), {
      opacity: 0, y: 10, duration: .38, stagger: .14, ease: 'power2.out',
    }, .32);
  },
  ot(timeline, slide) {
    timeline.from(slide.querySelector('.ot-qr'), { scale: .66, opacity: 0, duration: .65, ease: 'back.out(1.4)' });
  },
  strength(timeline, slide, cue) {
    const arrow = slide.querySelector('.mirror-arrow[data-reveal="' + cue + '"] path');
    if (arrow) draw(timeline, arrow);
    const line = slide.querySelector(':is(.mirror-now, .mirror-claim)[data-reveal="' + cue + '"]');
    timeline.from(line, { x: cue < 4 ? 26 : 0, y: cue < 4 ? 0 : 16, opacity: 0, duration: .55, ease: 'power3.out' }, cue < 4 ? .18 : 0);
  },
  ending(timeline, slide, cue) {
    if (cue === 1) {
      draw(timeline, slide.querySelector('.future-link'));
      timeline.from(slide.querySelectorAll('.future-point'), { opacity: 0, duration: .35, stagger: .5 }, 0);
    } else {
      rise(timeline, slide.querySelector('.closing-copy'), 13);
    }
  },
};

function play(slide, build) {
  let timeline;
  const context = gsap.context(() => {
    timeline = gsap.timeline();
    build(timeline);
  }, slide);

  return {
    stop: () => context.revert(),
    finish: () => { timeline.progress(1); context.revert(); },
  };
}

export function createScenes(root) {
  const range = root.querySelector('.compare-input');
  const comparison = range.closest('.comparison');
  const defaultSplit = Number(range.defaultValue);
  const serverDays = root.querySelector('.server-days');
  const futurePoint = root.querySelector('.future-goal');
  let entrance;
  let reveal;
  let ambient;
  let orbit;
  let comparisonSweep;

  function setSplit(value) {
    range.value = Math.round(value);
    comparison.style.setProperty('--split', value + '%');
  }

  range.addEventListener('input', () => {
    comparisonSweep?.kill();
    setSplit(Number(range.value));
  });

  function animateComparison(timeline) {
    const split = { value: Number(range.value) };
    const sync = () => { setSplit(split.value); };
    comparisonSweep = timeline
      .to(split, { value: 100, duration: .25, ease: 'power1.in', onUpdate: sync })
      .to(split, { value: REVEALED_SPLIT, duration: 1.08, ease: 'power2.inOut', onUpdate: sync });
  }

  function startAmbient(slide) {
    if (slide.id !== 'server') return;
    ambient = gsap.context(() => {
      gsap.to(slide.querySelector('.server-box'), { '--spin': '328deg', duration: 28, repeat: -1, ease: 'none' });
      gsap.to(slide.querySelectorAll('.dust i'), {
        x: (index) => 27 + (index % 5) * 6,
        y: (index) => -24 - (index % 7) * 6,
        opacity: .61, duration: 4.8, stagger: .14, repeat: -1, yoyo: true, ease: 'sine.inOut',
      });
    }, slide);
  }

  function syncCue(slide, cue, motion) {
    if (slide.id === 'server-live') {
      orbit?.revert();
      orbit = undefined;
      if (motion && cue > 0) {
        orbit = gsap.context(() => {
          gsap.to(slide.querySelector('.orbit'), {
            '--orbit-spin': '360deg', duration: 12, ease: 'none', repeat: -1,
          });
        }, slide);
      }
    }
    if (slide.id === 'ending') futurePoint.toggleAttribute('data-blink', motion && cue === 1);
  }

  return {
    enter(slide, cue, { animate, motion }) {
      if (slide.id === 'dama') setSplit(cue === 0 ? defaultSplit : REVEALED_SPLIT);
      const build = entrances[slide.id];
      if (animate && build) entrance = play(slide, (timeline) => build(timeline, slide));
      if (motion) startAmbient(slide);
      syncCue(slide, cue, motion);
    },
    update(slide, cue, { animate, motion }) {
      if (entrance && slide.id !== 'dama') {
        entrance.finish();
        entrance = undefined;
      }
      reveal?.stop();
      reveal = undefined;
      serverDays.hidden = true;
      syncCue(slide, cue, motion);

      if (slide.id === 'dama') {
        if (animate) reveal = play(slide, animateComparison);
        else setSplit(cue === 0 ? defaultSplit : REVEALED_SPLIT);
      } else if (animate && cues[slide.id]) {
        reveal = play(slide, (timeline) => cues[slide.id](timeline, slide, cue));
      }
    },
    leave() {
      entrance?.stop();
      reveal?.stop();
      ambient?.revert();
      orbit?.revert();
      entrance = reveal = ambient = orbit = undefined;
      comparisonSweep = undefined;
      serverDays.hidden = true;
      futurePoint.removeAttribute('data-blink');
    },
  };
}
