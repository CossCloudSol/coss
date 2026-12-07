// Run with: npm test
// Homepage batch band (src/lib/home-batches.ts) and the catalogue's "next batch" (src/lib/next-batch.ts):
// a course card never shows a batch date that has passed, and the band's first four cards mix branches.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { batchBranch, pickBatches } from '../../src/lib/home-batches.ts';
import { withCurrentBatches, todayStartIST } from '../../src/lib/next-batch.ts';

const at = (s) => new Date(s);

test('next batch skips dates already past in IST and falls back to the next one', () => {
  // 7 Dec 00:30 IST = 6 Dec 19:00 UTC: a 6 Dec batch has passed, 7 Dec is today and still shown.
  const now = at('2026-12-06T19:00:00Z');
  const index = {
    categories: [],
    courses: [
      { slug: 'a', nextBatch: '2026-12-03T04:30:00Z', batchDates: ['2026-12-03T04:30:00Z', '2026-12-10T04:30:00Z'] },
      { slug: 'b', nextBatch: '2026-12-06T04:30:00Z', batchDates: ['2026-12-06T04:30:00Z', '2026-12-07T03:30:00Z'] },
      { slug: 'c', nextBatch: '2026-12-02T04:30:00Z', batchDates: ['2026-12-02T04:30:00Z'] },
      { slug: 'd', nextBatch: null, batchDates: [] },
    ],
  };
  const out = withCurrentBatches(index, now);
  assert.deepEqual(out.courses.map((c) => c.nextBatch), ['2026-12-10T04:30:00Z', '2026-12-07T03:30:00Z', null, null]);
  for (const c of out.courses) assert.ok(!('batchDates' in c), 'batchDates must not reach the public index');
});

test('today starts at midnight IST', () => {
  assert.equal(new Date(todayStartIST(at('2026-12-07T08:50:00Z'))).toISOString(), '2026-12-06T18:30:00.000Z');
});

test('batchBranch reads mode first, then the centre name', () => {
  assert.equal(batchBranch({ mode: 'Online', centre: 'Dilsukhnagar' }), 'Online');
  assert.equal(batchBranch({ mode: 'Classroom', centre: 'Dilsukhnagar' }), 'Dilsukhnagar');
  assert.equal(batchBranch({ mode: 'Classroom', centre: 'Ameerpet Branch' }), 'Ameerpet');
  assert.equal(batchBranch({ mode: 'Classroom', centre: null }), 'Other');
});

const b = (courseId, centre, day, featured = false, mode = 'Classroom') => ({
  id: `${courseId}-${centre}-${day}`, courseId, centre, mode, featured, startDate: at(`2026-12-${String(day).padStart(2, '0')}T04:30:00Z`),
});

test('first four cards mix branches and Live Online, not four from one branch', () => {
  const all = [
    b('aws', 'Dilsukhnagar', 7, true), b('ds', 'Dilsukhnagar', 7, true), b('py', 'Dilsukhnagar', 7, true), b('mc', 'Dilsukhnagar', 8, true),
    b('aws', 'Ameerpet', 9), b('java', 'Ameerpet', 10),
    b('ai', null, 11, false, 'Online'),
  ];
  const picked = pickBatches(all);
  const firstFour = picked.slice(0, 4).map(batchBranch);
  assert.deepEqual(firstFour, ['Dilsukhnagar', 'Ameerpet', 'Online', 'Dilsukhnagar']);
  assert.equal(picked.length, 7);
});

test('one card per course within a branch; featured first, up to four per branch', () => {
  const all = [
    b('aws', 'Dilsukhnagar', 7), b('aws', 'Dilsukhnagar', 14), b('ds', 'Dilsukhnagar', 20, true),
    b('py', 'Dilsukhnagar', 8), b('mc', 'Dilsukhnagar', 9), b('java', 'Dilsukhnagar', 10),
  ];
  const picked = pickBatches(all);
  assert.equal(picked.length, 4);
  assert.equal(new Set(picked.map((x) => x.courseId)).size, 4);
  assert.ok(picked.some((x) => x.courseId === 'ds'), 'a featured batch is kept even when later');
  assert.ok(!picked.some((x) => x.courseId === 'java'), 'the latest non-featured one drops out');
  // shown in date order within the branch
  const days = picked.map((x) => x.startDate.getTime());
  assert.deepEqual(days, [...days].sort((p, q) => p - q));
});
