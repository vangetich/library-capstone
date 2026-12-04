import React, { useEffect, useState } from 'react';
import { Award, Download, FileText, Printer, ScrollText } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';

interface DossierPayload {
  generatedAt: string;
  scholar: {
    name: string;
    memberId: string | null;
    membershipStatus: string;
    level: number;
    levelTitle: string;
    xp: number;
    streakDays: number;
    pagesReadThisMonth: number;
  };
  colophon?: {
    forgedKeys: Array<{
      keyCode: string;
      bookId: string;
      bookTitle: string;
      pillar: string;
    }>;
    distinctPillars: string[];
    comparativeSeminarUnlocked: boolean;
  };
  earnedSeals: Array<{
    code: string;
    name: string;
    category: string;
    tier: string;
    earnedAt: string;
  }>;
  folios: Array<{
    id: string;
    name: string;
    description: string | null;
    books: Array<{
      id: string;
      title: string;
      author: string;
      category: string;
      era: string | null;
      region: string | null;
      callNumber: string | null;
      isbn: string;
    }>;
  }>;
  marginalia: Array<{
    id: string;
    bookId: string;
    bookTitle: string;
    bookAuthor: string;
    callNumber: string | null;
    category: string;
    citation: string;
    note: string;
    createdAt: string;
  }>;
  completedVolumes: Array<{
    bookId: string;
    title: string;
    author: string;
    category: string;
    callNumber: string | null;
    completedAt: string;
  }>;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildDossierHtml(dossier: DossierPayload, selectedFolioId: string): string {
  const scopedFolios =
    selectedFolioId === 'ALL'
      ? dossier.folios
      : dossier.folios.filter((f) => f.id === selectedFolioId);

  const scopedBookIds = new Set(
    scopedFolios.flatMap((f) => f.books.map((b) => b.id))
  );

  const scopedMarginalia =
    selectedFolioId === 'ALL'
      ? dossier.marginalia
      : dossier.marginalia.filter((m) => scopedBookIds.has(m.bookId));

  const titleLabel =
    selectedFolioId === 'ALL'
      ? 'Personal Scholarly Study Dossier'
      : `Course & Folio Dossier — ${scopedFolios[0]?.name || 'Archive Folio'}`;

  const sealPills = dossier.earnedSeals
    .map(
      (s) =>
        `<span class="seal">${escapeHtml(s.tier)} · ${escapeHtml(s.name)}</span>`
    )
    .join('');

  const foliosHtml =
    scopedFolios.length === 0
      ? `<p class="muted">No curated folios included yet. Create a Folio in the Classic Library Session (/app) or Librarian AI Syllabus Builder (/assistant).</p>`
      : scopedFolios
          .map(
            (f) => `
      <div class="folio-block">
        <h3>${escapeHtml(f.name)}</h3>
        ${f.description ? `<p class="muted">${escapeHtml(f.description)}</p>` : ''}
        <table>
          <thead><tr><th>Call No.</th><th>Work &amp; Author</th><th>Classification</th><th>ISBN</th></tr></thead>
          <tbody>
            ${
              f.books.length === 0
                ? '<tr><td colspan="4" class="muted">No volumes attached yet.</td></tr>'
                : f.books
                    .map(
                      (b) => `<tr>
                <td class="mono">${escapeHtml(b.callNumber || '—')}</td>
                <td><strong>${escapeHtml(b.title)}</strong><br/><span class="muted">${escapeHtml(b.author)}</span></td>
                <td>${escapeHtml(b.category)}${b.region ? ` · ${escapeHtml(b.region)}` : ''}</td>
                <td class="mono">${escapeHtml(b.isbn)}</td>
              </tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>`
          )
          .join('');

  const marginaliaHtml =
    scopedMarginalia.length === 0
      ? `<p class="muted">No marginalia footnotes recorded for this scope yet.</p>`
      : `<ol class="notes">
        ${scopedMarginalia
          .map(
            (m) => `<li>
            <p class="note-meta">${escapeHtml(m.bookTitle)} (${escapeHtml(m.bookAuthor)})${
              m.callNumber ? ` · ${escapeHtml(m.callNumber)}` : ''
            } — <strong>${escapeHtml(m.citation)}</strong></p>
            <p class="note-body">&ldquo;${escapeHtml(m.note)}&rdquo;</p>
          </li>`
          )
          .join('')}
      </ol>`;

  const completedHtml =
    dossier.completedVolumes.length === 0
      ? `<p class="muted">No volumes marked 100% completed yet.</p>`
      : `<ul>${dossier.completedVolumes
          .map(
            (c) =>
              `<li><strong>${escapeHtml(c.title)}</strong> — ${escapeHtml(c.author)} (${escapeHtml(
                c.category
              )} · Completed ${new Date(c.completedAt).toLocaleDateString()})</li>`
          )
          .join('')}</ul>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(titleLabel)} — ${escapeHtml(dossier.scholar.name)}</title>
  <style>
    :root { --canvas:#f5f2eb; --surface:#eae5dc; --ink:#181715; --muted:#5e5a53; --rule:#d4cec2; --olive:#3f4d3a; }
    * { box-sizing:border-box; }
    body { margin:0; padding:2rem 1rem 4rem; background:var(--canvas); color:var(--ink); font-family:-apple-system,BlinkMacSystemFont,'Inter',sans-serif; line-height:1.65; }
    .sheet { max-width:860px; margin:0 auto; background:#faf8f4; border:1px solid var(--rule); padding:2.5rem; }
    .eyebrow { font-family:ui-monospace,monospace; font-size:11px; letter-spacing:0.14em; text-transform:uppercase; color:var(--olive); margin:0 0 0.5rem; }
    h1,h2,h3 { font-family:Georgia,serif; font-weight:500; margin-top:0; }
    h1 { font-size:2.1rem; margin-bottom:0.35rem; }
    h2 { font-size:1.35rem; margin-top:2rem; padding-bottom:0.4rem; border-bottom:1px solid var(--rule); }
    h3 { font-size:1.1rem; margin-bottom:0.25rem; color:var(--olive); }
    .muted { color:var(--muted); font-size:0.88rem; }
    .mono { font-family:ui-monospace,monospace; font-size:0.8rem; }
    .colophon { display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:0.75rem; border:1px solid var(--rule); background:var(--canvas); padding:1rem; margin:1.25rem 0; }
    .colophon span { display:block; font-family:ui-monospace,monospace; font-size:10px; text-transform:uppercase; letter-spacing:0.1em; color:var(--muted); }
    .colophon strong { font-size:0.95rem; }
    .seals { display:flex; flex-wrap:wrap; gap:0.5rem; margin-top:0.75rem; }
    .seal { font-family:ui-monospace,monospace; font-size:10px; text-transform:uppercase; letter-spacing:0.1em; border:1px solid var(--olive); color:var(--olive); padding:0.25rem 0.6rem; }
    table { width:100%; border-collapse:collapse; margin:0.75rem 0 1.5rem; font-size:0.88rem; }
    th,td { text-align:left; padding:0.55rem 0.65rem; border-bottom:1px solid var(--rule); vertical-align:top; }
    th { font-family:ui-monospace,monospace; font-size:10px; text-transform:uppercase; letter-spacing:0.1em; color:var(--muted); }
    .notes { padding-left:1.25rem; }
    .notes li { margin-bottom:0.9rem; }
    .note-meta { margin:0; font-size:0.82rem; color:var(--muted); }
    .note-body { margin:0.2rem 0 0; font-family:Georgia,serif; font-size:0.98rem; }
    .print-bar { display:flex; justify-content:flex-end; margin-bottom:1.25rem; }
    .btn { padding:0.6rem 1.1rem; font-family:ui-monospace,monospace; font-size:11px; text-transform:uppercase; letter-spacing:0.12em; background:var(--ink); color:var(--canvas); border:1px solid var(--ink); cursor:pointer; }
    footer { margin-top:2.5rem; padding-top:1rem; border-top:1px solid var(--rule); font-size:0.8rem; color:var(--muted); display:flex; justify-content:space-between; }
    @media print { body{background:#fff;padding:0;} .sheet{border:none;padding:0;background:#fff;} .print-bar{display:none;} }
  </style>
</head>
<body>
  <article class="sheet">
    <div class="print-bar"><button class="btn" onclick="window.print()">Print / Save as PDF</button></div>
    <p class="eyebrow">AthenaLib Archival Capstone Publication · ${new Date(dossier.generatedAt).toLocaleDateString()}</p>
    <h1>${escapeHtml(titleLabel)}</h1>
    <p class="muted">Compiled for <strong>${escapeHtml(dossier.scholar.name)}</strong></p>

    <div class="colophon">
      <div><span>Library Member ID</span><strong class="mono">${escapeHtml(dossier.scholar.memberId || 'MEMBER')}</strong></div>
      <div><span>Scholar Standing</span><strong>Lv.${dossier.scholar.level} · ${escapeHtml(dossier.scholar.levelTitle)}</strong></div>
      <div><span>Experience &amp; Rhythm</span><strong class="mono">${dossier.scholar.xp} XP · ${dossier.scholar.streakDays}d streak</strong></div>
      <div><span>Membership</span><strong class="mono">${escapeHtml(dossier.scholar.membershipStatus)}</strong></div>
    </div>

    ${
      dossier.earnedSeals.length > 0
        ? `<h2>I. Earned Archival Seals (${dossier.earnedSeals.length})</h2><div class="seals">${sealPills}</div>`
        : ''
    }

    ${
      dossier.colophon && dossier.colophon.forgedKeys.length > 0
        ? `<h2>Archival Colophon · Forged Primary Text Keys (${dossier.colophon.forgedKeys.length})</h2><div class="seals">${dossier.colophon.forgedKeys
            .map(
              (k) =>
                `<span class="seal">${escapeHtml(k.keyCode)} · ${escapeHtml(k.pillar)}</span>`
            )
            .join('')}</div>`
        : ''
    }

    <h2>II. Curated Folios &amp; Reading Bibliography</h2>
    ${foliosHtml}

    <h2>III. Marginalia &amp; Passage Footnotes (${scopedMarginalia.length})</h2>
    ${marginaliaHtml}

    <h2>IV. Completed Volumes (${dossier.completedVolumes.length})</h2>
    ${completedHtml}

    <footer>
      <span>AthenaLib Classical &amp; Global Heritage Library</span>
      <span>Permanent Intellectual Artifact</span>
    </footer>
  </article>
</body>
</html>`;
}

function buildDossierMarkdown(dossier: DossierPayload, selectedFolioId: string): string {
  const scopedFolios =
    selectedFolioId === 'ALL'
      ? dossier.folios
      : dossier.folios.filter((f) => f.id === selectedFolioId);
  const scopedBookIds = new Set(scopedFolios.flatMap((f) => f.books.map((b) => b.id)));
  const scopedMarginalia =
    selectedFolioId === 'ALL'
      ? dossier.marginalia
      : dossier.marginalia.filter((m) => scopedBookIds.has(m.bookId));

  const lines: string[] = [
    `# AthenaLib Personal Study Dossier`,
    ``,
    `- **Scholar:** ${dossier.scholar.name}`,
    `- **Library Member ID:** ${dossier.scholar.memberId || 'N/A'}`,
    `- **Standing:** Level ${dossier.scholar.level} (${dossier.scholar.levelTitle}) · ${dossier.scholar.xp} XP`,
    `- **Compiled:** ${new Date(dossier.generatedAt).toLocaleDateString()}`,
    ``,
    `## Earned Archival Seals (${dossier.earnedSeals.length})`,
    ...(dossier.earnedSeals.length > 0
      ? dossier.earnedSeals.map((s) => `- **${s.name}** (${s.tier} · ${s.category})`)
      : ['- No seals unlocked yet.']),
    ...(dossier.colophon && dossier.colophon.forgedKeys.length > 0
      ? [
          ``,
          `## Archival Colophon · Forged Primary Text Keys (${dossier.colophon.forgedKeys.length})`,
          ...dossier.colophon.forgedKeys.map(
            (k) => `- **${k.keyCode}** — ${k.bookTitle} (${k.pillar})`
          ),
        ]
      : []),
    ``,
    `## Curated Folios & Bibliography`,
  ];

  if (scopedFolios.length === 0) {
    lines.push('- No folios recorded yet.');
  } else {
    for (const f of scopedFolios) {
      lines.push(``, `### ${f.name}`);
      if (f.description) lines.push(f.description);
      for (const b of f.books) {
        lines.push(
          `- **${b.title}** — ${b.author} (${b.category}${b.callNumber ? ` · ${b.callNumber}` : ''} · ISBN ${b.isbn})`
        );
      }
    }
  }

  lines.push(``, `## Marginalia Footnotes (${scopedMarginalia.length})`);
  if (scopedMarginalia.length === 0) {
    lines.push('- No marginalia footnotes recorded for this scope yet.');
  } else {
    for (const m of scopedMarginalia) {
      lines.push(
        `- **${m.bookTitle}** (${m.citation}): "${m.note}"`
      );
    }
  }

  return lines.join('\n');
}

export const PersonalStudyDossierCard: React.FC = () => {
  const [dossier, setDossier] = useState<DossierPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedFolioId, setSelectedFolioId] = useState<string>('ALL');

  useEffect(() => {
    api
      .get('/scholar/dossier')
      .then((res) => setDossier(res.data.dossier || null))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading || !dossier) return null;

  const handleOpenPrintable = () => {
    const html = buildDossierHtml(dossier, selectedFolioId);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (!win) {
      toast.error('Allow pop-ups to open your printable Study Dossier, or use Download (.md).');
    } else {
      toast.success('Compiled your printable Personal Study Dossier!');
    }
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  const handleDownloadMarkdown = () => {
    const md = buildDossierMarkdown(dossier, selectedFolioId);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AthenaLib-Study-Dossier-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Downloaded Personal Study Dossier (.md)');
  };

  return (
    <section
      aria-label="Personal Study Dossier and Archival Capstone Publication"
      className="athena-card border-l-2 border-l-[var(--accent-ochre)] p-6 md:p-7"
    >
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--accent-ochre)]">
            <ScrollText strokeWidth={1.5} className="h-3.5 w-3.5" />
            ARCHIVAL CAPSTONE PUBLICATION · PERMANENT ARTIFACT
          </p>
          <h2 className="mt-1.5 font-serif text-2xl font-normal text-[var(--ink-primary)]">
            Compile Your Personal Study Dossier
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Turn your reading habit into a permanent keepsake — automatically binding your curated
            Folios, Call Number bibliographies, personal Marginalia footnotes, and earned Archival
            Seals into a print-ready PDF/HTML or Markdown monograph.
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
            <span className="border border-[var(--hairline-rule)] px-2 py-1">
              {dossier.folios.length} FOLIO{dossier.folios.length === 1 ? '' : 'S'}
            </span>
            <span className="border border-[var(--hairline-rule)] px-2 py-1">
              {dossier.marginalia.length} MARGINALIA NOTES
            </span>
            <span className="border border-[var(--hairline-rule)] px-2 py-1">
              {dossier.completedVolumes.length} COMPLETED VOLS
            </span>
            <span className="inline-flex items-center gap-1 border border-[var(--accent-olive)]/50 px-2 py-1 text-[var(--accent-olive)]">
              <Award strokeWidth={1.5} className="h-3 w-3" />
              {dossier.earnedSeals.length} SEALS
            </span>
          </div>
        </div>

        <div className="flex w-full flex-col gap-2.5 sm:w-auto">
          {dossier.folios.length > 0 && (
            <div>
              <label
                htmlFor="dossier-folio-scope"
                className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]"
              >
                Dossier Scope
              </label>
              <select
                id="dossier-folio-scope"
                value={selectedFolioId}
                onChange={(e) => setSelectedFolioId(e.target.value)}
                className="athena-input h-10 min-w-[240px] font-mono text-xs"
              >
                <option value="ALL">Complete Scholarly Dossier (All Folios)</option>
                {dossier.folios.map((f) => (
                  <option key={f.id} value={f.id}>
                    Folio: {f.name} ({f.books.length} vol{f.books.length === 1 ? '' : 's'})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleOpenPrintable}
              className="athena-btn-primary min-h-[44px] flex-1 gap-1.5 px-4 text-[10px]"
            >
              <Printer strokeWidth={1.5} className="h-3.5 w-3.5" />
              Compile Printable Dossier
            </button>
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="swiss-btn-ghost min-h-[44px] gap-1.5 px-3.5 text-[10px]"
            >
              <Download strokeWidth={1.5} className="h-3.5 w-3.5" />
              <FileText strokeWidth={1.5} className="h-3.5 w-3.5" />
              .MD
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
