import assert from 'node:assert/strict';
import test from 'node:test';
import { movePresentation } from '../src/navigation.js';

const revealCounts = [1, 0, 4, 2];

test('next reveals a cue before advancing to the next slide', () => {
  assert.deepEqual(movePresentation({ slide: 0, cue: 0 }, 1, revealCounts), { slide: 0, cue: 1 });
  assert.deepEqual(movePresentation({ slide: 0, cue: 1 }, 1, revealCounts), { slide: 1, cue: 0 });
});

test('previous reverses cues and restores the previous slide at its final cue', () => {
  assert.deepEqual(movePresentation({ slide: 3, cue: 2 }, -1, revealCounts), { slide: 3, cue: 1 });
  assert.deepEqual(movePresentation({ slide: 3, cue: 0 }, -1, revealCounts), { slide: 2, cue: 4 });
});

test('navigation stops at both ends and advances past a slide with no cues', () => {
  assert.deepEqual(movePresentation({ slide: 0, cue: 0 }, -1, revealCounts), { slide: 0, cue: 0 });
  assert.deepEqual(movePresentation({ slide: 1, cue: 0 }, 1, revealCounts), { slide: 2, cue: 0 });
  assert.deepEqual(movePresentation({ slide: 3, cue: 2 }, 1, revealCounts), { slide: 3, cue: 2 });
});
