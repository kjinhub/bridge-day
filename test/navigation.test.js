import assert from 'node:assert/strict';
import test from 'node:test';
import { chapterProgress, movePresentation, transitionFor } from '../src/navigation.js';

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

test('cut takes precedence over the camera when the destination is the dropout slide', () => {
  assert.deepEqual(transitionFor({ place: 'intro' }, { place: 'learn', enter: 'cut' }), { kind: 'cut', duration: 0 });
  assert.deepEqual(transitionFor({ place: 'learn' }, { place: 'learn', enter: 'cut' }), { kind: 'cut', duration: 0 });
});

test('the camera travels between places even when the destination has a slide entrance', () => {
  assert.deepEqual(transitionFor({ place: 'experience' }, { place: 'imitate' }), { kind: 'camera', duration: 1200 });
  assert.deepEqual(transitionFor({ place: 'create' }, { place: 'experience', enter: 'slide-up' }), { kind: 'camera', duration: 1200 });
  assert.deepEqual(transitionFor({ place: 'summit' }, { place: 'overview' }), { kind: 'camera', duration: 1800 });
});

test('the camera stays still within a place and uses the destination entrance', () => {
  assert.deepEqual(transitionFor({ place: 'intro' }, { place: 'intro' }), { kind: 'fade', duration: 0 });
  assert.deepEqual(transitionFor({ place: 'imitate' }, { place: 'imitate', enter: 'slide' }), { kind: 'slide', duration: 0 });
  assert.deepEqual(transitionFor({ place: 'experience' }, { place: 'experience', enter: 'slide-up' }), { kind: 'slide-up', duration: 0 });
});

test('progress follows the narrative chapter even when it revisits an earlier place', () => {
  assert.deepEqual(chapterProgress('intro'), ['off', 'off', 'off', 'off']);
  assert.deepEqual(chapterProgress('imitate'), ['past', 'current', 'off', 'off']);
  assert.deepEqual(chapterProgress('experience'), ['past', 'past', 'past', 'current']);
  assert.deepEqual(chapterProgress('outro'), ['complete', 'complete', 'complete', 'complete']);
});
