export type RayTextMode = 'latin' | 'oldEnglish' | 'mixed';

export interface RayCorpus {
  /** Longer sentences reserved for the lighter first large diagonal ray */
  primaryRayLines: string[];
  /** Shorter fragments for the fainter surrounding rays */
  secondaryRayWords: string[];
}

export const LATIN_FRAGMENTS: RayCorpus = {
  primaryRayLines: [
    'LUX IN TENEBRIS LUCET ET SILENTIUM ILLUMINAT',
    'SAPIENTIA AEDIFICAVIT SIBI DOMUM IN QUIETE',
    'EX ORIENTE LUX PER MENSURAM ET RATIONEM',
    'MENS AGITAT MOLEM SUB CAELO SERENO',
    'IN SILENTIO VERITAS ET FORMA PERMANET',
    'AETERNA CLARA LUX MANUM FIRMAT',
  ],
  secondaryRayWords: [
    'EX ORIENTE LUX',
    'RATIO ET LUMEN',
    'SAPIENTIA',
    'IN SILENTIO',
    'MENS SERENA',
    'CLARA LUX',
    'ORDO ET ARS',
    'VERITAS',
  ],
};

export const OLD_ENGLISH_FRAGMENTS: RayCorpus = {
  primaryRayLines: [
    'LEOHT SCINEÐ ON ÞYSTRUM MID STILLE MIHTE',
    'FROM QUIET DAWN THE WATCHFUL MIND AWAKENS',
    'BY MEASURED LIGHT THE CRAFTED FORM ENDURES',
    'WISDŌM WEALDEÐ ÞÆS UNGESEWENAN WEORCES',
    'STILL RADIANCE GUIDES THE STEADY HAND',
    'SOFT MORNING LIGHT CALLS FORTH THE SPEAR',
  ],
  secondaryRayWords: [
    'STILLE LEOHT',
    'WATCHFUL MIND',
    'WISDŌM',
    'QUIET DAWN',
    'STEADY HAND',
    'CLEAR FORM',
    'MEASURED LIGHT',
    'ENDURING CRAFT',
  ],
};

export const MIXED_FRAGMENTS: RayCorpus = {
  primaryRayLines: [
    'LUX IN TENEBRIS LUCET — FROM QUIET DAWN',
    'BY MEASURED LIGHT THE CRAFTED FORM ENDURES',
    'SAPIENTIA AEDIFICAVIT SIBI DOMUM IN QUIETE',
    'LEOHT SCINEÐ ON ÞYSTRUM — RATIO ET LUMEN',
    'STILL RADIANCE GUIDES THE STEADY HAND',
    'EX ORIENTE LUX — IN SILENTIO VERITAS',
  ],
  secondaryRayWords: [
    'EX ORIENTE LUX',
    'STILLE LEOHT',
    'SAPIENTIA',
    'QUIET DAWN',
    'RATIO ET LUMEN',
    'WISDŌM',
    'CLARA LUX',
    'CLEAR FORM',
  ],
};

export function getRayFragments(mode: RayTextMode): RayCorpus {
  switch (mode) {
    case 'oldEnglish':
      return OLD_ENGLISH_FRAGMENTS;
    case 'mixed':
      return MIXED_FRAGMENTS;
    case 'latin':
    default:
      return LATIN_FRAGMENTS;
  }
}
