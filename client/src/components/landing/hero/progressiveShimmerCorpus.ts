export type ShimmerLanguageMode = 'latin' | 'oldEnglish' | 'mixed';
export type VerseCycleMode = 'sequential' | 'shuffle';

export const PASSAGE_SEPARATOR = '  ·  ';

export interface ProgressiveShimmerPassage {
  /** 2–3 anchor words centered at 45° right as the wave leaves the sun */
  tier1Core: string;
  /** Short flanking phrases revealed in early expansion */
  tier2Left: string;
  tier2Right: string;
  /** Longer clauses revealed across mid-page */
  tier3Left: string;
  tier3Right: string;
  /** Outer horizon clauses revealed approaching Athena's spear (desktop/tablet) */
  tier4Left: string;
  tier4Right: string;
}

export const LATIN_PROGRESSIVE_PASSAGES: ProgressiveShimmerPassage[] = [
  {
    tier1Core: 'EX ORIENTE LUX',
    tier2Left: 'IN SILENTIO',
    tier2Right: 'RATIO ET LUMEN',
    tier3Left: 'SAPIENTIA MANET',
    tier3Right: 'MENS AGITAT MOLEM',
    tier4Left: 'SUB CAELO SERENO',
    tier4Right: 'ET FORMA PERMANET',
  },
  {
    tier1Core: 'LUX IN TENEBRIS',
    tier2Left: 'CLARA AURORA',
    tier2Right: 'QUIETE LUCET',
    tier3Left: 'VERITAS PERMANET',
    tier3Right: 'PER MENSURAM ET ARTEM',
    tier4Left: 'AB INITIO DIEI',
    tier4Right: 'USQUE AD HASTAM',
  },
  {
    tier1Core: 'SAPIENTIA VIGILAT',
    tier2Left: 'DOMUM AEDIFICAT',
    tier2Right: 'IN PACE ALTA',
    tier3Left: 'MANUS FIRMA TENET',
    tier3Right: 'ORDINEM ET LUCEM',
    tier4Left: 'PER SAECULA QUIETA',
    tier4Right: 'ET SPLENDOR DUCIT',
  },
  {
    tier1Core: 'MENS SERENA',
    tier2Left: 'MODUS IN REBUS',
    tier2Right: 'CLARUM CONSILIUM',
    tier3Left: 'NON VI SED RATIONE',
    tier3Right: 'AURORA RESURGIT',
    tier4Left: 'EX FONTE LUCIS',
    tier4Right: 'IN PERPETUUM MANET',
  },
  {
    tier1Core: 'AETERNA LUX',
    tier2Left: 'IGNIS LENIS',
    tier2Right: 'CAELUM APERIT',
    tier3Left: 'SOLIS RADII CADUNT',
    tier3Right: 'AD TERRAM TACITAM',
    tier4Left: 'IN PRINCIPIO DIEI',
    tier4Right: 'VIRTUS EXPERGISCITUR',
  },
  {
    tier1Core: 'ORDO ET ARS',
    tier2Left: 'PULCHRITUDO VERI',
    tier2Right: 'STILLAT LUMEN',
    tier3Left: 'IN QUIETE CRESCIT',
    tier3Right: 'VIS MENTIS CLARAE',
    tier4Left: 'PER AMPLUM CAELUM',
    tier4Right: 'AD FINEM LUCIDUM',
  },
];

export const OLD_ENGLISH_PROGRESSIVE_PASSAGES: ProgressiveShimmerPassage[] = [
  {
    tier1Core: 'HOLD INFINITY',
    tier2Left: 'WORLD IN SAND',
    tier2Right: 'ETERNITY IN AN HOUR',
    tier3Left: 'HEAVEN IN A WILD FLOWER',
    tier3Right: 'IN THE PALM OF YOUR HAND',
    tier4Left: 'LEOHT SCINEÐ ON ÞYSTRUM',
    tier4Right: 'BY QUIET DAWN REVEAL’D',
  },
  {
    tier1Core: 'ETERNITY’S SUN RISE',
    tier2Left: 'KISS THE JOY',
    tier2Right: 'AS LIGHTLY IT FLIES',
    tier3Left: 'STILLE LEOHT AWAKENS',
    tier3Right: 'THE WINGED LIFE UNBOUND',
    tier4Left: 'FROM DÆGRĒD’S GOLDEN GATE',
    tier4Right: 'THE WATCHFUL SPIRIT LIVES',
  },
  {
    tier1Core: 'O CLOUDS UNFOLD',
    tier2Left: 'BOW OF GOLD',
    tier2Right: 'BRING ME MY SPEAR',
    tier3Left: 'ARROWS OF CLEAR DESIRE',
    tier3Right: 'MY CHARIOT OF FIRE',
    tier4Left: 'WISDŌM WEALDEÐ ÞÆS WEORCES',
    tier4Right: 'TILL LIGHT STRIKES EARTH',
  },
  {
    tier1Core: 'ALL IS INFINITE',
    tier2Left: 'DOORS CLEANSED',
    tier2Right: 'ONE THOUGHT FILLS SPACE',
    tier3Left: 'EVERY THING APPEARS CLEAR',
    tier3Right: 'TO THE STEADY MIND',
    tier4Left: 'MID STILLE MIHTE SHINES',
    tier4Right: 'ACROSS THE MEASURED HOUR',
  },
  {
    tier1Core: 'NO CLOCK MEASURES',
    tier2Left: 'STILL WISDŌM',
    tier2Right: 'PRODUCTIONS OF TIME',
    tier3Left: 'ETERNITY LOVES THE CRAFT',
    tier3Right: 'OF THE WATCHFUL HAND',
    tier4Left: 'BY MORNING’S SOFT RADIANCE',
    tier4Right: 'THE FORMED LINE ENDURES',
  },
  {
    tier1Core: 'THE HOLY WORD',
    tier2Left: 'VOICE OF BARD',
    tier2Right: 'PAST AND FUTURE SEES',
    tier3Left: 'WALK’D AMONG ANCIENT TREES',
    tier3Right: 'CALLING THE LAPSED SOUL',
    tier4Left: 'SOON RISES THE NEW DAWN',
    tier4Right: 'OVER THE SILENT FIELD',
  },
];

