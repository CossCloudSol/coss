/** Homepage "Upcoming batches" band: which tab a batch belongs to, and which batches to show. */

/** Which tab a batch belongs to: Online by mode, else its branch by centre name. */
export function batchBranch(b: { mode: string; centre: string | null }): 'Online' | 'Dilsukhnagar' | 'Ameerpet' | 'Other' {
  if (/online/i.test(b.mode)) return 'Online';
  const centre = (b.centre ?? '').toLowerCase();
  if (centre.includes('dilsukhnagar')) return 'Dilsukhnagar';
  if (centre.includes('ameerpet')) return 'Ameerpet';
  return 'Other';
}

const BATCH_TABS = ['Dilsukhnagar', 'Ameerpet', 'Online'] as const;
const PER_TAB = 4;

/**
 * Upcoming batches for the band: up to four per tab (Dilsukhnagar, Ameerpet, Online), one per
 * course within a tab, featured batches first and then the earliest others, so a branch with no
 * featured batch is not left empty. The list is interleaved branch by branch, so the first four
 * cards (all the "All" tab shows) mix branches and Live Online instead of four from one branch.
 */
export function pickBatches<B extends { courseId: string; mode: string; centre: string | null; featured: boolean; startDate: Date }>(all: B[]): B[] {
  const sorted = [...all].sort((a, b) => Number(b.featured) - Number(a.featured) || a.startDate.getTime() - b.startDate.getTime());
  const perTab = BATCH_TABS.map((tab) => {
    const seen = new Set<string>();
    return sorted
      .filter((b) => batchBranch(b) === tab && (seen.has(b.courseId) ? false : (seen.add(b.courseId), true)))
      .slice(0, PER_TAB)
      .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
  });
  const out: B[] = [];
  for (let i = 0; i < PER_TAB; i++) for (const list of perTab) if (list[i]) out.push(list[i]);
  return out;
}
