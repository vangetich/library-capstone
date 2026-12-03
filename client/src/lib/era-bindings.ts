export interface EraBinding {
  bg: string;
  label: string;
}

const ERA_BINDINGS: Record<string, EraBinding> = {
  'Ancient World': { bg: '#3F4D3A', label: 'Attic Olive' },
  Hellenic: { bg: '#3F4D3A', label: 'Loeb Green' },
  Roman: { bg: '#8F3432', label: 'Loeb Crimson' },
  'Late Antiquity': { bg: '#8C6239', label: 'Ochre Buckram' },
  Medieval: { bg: '#5B4636', label: 'Vellum Umber' },
  '19th Century': { bg: '#2C3E50', label: 'Oxford Navy' },
  '20th Century': { bg: '#4A5D4E', label: 'Sage Linen' },
};

export function resolveEraBinding(era?: string | null): EraBinding {
  if (!era) return { bg: 'var(--ink-secondary)', label: 'Standard' };
  return ERA_BINDINGS[era] || { bg: 'var(--accent-olive)', label: era };
}
