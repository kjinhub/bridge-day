export function movePresentation({ slide, cue }, direction, revealCounts) {
  if (direction === 1 && cue === revealCounts[slide] && slide < revealCounts.length - 1) {
    return { slide: slide + 1, cue: 0 };
  }

  if (direction === -1 && cue === 0 && slide > 0) {
    return { slide: slide - 1, cue: revealCounts[slide - 1] };
  }

  return { slide, cue: Math.max(0, Math.min(cue + direction, revealCounts[slide])) };
}

export function transitionFor(from, to) {
  if (to.enter === 'cut') return { kind: 'cut', duration: 0 };
  if (from.place !== to.place) return { kind: 'camera', duration: to.place === 'overview' ? 1800 : 1200 };
  return { kind: to.enter || 'fade', duration: 0 };
}

const chapters = ['learn', 'imitate', 'create', 'experience'];

export function chapterProgress(chapter) {
  if (chapter === 'outro') return chapters.map(() => 'complete');

  const current = chapters.indexOf(chapter);
  return chapters.map((_, index) => {
    if (index === current) return 'current';
    return index < current ? 'past' : 'off';
  });
}
