import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Compass,
  Flame,
  KeyRound,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

export interface SlowPacingData {
  evaluatedAt: string;
  silentMode: true;
  brassAstrolabe: {
    orbitalRank: string;
    seededSessions: number;
    orbitingCount: number;
    readyForReviewCount: number;
    compoundedOrbits: number;
    compoundingBonusXp: number;
    nextMaturationHours: number | null;
    readyItems: Array<{
      bookId: string;
      bookTitle: string;
      callNumber: string | null;
      citation: string;
      maturedDays: number;
      inIdealWindow: boolean;
    }>;
    guardrailNote: string;
  };
  vellumKiln: {
    activeQuests: Array<{
      bookId: string;
      bookTitle: string;
      bookAuthor: string;
      category: string;
      callNumber: string | null;
      rawStageReached: number;
      effectiveStage: number;
      stageLabel: string;
      curingLockedUntilTomorrow: boolean;
      statusNote: string;
    }>;
    queuedCount: number;
    firedSeals: Array<{
      bookId: string;
      bookTitle: string;
      category: string;
      callNumber: string | null;
      firedAt: string;
    }>;
    firedCount: number;
    maxActiveQuests: number;
    guardrailNote: string;
  };
  quietLantern: {
    state: 'BRIGHT' | 'WARM' | 'PROTECTED' | 'DIMMING' | 'RESTING';
    stateLabel: string;
    standingTitle: string;
    distinctActiveWeeks: number;
    wicksEarned: number;
    wicksUsed: number;
    wicksHeld: number;
    maxWicks: number;
    todayPassiveXp: number;
    dailyPassiveXpCap: number;
    dailyCeilingReached: boolean;
    daysSinceLastActivity: number | null;
    guardrailNote: string;
  };
  commonplaceKeychain: {
    forgedKeys: Array<{
      keyCode: string;
      bookId: string;
      bookTitle: string;
      bookAuthor: string;
      category: string;
      pillar: string;
      callNumber: string | null;
      qualifyingNotes: number;
      distinctSessions: number;
      forgedAt: string;
    }>;
    inProgressKeys: Array<{
      bookId: string;
      bookTitle: string;
      pillar: string;
      qualifyingNotes: number;
      requiredNotes: number;
      distinctSessions: number;
      requiredSessions: number;
    }>;
    distinctPillars: string[];
    comparativeSeminarUnlocked: boolean;
    comparativePrompt: string | null;
    guardrailNote: string;
  };
}

interface QuietPacingStripProps {
  pacing?: SlowPacingData | null;
}

const LANTERN_STATE_TONE: Record<SlowPacingData['quietLantern']['state'], string> = {
  BRIGHT: 'border-[var(--accent-olive)] text-[var(--accent-olive)] bg-[var(--accent-olive)]/10',
  PROTECTED: 'border-[var(--accent-olive)] text-[var(--accent-olive)] bg-[var(--accent-olive)]/10',
  WARM: 'border-[var(--accent-ochre)] text-[var(--accent-ochre)] bg-[var(--accent-ochre)]/10',
  DIMMING: 'border-[var(--hairline-rule)] text-[var(--ink-secondary)] bg-surface/40',
  RESTING: 'border-[var(--hairline-rule)] text-[var(--ink-secondary)] bg-surface/40',
};

