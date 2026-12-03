export interface WaveState {
  active: boolean;
  radius: number;
}

export interface HeroAnimationRefs {
  sun: HTMLDivElement | null;
  athena: HTMLDivElement | null;
  spear: SVGRectElement | null;
}

export function waveReachedSpear(
  currentRadius: number,
  waveOriginX: number,
  waveOriginY: number,
  spearX: number,
  spearY: number
): boolean {
  const dx = spearX - waveOriginX;
  const dy = spearY - waveOriginY;
  const distance = Math.sqrt(dx * dx + dy * dy);
  return currentRadius >= distance;
}
