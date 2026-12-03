export type ClassicalEra =
  | 'Hellenic'
  | 'Roman'
  | 'Late Antiquity'
  | 'Medieval Reception';

export type ClassicalGenre =
  | 'Epic'
  | 'Tragedy'
  | 'Stoicism'
  | 'History'
  | 'Rhetoric'
  | 'Dialogue';

export type EditionFormat =
  | 'Hardcover'
  | 'Clothbound'
  | 'Paperback'
  | 'Digital Folio';

export type ReadingStatus =
  | 'On Desk'
  | 'Shelved'
  | 'Completed'
  | 'Reference';

export interface MarginaliaNote {
  id: string;
  citation: string;
  note: string;
  createdAt: string;
}

export interface StudyFolio {
  id: string;
  name: string;
  description?: string | null;
  bookIds: string[];
  createdAt: string;
}

export interface ClassicalWork {
  id: string;
  callNumber: string;
  canonicalTitle: string;
  originalTitle?: string;
  author: string;
  era: ClassicalEra;
  century: string;
  chronologySortKey: number;
  genre: ClassicalGenre;
}

export interface EditionRecord {
  translator: string;
  publisher: string;
  publicationYear: number;
  format: EditionFormat;
  bilingualFacingText: boolean;
  isbn: string;
  provenanceNote: string;
}

export interface ScholarlyState {
  status: ReadingStatus;
  readingProgress: string;
  folios: string[];
  marginalia: MarginaliaNote[];
  lastAnnotatedAt?: string;
}

export interface CatalogEntry {
  work: ClassicalWork;
  edition: EditionRecord;
  scholarly: ScholarlyState;
}

export interface CatalogFilterQuery {
  q?: string;
  era?: ClassicalEra | 'ALL';
  status?: ReadingStatus | 'ALL';
  bilingualOnly?: boolean;
  translator?: string | 'ALL';
  folio?: string | 'ALL';
}

export type CatalogSortKey = 'callNumber' | 'chronology' | 'author' | 'lastAnnotated';