export const QuietPacingStrip: React.FC<QuietPacingStripProps> = ({ pacing }) => {
  if (!pacing) return null;

  const { brassAstrolabe, vellumKiln, quietLantern, commonplaceKeychain } = pacing;
  const dailyCapPct = Math.min(
    100,
    Math.round((quietLantern.todayPassiveXp / Math.max(1, quietLantern.dailyPassiveXpCap)) * 100)
  );

  return (
    <section className="athena-card p-6 md:p-8" aria-label="Quiet Rhythm & Slow-Pacing Ledger">
      <div className="flex flex-col justify-between gap-3 border-b border-[var(--hairline-rule)] pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
            QUIET RHYTHM ENGINE · SILENT BACKGROUND EVALUATION
          </p>
          <h2 className="mt-1.5 font-serif text-2xl font-normal text-[var(--ink-primary)]">
            Slow-Pacing Archival Mechanics
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[var(--ink-secondary)]">
            {quietLantern.distinctActiveWeeks > 0
              ? `Another calm week on the ledger: ${brassAstrolabe.seededSessions || quietLantern.distinctActiveWeeks} steady session${(brassAstrolabe.seededSessions || quietLantern.distinctActiveWeeks) === 1 ? '' : 's'}, unhurried pages, and quiet reflections maturing—your rhythm holds.`
              : 'Evaluated passively from your reading, marginalia, folios, and study bookings — zero popups, zero streak anxiety, rewarding consistency over speed.'}
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/55 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
          <ShieldCheck strokeWidth={1.35} className="h-3.5 w-3.5 text-[var(--accent-olive)]" />
          PULL-ONLY · ZERO SPAM
        </span>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* 01 / THE BRASS ASTROLABE */}
        <article className="flex flex-col justify-between border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/25 p-5">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--accent-olive)]">
                  <Compass strokeWidth={1.35} className="h-3.5 w-3.5" />
                  01 · THE BRASS ASTROLABE
                </p>
                <h3 className="mt-1 font-serif text-lg font-normal text-[var(--ink-primary)]">
                  {brassAstrolabe.orbitalRank}
                </h3>
              </div>
              <span className="tabular-mono border border-[var(--hairline-rule)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink-primary)]">
                {brassAstrolabe.compoundedOrbits} ORBITS (2×)
              </span>
            </div>

            <div className="grid grid-cols-3 divide-x divide-[var(--hairline-rule)] border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] text-center">
              <div className="p-2.5">
                <p className="tabular-mono font-serif text-xl text-[var(--ink-primary)]">
                  {brassAstrolabe.orbitingCount}
                </p>
                <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                  Orbiting (&lt;72h)
                </p>
              </div>
              <div className="p-2.5">
                <p className="tabular-mono font-serif text-xl text-[var(--accent-olive)]">
                  {brassAstrolabe.readyForReviewCount}
                </p>
                <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                  Ready (3–7d)
                </p>
              </div>
              <div className="p-2.5">
                <p className="tabular-mono font-serif text-xl text-[var(--ink-primary)]">
                  +{brassAstrolabe.compoundingBonusXp}
                </p>
                <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                  Orbit Credit
                </p>
              </div>
            </div>

            {brassAstrolabe.readyItems.length > 0 ? (
              <div className="space-y-1.5 pt-1">
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                  MATURED INSIGHTS READY FOR REVISIT
                </p>
                {brassAstrolabe.readyItems.map((item) => (
                  <Link
                    key={`${item.bookId}-${item.citation}`}
                    to={`/books/${item.bookId}`}
                    className="flex items-center justify-between gap-2 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-3 py-2 text-xs transition-colors hover:border-[var(--ink-primary)]"
                  >
                    <span className="truncate text-[var(--ink-primary)]">
                      {item.bookTitle}{' '}
                      <span className="font-mono text-[10px] text-[var(--ink-secondary)]">
                        · {item.citation}
                      </span>
                    </span>
                    <span className="tabular-mono shrink-0 font-mono text-[10px] text-[var(--accent-olive)]">
                      {item.maturedDays}d matured
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                {brassAstrolabe.nextMaturationHours !== null
                  ? `Your earliest seeded note matures in ~${brassAstrolabe.nextMaturationHours}h. Return after 72h to compound it into a rotated orbit.`
                  : 'Record a marginalia note in the Classic Library Session (/app) to seed your first slow orbit.'}
              </p>
            )}
          </div>

          <p className="mt-4 border-t border-[var(--hairline-rule)] pt-2.5 font-mono text-[10px] text-[var(--ink-secondary)]">
            Guardrail: {brassAstrolabe.guardrailNote}
          </p>
        </article>

        {/* 02 / THE VELLUM KILN */}
        <article className="flex flex-col justify-between border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/25 p-5">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--accent-ochre)]">
                  <Layers strokeWidth={1.35} className="h-3.5 w-3.5" />
                  02 · THE VELLUM KILN
                </p>
                <h3 className="mt-1 font-serif text-lg font-normal text-[var(--ink-primary)]">
                  Curing Quest Slots ({vellumKiln.activeQuests.length}/{vellumKiln.maxActiveQuests})
                </h3>
              </div>
              <span className="tabular-mono border border-[var(--hairline-rule)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink-primary)]">
                {vellumKiln.firedCount} KILN SEALS
              </span>
            </div>

            {vellumKiln.activeQuests.length === 0 ? (
              <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                No active curing quests yet. Bookmark or open a volume from the catalog to begin
                Stage 1 (First Encounter).
              </p>
            ) : (
              <div className="space-y-2.5">
                {vellumKiln.activeQuests.map((q) => (
                  <div
                    key={q.bookId}
                    className="border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to={`/books/${q.bookId}`}
                        className="truncate font-serif text-sm text-[var(--ink-primary)] hover:underline"
                      >
                        {q.bookTitle}
                      </Link>
                      <span className="tabular-mono shrink-0 font-mono text-[10px] text-[var(--accent-ochre)]">
                        {q.effectiveStage} / 3
                      </span>
                    </div>

                    {/* 3-Stage Curing Pips */}
                    <div className="mt-2 grid grid-cols-3 gap-1.5" aria-label={q.stageLabel}>
                      {[1, 2, 3].map((stage) => (
                        <div
                          key={stage}
                          className={`h-1.5 transition-colors ${
                            stage <= q.effectiveStage
                              ? 'bg-[var(--accent-olive)]'
                              : stage <= q.rawStageReached
                                ? 'bg-[var(--accent-ochre)]/50'
                                : 'bg-[var(--hairline-rule)]'
                          }`}
                        />
                      ))}
                    </div>

                    <p className="mt-1.5 text-[11px] leading-snug text-[var(--ink-secondary)]">
                      {q.statusNote}
                    </p>
                  </div>
                ))}
                {vellumKiln.queuedCount > 0 && (
                  <p className="font-mono text-[10px] text-[var(--ink-secondary)]">
                    +{vellumKiln.queuedCount} additional volume
                    {vellumKiln.queuedCount === 1 ? '' : 's'} resting quietly in queue.
                  </p>
                )}
              </div>
            )}
          </div>

          <p className="mt-4 border-t border-[var(--hairline-rule)] pt-2.5 font-mono text-[10px] text-[var(--ink-secondary)]">
            Guardrail: {vellumKiln.guardrailNote}
          </p>
        </article>

        {/* 03 / THE QUIET LANTERN */}
        <article className="flex flex-col justify-between border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/25 p-5">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--accent-olive)]">
                  <Flame strokeWidth={1.35} className="h-3.5 w-3.5" />
                  03 · THE QUIET LANTERN
                </p>
                <h3 className="mt-1 font-serif text-lg font-normal text-[var(--ink-primary)]">
                  {quietLantern.standingTitle}
                </h3>
              </div>
              <span
                className={`border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] ${LANTERN_STATE_TONE[quietLantern.state]}`}
              >
                {quietLantern.state}
              </span>
            </div>

            <p className="text-xs text-[var(--ink-secondary)]">{quietLantern.stateLabel}</p>

            <div className="grid grid-cols-2 divide-x divide-[var(--hairline-rule)] border border-[var(--hairline-rule)] bg-[var(--canvas-primary)]">
              <div className="p-3">
                <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                  ACTIVE WEEKS (12W)
                </p>
                <p className="tabular-mono mt-1 font-serif text-2xl text-[var(--ink-primary)]">
                  {quietLantern.distinctActiveWeeks}
                </p>
              </div>
              <div className="p-3">
                <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                  LANTERN WICKS HELD
                </p>
                <p className="tabular-mono mt-1 font-serif text-2xl text-[var(--ink-primary)]">
                  {quietLantern.wicksHeld}{' '}
                  <span className="font-mono text-xs text-[var(--ink-secondary)]">
                    / {quietLantern.maxWicks}
                  </span>
                </p>
              </div>
            </div>

            {/* Soft Daily Passive Ceiling Bar */}
            <div>
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                  TODAY&apos;S CALM CEILING
                </span>
                <span className="tabular-mono text-[var(--ink-primary)]">
                  {quietLantern.todayPassiveXp} / {quietLantern.dailyPassiveXpCap} XP
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full border border-[var(--hairline-rule)] bg-[var(--canvas-primary)]">
                <div
                  className={`h-full transition-all duration-300 ${
                    quietLantern.dailyCeilingReached
                      ? 'bg-[var(--accent-ochre)]'
                      : 'bg-[var(--accent-olive)]'
                  }`}
                  style={{ width: `${dailyCapPct}%` }}
                />
              </div>
            </div>
          </div>

          <p className="mt-4 border-t border-[var(--hairline-rule)] pt-2.5 font-mono text-[10px] text-[var(--ink-secondary)]">
            Guardrail: {quietLantern.guardrailNote}
          </p>
        </article>

        {/* 04 / THE COMMONPLACE KEYCHAIN */}
        <article className="flex flex-col justify-between border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/25 p-5">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--accent-ochre)]">
                  <KeyRound strokeWidth={1.35} className="h-3.5 w-3.5" />
                  04 · COMMONPLACE KEYCHAIN
                </p>
                <h3 className="mt-1 font-serif text-lg font-normal text-[var(--ink-primary)]">
                  {commonplaceKeychain.forgedKeys.length} Primary Text Key
                  {commonplaceKeychain.forgedKeys.length === 1 ? '' : 's'}
                </h3>
              </div>
              <span className="tabular-mono border border-[var(--hairline-rule)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink-primary)]">
                {commonplaceKeychain.distinctPillars.length} / 2 PILLARS
              </span>
            </div>

            {commonplaceKeychain.forgedKeys.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {commonplaceKeychain.forgedKeys.slice(0, 4).map((k) => (
                  <Link
                    key={k.keyCode}
                    to={`/books/${k.bookId}`}
                    title={`${k.bookTitle} (${k.pillar})`}
                    className="inline-flex items-center gap-1.5 border border-[var(--accent-olive)]/50 bg-[var(--canvas-primary)] px-2.5 py-1 font-mono text-[10px] text-[var(--ink-primary)] hover:border-[var(--ink-primary)]"
                  >
                    <KeyRound strokeWidth={1.35} className="h-3 w-3 text-[var(--accent-olive)]" />
                    <span>{k.keyCode}</span>
                  </Link>
                ))}
              </div>
            )}

            {commonplaceKeychain.comparativeSeminarUnlocked ? (
              <div className="border border-[var(--accent-olive)]/50 bg-[var(--accent-olive)]/10 p-3">
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[var(--accent-olive)]">
                  <Sparkles strokeWidth={1.5} className="h-3 w-3" />
                  CURATOR&apos;S COMPARATIVE SEMINAR UNLOCKED
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-primary)]">
                  Your forged keys span {commonplaceKeychain.distinctPillars.join(' & ')}. Open any
                  AI Study Drawer or Librarian AI Studio to run your cross-pillar seminar.
                </p>
                <Link
                  to="/assistant"
                  className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent-olive)] hover:underline"
                >
                  Open Librarian AI Studio
                  <ArrowUpRight strokeWidth={1.35} className="h-3 w-3" />
                </Link>
              </div>
            ) : commonplaceKeychain.inProgressKeys.length > 0 ? (
              <div className="space-y-1.5">
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                  KEYS IN PROGRESS
                </p>
                {commonplaceKeychain.inProgressKeys.slice(0, 2).map((ip) => (
                  <div
                    key={ip.bookId}
                    className="flex items-center justify-between gap-2 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-3 py-2 text-xs"
                  >
                    <span className="truncate text-[var(--ink-primary)]">{ip.bookTitle}</span>
                    <span className="tabular-mono shrink-0 font-mono text-[10px] text-[var(--ink-secondary)]">
                      {ip.qualifyingNotes}/{ip.requiredNotes} notes · {ip.distinctSessions}/
                      {ip.requiredSessions} days
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                Record 3 thoughtful marginalia citations (40+ chars each) across 2 separate days on
                a volume to forge a Primary Text Key. Two keys from different archive pillars unlock
                the Curator&apos;s Comparative Seminar.
              </p>
            )}
          </div>

          <p className="mt-4 border-t border-[var(--hairline-rule)] pt-2.5 font-mono text-[10px] text-[var(--ink-secondary)]">
            Guardrail: {commonplaceKeychain.guardrailNote}
          </p>
        </article>
      </div>
    </section>
  );
};
