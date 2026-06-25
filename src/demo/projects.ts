export type ProjectStatus =
  | 'Planning'
  | 'In Progress'
  | 'On Hold'
  | 'Completed';

export interface Project {
  id: string;
  name: string;
  sector: string;
  region: string;
  /** Total capital cost in whole US dollars. */
  cost: number;
  status: ProjectStatus;
}

const SECTORS = [
  'Transport',
  'Energy',
  'Water',
  'Housing',
  'Healthcare',
  'Education',
  'Digital',
] as const;

const REGIONS = ['North', 'South', 'East', 'West', 'Central'] as const;

const STATUSES: ProjectStatus[] = [
  'Planning',
  'In Progress',
  'On Hold',
  'Completed',
];

const PROJECT_NOUNS = [
  'Bridge',
  'Corridor',
  'Grid Upgrade',
  'Reservoir',
  'Housing Block',
  'Clinic',
  'Campus',
  'Data Centre',
  'Interchange',
  'Pipeline',
  'Substation',
  'Greenway',
];

const PLACE_NAMES = [
  'Ashford',
  'Bramble',
  'Cedar',
  'Dunmore',
  'Elmwood',
  'Fenwick',
  'Granby',
  'Holloway',
  'Ironside',
  'Juniper',
  'Kingsley',
  'Larkfield',
  'Marsden',
  'Northgate',
  'Oakvale',
  'Pinehurst',
];

/**
 * Small deterministic PRNG (mulberry32) so the demo dataset is identical
 * on every load — stable for screenshots, tests, and review.
 */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rand: () => number, items: readonly T[]): T {
  // Indexed access is checked (noUncheckedIndexedAccess); guard the bounds.
  const index = Math.floor(rand() * items.length);
  const value = items[index];
  if (value === undefined) throw new Error('pick: empty list');
  return value;
}

function generateProjects(count: number): Project[] {
  const rand = mulberry32(20260624);
  const projects: Project[] = [];
  for (let i = 0; i < count; i += 1) {
    const place = pick(rand, PLACE_NAMES);
    const noun = pick(rand, PROJECT_NOUNS);
    projects.push({
      id: `PRJ-${String(i + 1).padStart(3, '0')}`,
      name: `${place} ${noun}`,
      sector: pick(rand, SECTORS),
      region: pick(rand, REGIONS),
      // $0.5M – $250M, rounded to the nearest $10k.
      cost: Math.round((rand() * 249_500_000 + 500_000) / 10_000) * 10_000,
      status: pick(rand, STATUSES),
    });
  }
  return projects;
}

export const projects: Project[] = generateProjects(100);
