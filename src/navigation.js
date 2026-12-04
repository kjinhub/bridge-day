export function movePresentation({ slide, cue }, direction, revealCounts) {
  if (direction === 1 && cue === revealCounts[slide] && slide < revealCounts.length - 1) {
    return { slide: slide + 1, cue: 0 };
  }

  if (direction === -1 && cue === 0 && slide > 0) {
    return { slide: slide - 1, cue: revealCounts[slide - 1] };
  }

  return { slide, cue: Math.max(0, Math.min(cue + direction, revealCounts[slide])) };
}
