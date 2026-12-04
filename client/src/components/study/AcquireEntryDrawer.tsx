import React, { useState } from 'react';
import { Sparkles, Wand2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { FormField, Input, Select, Textarea } from '../ui/FormControls';
import {
  BookEntryDraft,
  ERA_OPTIONS,
  FORMAT_OPTIONS,
  GENRE_OPTIONS,
  inferCatalogFields,
  parseAssistantPrompt,
  REGION_OPTIONS,
  TRADITION_OPTIONS,
} from '../../utils/catalogAiAssistant';

interface AcquireEntryDrawerProps {
  open: boolean;
  isAdmin: boolean;
  draft: BookEntryDraft;
  onChangeDraft: (next: BookEntryDraft) => void;
  onSubmit: (e: React.FormEvent) => void;
  submitting: boolean;
  showCancelConfirm: boolean;
  onRequestClose: () => void;
  onKeepEditing: () => void;
  onDiscardDraft: () => void;
  onCloseSession: () => void;
}

const QUICK_AI_PROMPTS = [
  'Grid Systems in Graphic Design by Josef Müller-Brockmann',
  'The Design of Everyday Things by Don Norman',
  'Postwar Modern History of Europe by Tony Judt',
];

export const AcquireEntryDrawer: React.FC<AcquireEntryDrawerProps> = ({
  open,
  isAdmin,
  draft,
  onChangeDraft,
  onSubmit,
  submitting,
  showCancelConfirm,
  onRequestClose,
  onKeepEditing,
  onDiscardDraft,
  onCloseSession,
}) => {
  const [aiPrompt, setAiPrompt] = useState('');
  const [assisting, setAssisting] = useState(false);

  if (!open) return null;

  const handleAiPopulate = async (overridePrompt?: string) => {
    const rawPrompt = (overridePrompt ?? aiPrompt).trim();
    const parsed = parseAssistantPrompt(rawPrompt);
    const lookupTitle = parsed.title || draft.title.trim() || undefined;
    const lookupAuthor = parsed.author || draft.author.trim() || undefined;
    const lookupIsbn = parsed.isbn || draft.isbn.trim() || undefined;

    if (!lookupTitle && !lookupIsbn) {
      toast.error('Enter a book title, ISBN, or topic prompt for the AI Assistant');
      return;
    }

    setAssisting(true);
    try {
      let meta: Record<string, any> = {};
      try {
        const res = await api.post('/books/lookup', {
          isbn: lookupIsbn,
          title: lookupTitle,
          author: lookupAuthor,
        });
        meta = res.data?.metadata || {};
      } catch {
        // Fallback smoothly to deterministic schema inference when external lookup has no match
      }

      const resolvedTitle = meta.title || lookupTitle || draft.title;
      const resolvedAuthor = meta.author || lookupAuthor || draft.author;
      const resolvedYear = meta.publicationYear ?? draft.publicationYear;
      const inferred = inferCatalogFields({
        prompt: rawPrompt,
        title: resolvedTitle,
        author: resolvedAuthor,
        description: meta.description || draft.description,
        publicationYear: resolvedYear,
        categories: meta.category ? [meta.category] : undefined,
      });

      onChangeDraft({
        ...draft,
        title: resolvedTitle,
        author: resolvedAuthor,
        isbn: meta.isbn || lookupIsbn || draft.isbn,
        category: inferred.category || meta.category || draft.category,
        era: inferred.era || meta.era || draft.era,
        century: inferred.century || draft.century,
        region: meta.region || draft.region,
        literaryTradition: inferred.literaryTradition || meta.literaryTradition || draft.literaryTradition,
        callNumber: draft.callNumber || inferred.callNumber || '',
        publisher: meta.publisher || draft.publisher,
        publicationYear:
          resolvedYear !== undefined && resolvedYear !== null ? String(resolvedYear) : '',
        imageUrl: meta.imageUrl || draft.imageUrl,
        description: meta.description || draft.description,
        foliosInput: draft.foliosInput || inferred.foliosInput || '',
      });

      toast.success(
        meta.source
          ? `AI Assistant populated schema via ${meta.source}`
          : 'AI Assistant classified & populated schema fields'
      );
    } finally {
      setAssisting(false);
    }
  };

  return (
    <div
      className="swiss-scrim archival-scrim-enter fixed inset-0 z-50 flex justify-end"
      onClick={onRequestClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="New Catalog Entry AI Assistant"
        onClick={(e) => e.stopPropagation()}
        className="archival-drawer-enter flex h-full w-full max-w-2xl flex-col border-l border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-6"
      >
        {/* Header */}
        <div className="mb-4 flex items-center justify-between border-b border-[var(--hairline-rule)] pb-3">
          <div>
            <span className="swiss-index inline-flex items-center gap-1.5 text-[var(--accent-ochre)]">
              <Sparkles strokeWidth={1.35} className="h-3.5 w-3.5" />
              {isAdmin
                ? 'AI CATALOG ASSISTANT · + NEW ENTRY'
                : 'AI CATALOG ASSISTANT · + SUGGEST NEW ENTRY'}
            </span>
            <h2 className="mt-1 font-serif text-2xl font-normal text-[var(--ink-primary)]">
              Structured Volume Acquisition
            </h2>
          </div>
          <button
            type="button"
            onClick={onRequestClose}
            aria-label="Close entry drawer"
            className="flex h-8 w-8 items-center justify-center border border-[var(--hairline-rule)] text-[var(--ink-secondary)] transition-colors duration-150 hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
          >
            <X strokeWidth={1.25} className="h-4 w-4" />
          </button>
        </div>

        {/* AI Assistant Unit Bar */}
        <div className="mb-4 border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)] p-3.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAiPopulate();
                }
              }}
              placeholder="Ask AI to look up & classify (e.g., 'Design of Everyday Things by Don Norman' or ISBN)..."
              className="h-9 flex-1 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-3 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/70 focus:border-[var(--ink-primary)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleAiPopulate()}
              disabled={assisting}
              className="athena-btn-primary h-9 shrink-0 gap-1.5 px-4 text-[10px]"
            >
              <Wand2 strokeWidth={1.35} className="h-3.5 w-3.5" />
              {assisting ? 'Analyzing...' : 'AI Auto-Fill'}
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
              SAMPLES:
            </span>
            {QUICK_AI_PROMPTS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setAiPrompt(sample);
                  handleAiPopulate(sample);
                }}
                className="border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-2 py-0.5 font-mono text-[9px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col justify-between">
          <div className="space-y-5 overflow-y-auto pr-1">
            {/* Section 01: Core Identification & Genre */}
            <section className="space-y-3 border-b border-[var(--hairline-rule)] pb-4">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                01 / CORE IDENTIFICATION &amp; GENRE
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField label="Canonical Title" htmlFor="acqTitle" className="sm:col-span-2">
                  <Input
                    id="acqTitle"
                    required
                    value={draft.title}
                    onChange={(e) => onChangeDraft({ ...draft, title: e.target.value })}
                    placeholder="e.g., Grid Systems in Graphic Design"
                  />
                </FormField>
                <FormField label="Author / Creator" htmlFor="acqAuthor">
                  <Input
                    id="acqAuthor"
                    required
                    value={draft.author}
                    onChange={(e) => onChangeDraft({ ...draft, author: e.target.value })}
                    placeholder="e.g., Josef Müller-Brockmann"
                  />
                </FormField>
                <FormField label="ISBN-13" htmlFor="acqIsbn">
                  <Input
                    id="acqIsbn"
                    required={isAdmin}
                    value={draft.isbn}
                    onChange={(e) => onChangeDraft({ ...draft, isbn: e.target.value })}
                    placeholder="978-3-7212-0145-1"
                    className="tabular-mono"
                  />
                </FormField>
                <FormField label="Book Genre / Category" htmlFor="acqCategory">
                  <Select
                    id="acqCategory"
                    value={GENRE_OPTIONS.includes(draft.category as any) ? draft.category : '__custom__'}
                    onChange={(e) => {
                      const val = e.target.value;
                      onChangeDraft({ ...draft, category: val === '__custom__' ? '' : val });
                    }}
                  >
                    {GENRE_OPTIONS.map((genre) => (
                      <option key={genre} value={genre}>
                        {genre}
                      </option>
                    ))}
                    <option value="__custom__">Custom Genre...</option>
                  </Select>
                </FormField>
                {!GENRE_OPTIONS.includes(draft.category as any) ? (
                  <FormField label="Custom Genre Name" htmlFor="acqCustomCategory">
                    <Input
                      id="acqCustomCategory"
                      required
                      value={draft.category}
                      onChange={(e) => onChangeDraft({ ...draft, category: e.target.value })}
                      placeholder="e.g., Visual Communication"
                    />
                  </FormField>
                ) : (
                  <FormField label="Original Title (if translated)" htmlFor="acqOriginalTitle">
                    <Input
                      id="acqOriginalTitle"
                      value={draft.originalTitle}
                      onChange={(e) => onChangeDraft({ ...draft, originalTitle: e.target.value })}
                      placeholder="e.g., Raster Systeme für die Visuelle Gestaltung"
                    />
                  </FormField>
                )}
              </div>
            </section>

            {/* Section 02: Historical & Cultural Taxonomy */}
            <section className="space-y-3 border-b border-[var(--hairline-rule)] pb-4">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                02 / HISTORICAL &amp; CULTURAL TAXONOMY
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField label="Historical Era" htmlFor="acqEra">
                  <Select
                    id="acqEra"
                    value={draft.era}
                    onChange={(e) => onChangeDraft({ ...draft, era: e.target.value })}
                  >
                    {ERA_OPTIONS.map((era) => (
                      <option key={era} value={era}>
                        {era}
                      </option>
                    ))}
                  </Select>
                </FormField>
                <FormField label="Century" htmlFor="acqCentury">
                  <Input
                    id="acqCentury"
                    value={draft.century}
                    onChange={(e) => onChangeDraft({ ...draft, century: e.target.value })}
                    placeholder="e.g., 20th c. or 5th c. BCE"
                  />
                </FormField>
                <FormField label="Geographic Region" htmlFor="acqRegion">
                  <Select
                    id="acqRegion"
                    value={draft.region}
                    onChange={(e) => onChangeDraft({ ...draft, region: e.target.value })}
                  >
                    {REGION_OPTIONS.map((region) => (
                      <option key={region} value={region}>
                        {region}
                      </option>
                    ))}
                  </Select>
                </FormField>
                <FormField label="Literary / Intellectual Tradition" htmlFor="acqTradition">
                  <Select
                    id="acqTradition"
                    value={draft.literaryTradition}
                    onChange={(e) => onChangeDraft({ ...draft, literaryTradition: e.target.value })}
                  >
                    {TRADITION_OPTIONS.map((trad) => (
                      <option key={trad} value={trad}>
                        {trad}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>
            </section>

            {/* Section 03: Archival & Edition Schema */}
            <section className="space-y-3 border-b border-[var(--hairline-rule)] pb-4">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                03 / ARCHIVAL &amp; EDITION SCHEMA
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <FormField label="Call Number" htmlFor="acqCallNumber">
                  <Input
                    id="acqCallNumber"
                    value={draft.callNumber}
                    onChange={(e) => onChangeDraft({ ...draft, callNumber: e.target.value })}
                    placeholder="e.g., NK1510.M85"
                    className="tabular-mono"
                  />
                </FormField>
                <FormField label="Publisher" htmlFor="acqPublisher">
                  <Input
                    id="acqPublisher"
                    value={draft.publisher}
                    onChange={(e) => onChangeDraft({ ...draft, publisher: e.target.value })}
                    placeholder="e.g., Niggli Verlag"
                  />
                </FormField>
                <FormField label="Publication Year" htmlFor="acqYear">
                  <Input
                    id="acqYear"
                    type="number"
                    min={1}
                    max={2100}
                    value={draft.publicationYear}
                    onChange={(e) => onChangeDraft({ ...draft, publicationYear: e.target.value })}
                    placeholder="1981"
                    className="tabular-mono"
                  />
                </FormField>
                <FormField label="Translator" htmlFor="acqTranslator">
                  <Input
                    id="acqTranslator"
                    value={draft.translator}
                    onChange={(e) => onChangeDraft({ ...draft, translator: e.target.value })}
                    placeholder="Optional"
                  />
                </FormField>
                <FormField label="Format" htmlFor="acqFormat">
                  <Select
                    id="acqFormat"
                    value={draft.format}
                    onChange={(e) => onChangeDraft({ ...draft, format: e.target.value })}
                  >
                    {FORMAT_OPTIONS.map((fmt) => (
                      <option key={fmt} value={fmt}>
                        {fmt}
                      </option>
                    ))}
                  </Select>
                </FormField>
                <FormField label={isAdmin ? 'Total Copies' : 'Requested Copies'} htmlFor="acqCopies">
                  <Input
                    id="acqCopies"
                    type="number"
                    min={1}
                    max={isAdmin ? 500 : 20}
                    required
                    value={draft.totalCopies}
                    onChange={(e) =>
                      onChangeDraft({
                        ...draft,
                        totalCopies: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="tabular-mono"
                  />
                </FormField>
                <FormField label="Folios / Subject Tags" htmlFor="acqFolios" className="sm:col-span-2">
                  <Input
                    id="acqFolios"
                    value={draft.foliosInput}
                    onChange={(e) => onChangeDraft({ ...draft, foliosInput: e.target.value })}
                    placeholder="Comma-separated (e.g., Design Theory, Typography)"
                  />
                </FormField>
                <FormField label="Cover Image URL" htmlFor="acqImageUrl">
                  <Input
                    id="acqImageUrl"
                    type="url"
                    value={draft.imageUrl}
                    onChange={(e) => onChangeDraft({ ...draft, imageUrl: e.target.value })}
                    placeholder="https://..."
                  />
                </FormField>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 pt-1 text-xs text-[var(--ink-primary)]">
                <input
                  type="checkbox"
                  checked={draft.bilingualFacingText}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, bilingualFacingText: e.target.checked })
                  }
                  className="h-3.5 w-3.5 accent-[var(--ink-primary)]"
                />
                <span>Bilingual Facing Text Edition</span>
              </label>
            </section>

            {/* Section 04: Synopsis, Provenance & Justification */}
            <section className="space-y-3 pb-2">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                04 / SYNOPSIS &amp; ARCHIVAL NOTES
              </p>
              <FormField label="Synopsis / Description" htmlFor="acqDesc">
                <Textarea
                  id="acqDesc"
                  rows={2}
                  value={draft.description}
                  onChange={(e) => onChangeDraft({ ...draft, description: e.target.value })}
                  placeholder="Concise summary of the volume's subject, scope, and significance..."
                />
              </FormField>
              <FormField label="Provenance Note" htmlFor="acqProvenance">
                <Input
                  id="acqProvenance"
                  value={draft.provenanceNote}
                  onChange={(e) => onChangeDraft({ ...draft, provenanceNote: e.target.value })}
                  placeholder="Edition history, collection origin, or archival provenance..."
                />
              </FormField>
              {!isAdmin && (
                <FormField label="Scholarly Justification" htmlFor="acqJustification">
                  <Textarea
                    id="acqJustification"
                    rows={2}
                    value={draft.justification}
                    onChange={(e) => onChangeDraft({ ...draft, justification: e.target.value })}
                    placeholder="Why this volume merits inclusion in the curated archive..."
                  />
                </FormField>
              )}
            </section>
          </div>

          {/* Unsaved Draft / Session Guard Confirmation */}
          {showCancelConfirm && (
            <div className="mt-3 border-l-2 border-[var(--oxblood)] bg-[var(--canvas-secondary)] p-3.5 text-xs">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--oxblood)]">
                UNSAVED ENTRY DRAFT
              </p>
              <p className="mt-1 text-[var(--ink-secondary)]">
                You have unsaved changes in this entry. Keep editing to save, discard the draft, or
                cancel and close your active session.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onKeepEditing}
                  className="swiss-btn-ghost h-8 px-3 text-[10px]"
                >
                  Keep Editing
                </button>
                <button
                  type="button"
                  onClick={onDiscardDraft}
                  className="swiss-btn-ghost h-8 px-3 text-[10px]"
                >
                  Discard Draft
                </button>
                <button
                  type="button"
                  data-session-guard-bypass="true"
                  onClick={onCloseSession}
                  className="swiss-btn-destructive h-8 px-3 text-[10px]"
                >
                  Cancel &amp; Close Session
                </button>
              </div>
            </div>
          )}

          <div className="mt-4 flex items-center justify-end gap-3 border-t border-[var(--hairline-rule)] pt-4">
            <button type="button" onClick={onRequestClose} className="swiss-btn-ghost h-11">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="athena-btn-primary h-11 flex-1 disabled:opacity-50"
            >
              {submitting
                ? 'Submitting...'
                : isAdmin
                  ? 'Catalog Volume'
                  : 'Submit Suggestion'}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
};
