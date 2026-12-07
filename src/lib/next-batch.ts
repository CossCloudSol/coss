import type { CatalogCourse, SearchIndex } from '@/lib/course-search';

/** Cached shape: each course keeps its upcoming batch dates so the next one can be picked when read. */
export type CachedCourse = CatalogCourse & { batchDates: string[] };
export type CachedIndex = Omit<SearchIndex, 'courses'> & { courses: CachedCourse[] };

/** Start of today in India (00:00 IST), as a UTC instant. */
export function todayStartIST(now: Date = new Date()): number {
  const ist = 5.5 * 60 * 60 * 1000;
  const d = new Date(now.getTime() + ist);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - ist;
}

/**
 * The course catalogue cache can be a day old (older when nothing has read it), so each course's
 * "next batch" is picked when the catalogue is read: the first cached batch date from today (IST)
 * on, else null ("Ask for the next batch date"). A batch that has already started is never shown;
 * the next one takes its place. batchDates is dropped, so the public index keeps its shape.
 */
export function withCurrentBatches(index: CachedIndex, now: Date = new Date()): SearchIndex {
  const today = todayStartIST(now);
  return {
    ...index,
    courses: index.courses.map(({ batchDates, ...c }) => ({
      ...c,
      nextBatch: (batchDates ?? []).find((iso) => new Date(iso).getTime() >= today) ?? null,
    })),
  };
}
