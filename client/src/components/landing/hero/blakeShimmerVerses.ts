export type VerseCycleMode = 'sequential' | 'shuffle';

export interface BlakeVerseEntry {
  /** 2–4 joined lines (~115–195 chars) for tablet & desktop arcs */
  full: string;
  /** 1–2 concise lines (~55–95 chars) for narrow mobile arcs */
  compact: string;
}

export const BLAKE_VERSE_ENTRIES: BlakeVerseEntry[] = [
  {
    full: 'TO SEE A WORLD IN A GRAIN OF SAND  ·  AND A HEAVEN IN A WILD FLOWER  ·  HOLD INFINITY IN THE PALM OF YOUR HAND  ·  AND ETERNITY IN AN HOUR',
    compact: 'HOLD INFINITY IN THE PALM OF YOUR HAND  ·  AND ETERNITY IN AN HOUR',
  },
  {
    full: 'HE WHO BINDS TO HIMSELF A JOY  ·  DOES THE WINGED LIFE DESTROY  ·  BUT HE WHO KISSES THE JOY AS IT FLIES  ·  LIVES IN ETERNITY’S SUN RISE',
    compact: 'HE WHO KISSES THE JOY AS IT FLIES  ·  LIVES IN ETERNITY’S SUN RISE',
  },
  {
    full: 'BRING ME MY BOW OF BURNING GOLD  ·  BRING ME MY ARROWS OF DESIRE  ·  BRING ME MY SPEAR: O CLOUDS UNFOLD  ·  BRING ME MY CHARIOT OF FIRE',
    compact: 'BRING ME MY SPEAR: O CLOUDS UNFOLD  ·  BRING ME MY CHARIOT OF FIRE',
  },
  {
    full: 'O HOLY VIRGIN, CLAD IN PUREST WHITE  ·  UNLOCK HEAV’N’S GOLDEN GATES AND ISSUE FORTH  ·  AWAKE THE DAWN THAT SLEEPS IN HEAVEN  ·  LET LIGHT RISE FROM THE CHAMBERS OF THE EAST',
    compact: 'AWAKE THE DAWN THAT SLEEPS IN HEAVEN  ·  LET LIGHT RISE FROM THE EAST',
  },
  {
    full: 'IF THE DOORS OF PERCEPTION WERE CLEANSED  ·  EVERY THING WOULD APPEAR TO MAN AS IT IS, INFINITE  ·  ONE THOUGHT FILLS IMMENSITY',
    compact: 'IF THE DOORS OF PERCEPTION WERE CLEANSED  ·  ALL WOULD APPEAR INFINITE',
  },
  {
    full: 'THE HOURS OF FOLLY ARE MEASUR’D BY THE CLOCK  ·  BUT OF WISDOM, NO CLOCK CAN MEASURE  ·  ETERNITY IS IN LOVE WITH THE PRODUCTIONS OF TIME',
    compact: 'OF WISDOM, NO CLOCK CAN MEASURE  ·  ETERNITY LOVES THE PRODUCTIONS OF TIME',
  },
  {
    full: 'THOU FAIR-HAIR’D ANGEL OF THE EVENING  ·  NOW, WHILST THE SUN RESTS ON THE MOUNTAINS  ·  LIGHT THY BRIGHT TORCH OF LOVE  ·  PUT ON THY RADIANT CROWN',
    compact: 'WHILST THE SUN RESTS ON THE MOUNTAINS  ·  LIGHT THY BRIGHT TORCH OF LOVE',
  },
  {
    full: 'HEAR THE VOICE OF THE BARD  ·  WHO PRESENT, PAST, AND FUTURE SEES  ·  WHOSE EARS HAVE HEARD THE HOLY WORD  ·  THAT WALK’D AMONG THE ANCIENT TREES',
    compact: 'HEAR THE VOICE OF THE BARD  ·  WHO PRESENT, PAST, AND FUTURE SEES',
  },
  {
    full: 'THE SUN DESCENDING IN THE WEST  ·  THE EVENING STAR DOES SHINE  ·  THE BIRDS ARE SILENT IN THEIR NEST  ·  AND I MUST SEEK FOR MINE',
    compact: 'THE SUN DESCENDING IN THE WEST  ·  THE EVENING STAR DOES SHINE',
  },
  {
    full: 'THE CISTERN CONTAINS: THE FOUNTAIN OVERFLOWS  ·  JOY AND WOE ARE WOVEN FINE  ·  A CLOTHING FOR THE SOUL DIVINE  ·  EXUBERANCE IS BEAUTY',
    compact: 'THE CISTERN CONTAINS: THE FOUNTAIN OVERFLOWS  ·  EXUBERANCE IS BEAUTY',
  },
];

/** Flat default array of desktop-length passages for simple override compatibility */
export const BLAKE_SHIMMER_VERSES: string[] = BLAKE_VERSE_ENTRIES.map((v) => v.full);

/**
 * Returns a formatted Blake passage for a given index and viewport tier.
 * If customVerses is provided and non-empty, pulls from that array instead.
 */
export function getBlakeVerse(
  index: number,
  isCompactViewport: boolean,
  customVerses?: string[]
): string {
  if (customVerses && customVerses.length > 0) {
    const safeIdx = ((index % customVerses.length) + customVerses.length) % customVerses.length;
    return customVerses[safeIdx].toUpperCase();
  }

  const total = BLAKE_VERSE_ENTRIES.length;
  const safeIdx = ((index % total) + total) % total;
  const entry = BLAKE_VERSE_ENTRIES[safeIdx];
  return isCompactViewport ? entry.compact : entry.full;
}

/**
 * Computes the next verse index without immediate back-to-back repeats in shuffle mode.
 */
export function getNextVerseIndex(
  currentIndex: number,
  total: number,
  mode: VerseCycleMode
): number {
  if (total <= 1) return 0;
  if (mode === 'sequential') {
    return (currentIndex + 1) % total;
  }

  let candidate = Math.floor(Math.random() * total);
  if (candidate === currentIndex) {
    candidate = (candidate + 1 + Math.floor(Math.random() * (total - 1))) % total;
  }
  return candidate;
}
