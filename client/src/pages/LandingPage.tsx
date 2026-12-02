import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Moon, Sun } from 'lucide-react';
import api from '../api/axios';
import { Book } from '../types';
import { AthenaBackdrop } from '../components/AthenaBackdrop';

export const LandingPage: React.FC = () => {
  const [books, setBooks] = useState<Book[]>([]);
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('athena_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('athena_theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    api
      .get('/books')
      .then((res) => setBooks(res.data.books || []))
      .catch(() => {});
  }, []);

  const totalVolumes = books.length > 0 ? books.length : 458;
  const specimenBooks = books.slice(0, 4);

  return (
    <div className="relative min-h-screen flex flex-col bg-canvas text-ink transition-colors duration-200 dark:bg-obsidian dark:text-[#F2EFE9]">
      <AthenaBackdrop />

      <div className="athena-content-layer">
        {/* 1. TOP INDEX BAR */}
        <header className="sticky top-0 z-30 border-b border-rule bg-canvas/85 backdrop-blur-md dark:border-obsidian-border dark:bg-obsidian/85">
          <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between px-6 lg:px-10">
            <Link
              to="/"
              className="flex items-center gap-2 text-sm font-medium tracking-tight text-ink dark:text-[#F2EFE9]"
            >
              <span className="font-serif text-lg font-semibold">AthenaLib</span>
              <span className="text-accent dark:text-accent-dark">•</span>
              <span className="swiss-index hidden sm:inline">Classical LMS</span>
            </Link>

            <nav aria-label="Editorial sections" className="hidden items-center gap-8 md:flex">
              <a
                href="#nature"
                className="text-sm font-medium text-ink-muted transition-colors duration-150 hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9]"
              >
                Nature
              </a>
              <a
                href="#manner"
                className="text-sm font-medium text-ink-muted transition-colors duration-150 hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9]"
              >
                Manner
              </a>
              <a
                href="#index"
                className="text-sm font-medium text-ink-muted transition-colors duration-150 hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9]"
              >
                Index
              </a>
            </nav>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDarkMode((prev) => !prev)}
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                className="flex h-9 w-9 items-center justify-center rounded-[2px] border border-rule text-ink-muted transition-colors duration-150 hover:border-ink hover:text-ink dark:border-obsidian-border dark:text-[#9A958C] dark:hover:border-[#9A958C] dark:hover:text-[#F2EFE9]"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <Link
                to="/catalog"
                className="inline-flex h-9 items-center gap-1.5 rounded-[2px] border border-ink bg-ink px-4 text-xs font-medium tracking-[0.02em] text-canvas transition-colors duration-150 hover:border-accent hover:bg-accent dark:border-accent-dark dark:bg-accent-dark dark:text-obsidian dark:hover:bg-[#C9A77F]"
              >
                <span>Enter Library</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 px-6 lg:px-10">
          <div className="divide-y divide-rule dark:divide-obsidian-border">
            {/* 2. HERO THRESHOLD (Asymmetric 4 / 8 Split) */}
            <section className="py-24 lg:py-36">
              <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-0 lg:divide-x lg:divide-rule dark:lg:divide-obsidian-border">
                <div className="flex flex-col justify-between space-y-10 lg:col-span-4 lg:pr-10">
                  <div className="space-y-3">
                    <p className="swiss-index">SYS.01 / CLASSICAL CATALOG</p>
                    <p className="tabular-mono text-xs text-ink-muted dark:text-[#9A958C]">
                      {totalVolumes} INDEXED VOLUMES · HISTORY, PHILOSOPHY &amp; CANON
                    </p>
                  </div>

                  <div className="border-t border-rule pt-5 dark:border-obsidian-border">
                    <p className="swiss-index">EDITION STANDARD</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-muted dark:text-[#9A958C]">
                      Structured by era, geographic region, and literary tradition.
                    </p>
                  </div>
                </div>

                <div className="space-y-8 lg:col-span-8 lg:pl-12">
                  <h1 className="font-serif text-[48px] font-medium leading-[1.04] tracking-[-0.02em] text-ink sm:text-[64px] lg:text-[72px] dark:text-[#F2EFE9]">
                    Permanent order for serious, unhurried reading.
                  </h1>

                  <p className="max-w-2xl text-[17px] leading-[1.6] text-ink-muted dark:text-[#9A958C]">
                    AthenaLib is an uncluttered archival system for organizing, cross-referencing,
                    and reading classical editions. It pairs Swiss typographic discipline with
                    exact circulation and study-room records.
                  </p>

                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <Link to="/catalog" className="athena-btn-primary h-11">
                      Enter AthenaLib
                    </Link>
                    <a href="#index" className="swiss-btn-ghost h-11">
                      Inspect Sample Index
                    </a>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. THE NATURE & MANNER STATEMENT */}
            <section id="nature" className="py-24 lg:py-32">
              <div className="grid grid-cols-1 border-y border-rule lg:grid-cols-2 lg:divide-x lg:divide-rule dark:border-obsidian-border dark:lg:divide-obsidian-border">
                <div className="py-10 lg:pr-12">
                  <p className="swiss-index">01 / NATURE</p>
                  <h2 className="mt-3 font-serif text-3xl font-medium text-ink dark:text-[#F2EFE9]">
                    What the Archive Is
                  </h2>
                  <p className="mt-4 text-base leading-[1.65] text-ink-muted dark:text-[#9A958C]">
                    AthenaLib is a structured catalogue, loan ledger, and reading room built for
                    historical scholarship. It treats every volume as a permanent bibliographic
                    record rather than disposable content.
                  </p>
                </div>

                <div
                  id="manner"
                  className="border-t border-rule py-10 lg:border-t-0 lg:pl-12 dark:border-obsidian-border"
                >
                  <p className="swiss-index">02 / MANNER</p>
                  <h2 className="mt-3 font-serif text-3xl font-medium text-ink dark:text-[#F2EFE9]">
                    How It Behaves
                  </h2>
                  <p className="mt-4 text-base leading-[1.65] text-ink-muted dark:text-[#9A958C]">
                    Quiet, structured, and edition-faithful. Typography stays calm, call numbers
                    align in tabular monospace, and reservations or loans resolve deterministically
                    without visual noise or editorial intrusion.
                  </p>
                </div>
              </div>
            </section>

            {/* 4. THREE OPERATIONAL PILLARS */}
            <section className="py-24 lg:py-32">
              <div className="mb-12 space-y-2">
                <p className="swiss-index">SYS.02 / OPERATIONAL PILLARS</p>
                <h2 className="font-serif text-4xl font-medium leading-[1.12] tracking-[-0.02em] text-ink dark:text-[#F2EFE9]">
                  Wisdom, Order, and Craft
                </h2>
              </div>

              <div className="grid grid-cols-1 border-y border-rule lg:grid-cols-3 lg:divide-x lg:divide-rule dark:border-obsidian-border dark:lg:divide-obsidian-border">
                <div className="py-10 lg:pr-8">
                  <p className="swiss-index">I. WISDOM</p>
                  <h3 className="mt-2 font-serif text-2xl font-medium text-ink dark:text-[#F2EFE9]">
                    Canon &amp; Comparative Editions
                  </h3>
                  <p className="mt-4 text-sm leading-[1.65] text-ink dark:text-[#F2EFE9]">
                    Every work is situated within its historical era, geographic region, and
                    literary tradition so the canon reads as a connected continuum.
                  </p>
                  <p className="mt-2.5 text-sm leading-[1.65] text-ink-muted dark:text-[#9A958C]">
                    Cross-filter {totalVolumes} indexed editions across Antiquity, Medieval
                    chronicles, Renaissance humanism, and modern historiography in a single query.
                  </p>
                </div>

                <div className="border-t border-rule py-10 lg:border-t-0 lg:px-8 dark:border-obsidian-border">
                  <p className="swiss-index">II. ORDER</p>
                  <h3 className="mt-2 font-serif text-2xl font-medium text-ink dark:text-[#F2EFE9]">
                    Cataloging, Call Numbers &amp; Provenance
                  </h3>
                  <p className="mt-4 text-sm leading-[1.65] text-ink dark:text-[#F2EFE9]">
                    Exact ISBN identifiers, copy counts, and loan states ensure physical shelf
                    availability never drifts from the digital record.
                  </p>
                  <p className="mt-2.5 text-sm leading-[1.65] text-ink-muted dark:text-[#9A958C]">
                    Atomic database transactions govern every checkout and return, while
                    interval-overlap checks keep study rooms free of double bookings.
                  </p>
                </div>

                <div className="border-t border-rule py-10 lg:border-t-0 lg:pl-8 dark:border-obsidian-border">
                  <p className="swiss-index">III. CRAFT</p>
                  <h3 className="mt-2 font-serif text-2xl font-medium text-ink dark:text-[#F2EFE9]">
                    Focused Reading, Marginalia &amp; Folios
                  </h3>
                  <p className="mt-4 text-sm leading-[1.65] text-ink dark:text-[#F2EFE9]">
                    Each volume opens onto an unhurried folio view designed for critical
                    notes, star ratings, and personal reading lists.
                  </p>
                  <p className="mt-2.5 text-sm leading-[1.65] text-ink-muted dark:text-[#9A958C]">
                    Bookmark primary texts into your syllabus, publish one considered review per
                    edition, and reserve quiet pods for sustained study.
                  </p>
                </div>
              </div>
            </section>

            {/* SAMPLE INDEX (#index) */}
            <section id="index" className="py-24 lg:py-32">
              <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-2">
                  <p className="swiss-index">SYS.03 / SAMPLE INDEX</p>
                  <h2 className="font-serif text-4xl font-medium leading-[1.12] tracking-[-0.02em] text-ink dark:text-[#F2EFE9]">
                    Current Shelf Register
                  </h2>
                </div>
                <Link
                  to="/catalog"
                  className="swiss-index inline-flex items-center gap-1.5 text-accent transition-colors duration-150 hover:text-accent-hover dark:text-accent-dark"
                >
                  <span>FULL {totalVolumes}-VOLUME INDEX</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="overflow-x-auto border border-rule bg-surface/35 dark:border-obsidian-border dark:bg-obsidian-surface/60">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-rule bg-surface/70 dark:border-obsidian-border dark:bg-obsidian/80">
                    <tr>
                      <th className="swiss-index px-5 py-3.5">CALL / ISBN</th>
                      <th className="swiss-index px-5 py-3.5">TITLE &amp; AUTHOR</th>
                      <th className="swiss-index px-5 py-3.5">ERA / TRADITION</th>
                      <th className="swiss-index px-5 py-3.5 text-right">STATUS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rule dark:divide-obsidian-border">
                    {specimenBooks.length > 0 ? (
                      specimenBooks.map((book) => (
                        <tr
                          key={book.id}
                          className="transition-colors duration-150 hover:bg-surface/60 dark:hover:bg-white/[0.02]"
                        >
                          <td className="tabular-mono whitespace-nowrap px-5 py-4 text-xs text-ink-muted dark:text-[#9A958C]">
                            {book.isbn}
                          </td>
                          <td className="px-5 py-4">
                            <Link
                              to={`/books/${book.id}`}
                              className="font-serif text-xl font-medium text-ink transition-colors hover:text-accent dark:text-[#F2EFE9] dark:hover:text-accent-dark"
                            >
                              {book.title}
                            </Link>
                            <p className="text-xs text-ink-muted dark:text-[#9A958C]">
                              {book.author}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-xs text-ink-muted dark:text-[#9A958C]">
                            {[book.era, book.literaryTradition || book.category]
                              .filter(Boolean)
                              .join(' · ')}
                          </td>
                          <td className="tabular-mono whitespace-nowrap px-5 py-4 text-right text-xs font-medium">
                            <span
                              className={
                                book.availableCopies > 0
                                  ? 'text-[#2F5D46] dark:text-[#6BAF8D]'
                                  : 'text-[#8C3B32] dark:text-[#D97C72]'
                              }
                            >
                              {book.availableCopies > 0
                                ? `■ ${book.availableCopies} AVAILABLE`
                                : '□ CHECKED OUT'}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="swiss-index px-5 py-8 text-center">
                          INDEX READY IN CATALOG — CLICK ENTER LIBRARY TO BROWSE ALL {totalVolumes}{' '}
                          VOLUMES
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 5. CLOSING ENTRY BAND */}
            <section className="py-24 lg:py-32">
              <div className="flex flex-col items-start justify-between gap-8 sm:flex-row sm:items-center">
                <p className="max-w-xl font-serif text-3xl font-medium leading-[1.2] text-ink dark:text-[#F2EFE9]">
                  The index is open; step inside the archive to consult the full collection.
                </p>
                <Link to="/catalog" className="athena-btn-primary h-11 shrink-0 gap-2">
                  <span>Enter AthenaLib</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </section>
          </div>
        </main>

        <footer className="border-t border-rule bg-canvas/80 py-6 dark:border-obsidian-border dark:bg-obsidian/80">
          <div className="mx-auto flex max-w-[1360px] flex-col items-center justify-between gap-2 px-6 text-xs text-ink-muted sm:flex-row lg:px-10 dark:text-[#9A958C]">
            <span>
              <strong className="font-serif text-sm font-semibold text-ink dark:text-[#F2EFE9]">
                AthenaLib
              </strong>{' '}
              • Classical Library Management System
            </span>
            <span className="tabular-mono text-[11px]">SWISS ARCHIVAL PRECISION · EDITION 2026</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
