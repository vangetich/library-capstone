import { CatalogEntry, CatalogFilterQuery, CatalogSortKey } from '../types/classical';

export function filterClassicalCatalog(
  entries: CatalogEntry[],
  query: CatalogFilterQuery
): CatalogEntry[] {
  const term = query.q?.trim().toLowerCase() || '';

  return entries.filter((entry) => {
    if (query.era && query.era !== 'ALL' && entry.work.era !== query.era) {
      return false;
    }
    if (query.status && query.status !== 'ALL' && entry.scholarly.status !== query.status) {
      return false;
    }
    if (query.bilingualOnly && !entry.edition.bilingualFacingText) {
      return false;
    }
    if (
      query.translator &&
      query.translator !== 'ALL' &&
      entry.edition.translator !== query.translator
    ) {
      return false;
    }
    if (query.folio && query.folio !== 'ALL' && !entry.scholarly.folios.includes(query.folio)) {
      return false;
    }

    if (term) {
      const haystacks = [
        entry.work.canonicalTitle,
        entry.work.originalTitle || '',
        entry.work.author,
        entry.work.callNumber,
        entry.edition.isbn,
        entry.edition.translator,
      ];
      return haystacks.some((h) => h.toLowerCase().includes(term));
    }

    return true;
  });
}

export function sortClassicalCatalog(
  entries: CatalogEntry[],
  sortBy: CatalogSortKey
): CatalogEntry[] {
  const compareCallNo = (a: CatalogEntry, b: CatalogEntry) =>
    a.work.callNumber.localeCompare(b.work.callNumber, 'en', { numeric: true });

  return [...entries].sort((a, b) => {
    switch (sortBy) {
      case 'chronology': {
        const diff = a.work.chronologySortKey - b.work.chronologySortKey;
        return diff !== 0 ? diff : compareCallNo(a, b);
      }
      case 'author': {
        const diff = a.work.author.localeCompare(b.work.author, 'en');
        return diff !== 0 ? diff : a.work.chronologySortKey - b.work.chronologySortKey;
      }
      case 'lastAnnotated': {
        const aTime = a.scholarly.lastAnnotatedAt
          ? Date.parse(a.scholarly.lastAnnotatedAt)
          : -Infinity;
        const bTime = b.scholarly.lastAnnotatedAt
          ? Date.parse(b.scholarly.lastAnnotatedAt)
          : -Infinity;
        if (aTime !== bTime) return bTime - aTime;
        return compareCallNo(a, b);
      }
      case 'callNumber':
      default:
        return compareCallNo(a, b);
    }
  });
}