export const MIXED_PROGRESSIVE_PASSAGES: ProgressiveShimmerPassage[] = [
  {
    tier1Core: 'EX ORIENTE LUX',
    tier2Left: 'HOLD INFINITY',
    tier2Right: 'ETERNITY IN AN HOUR',
    tier3Left: 'SAPIENTIA IN QUIETE',
    tier3Right: 'WORLD IN A GRAIN OF SAND',
    tier4Left: 'LEOHT SCINEÐ ON ÞYSTRUM',
    tier4Right: 'SUB CAELO SERENO MANET',
  },
  {
    tier1Core: 'IN SILENTIO VERITAS',
    tier2Left: 'CLOUDS UNFOLD',
    tier2Right: 'BRING ME MY SPEAR',
    tier3Left: 'RATIO ET LUMEN DUCIT',
    tier3Right: 'BOW OF BURNING GOLD',
    tier4Left: 'FROM QUIET DAWN AWAKENS',
    tier4Right: 'ET FORMA PERMANET',
  },
  {
    tier1Core: 'SAPIENTIA VIGILAT',
    tier2Left: 'NO CLOCK MEASURES',
    tier2Right: 'MENS AGITAT MOLEM',
    tier3Left: 'WISDŌM GUIDES THE HAND',
    tier3Right: 'ETERNITY LOVES TIME',
    tier4Left: 'PER MENSURAM ET ARTEM',
    tier4Right: 'THE CRAFTED FORM ENDURES',
  },
  {
    tier1Core: 'LUX IN TENEBRIS',
    tier2Left: 'DOORS CLEANSED',
    tier2Right: 'ALL APPEARS INFINITE',
    tier3Left: 'MENS SERENA VIDET',
    tier3Right: 'ONE THOUGHT FILLS SPACE',
    tier4Left: 'STILLE RADIANCE DRIFTS',
    tier4Right: 'AETERNA CLARA LUX',
  },
  {
    tier1Core: 'AETERNA AURORA',
    tier2Left: 'KISS THE JOY',
    tier2Right: 'ETERNITY’S SUN RISE',
    tier3Left: 'ORDO ET ARS FLORET',
    tier3Right: 'THE WINGED LIFE FLIES',
    tier4Left: 'AB INITIO DIEI LUCET',
    tier4Right: 'OVER THE WATCHFUL EARTH',
  },
  {
    tier1Core: 'RATIO ET LUMEN',
    tier2Left: 'THE HOLY WORD',
    tier2Right: 'PAST AND FUTURE SEES',
    tier3Left: 'IN PACE ALTA MANET',
    tier3Right: 'AMONG THE ANCIENT TREES',
    tier4Left: 'EX FONTE LUCIS RISES',
    tier4Right: 'SOFT LIGHT TO THE SPEAR',
  },
];

export function getProgressivePassages(
  mode: ShimmerLanguageMode
): ProgressiveShimmerPassage[] {
  switch (mode) {
    case 'oldEnglish':
      return OLD_ENGLISH_PROGRESSIVE_PASSAGES;
    case 'mixed':
      return MIXED_PROGRESSIVE_PASSAGES;
    case 'latin':
    default:
      return LATIN_PROGRESSIVE_PASSAGES;
  }
}

export function getProgressivePassage(
  mode: ShimmerLanguageMode,
  index: number,
  customPassages?: ProgressiveShimmerPassage[]
): ProgressiveShimmerPassage {
  const list =
    customPassages && customPassages.length > 0
      ? customPassages
      : getProgressivePassages(mode);
  const safeIdx = ((index % list.length) + list.length) % list.length;
  return list[safeIdx];
}

export function getNextPassageIndex(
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

/** Joins Tiers 1–3 cleanly for calm prefers-reduced-motion static arcs */
export function formatStaticMidPassage(passage: ProgressiveShimmerPassage): string {
  return [
    passage.tier3Left,
    passage.tier2Left,
    passage.tier1Core,
    passage.tier2Right,
    passage.tier3Right,
  ]
    .filter(Boolean)
    .join(PASSAGE_SEPARATOR);
}
