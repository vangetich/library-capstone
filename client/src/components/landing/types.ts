import { Book } from '../../types';

export type EraTab = 'ALL' | 'HELLENIC' | 'ROMAN' | 'LATE_ANTIQUITY';

export const ERA_TABS: { key: EraTab; label: string }[] = [
  { key: 'ALL', label: 'ALL' },
  { key: 'HELLENIC', label: 'HELLENIC' },
  { key: 'ROMAN', label: 'ROMAN' },
  { key: 'LATE_ANTIQUITY', label: 'LATE ANTIQUITY' },
];

export const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent dark:focus-visible:outline-accent-dark';

export interface LedgerEntry {
  id: string;
  callNo: string;
  title: string;
  author: string;
  edition: string;
  eraTag: Exclude<EraTab, 'ALL'>;
}

export const AUTHENTIC_CLASSICAL_ENTRIES: LedgerEntry[] = [
  {
    id: 'cls-iliad',
    callNo: 'PA4025.A2',
    title: 'The Iliad',
    author: 'Homer',
    edition: 'Richmond Lattimore · Univ. of Chicago Press',
    eraTag: 'HELLENIC',
  },
  {
    id: 'cls-thucydides',
    callNo: 'DF229.T5',
    title: 'History of the Peloponnesian War',
    author: 'Thucydides',
    edition: 'Rex Warner · Penguin Classics Revised',
    eraTag: 'HELLENIC',
  },
  {
    id: 'cls-republic',
    callNo: 'JC71.P35',
    title: 'The Republic',
    author: 'Plato',
    edition: 'Allan Bloom · Basic Books Critical Edition',
    eraTag: 'HELLENIC',
  },
  {
    id: 'cls-meditations',
    callNo: 'B580.H39',
    title: 'Meditations',
    author: 'Marcus Aurelius',
    edition: 'Gregory Hays · Modern Library Edition',
    eraTag: 'ROMAN',
  },
  {
    id: 'cls-seneca',
    callNo: 'BJ214.S4',
    title: 'Letters from a Stoic',
    author: 'Seneca',
    edition: 'Robin Campbell · Penguin Classics',
    eraTag: 'ROMAN',
  },
  {
    id: 'cls-aeneid',
    callNo: 'PA6807.A5',
    title: 'The Aeneid',
    author: 'Virgil',
    edition: 'Robert Fagles · Viking Critical Text',
    eraTag: 'ROMAN',
  },
  {
    id: 'cls-confessions',
    callNo: 'BR65.A6',
    title: 'Confessions',
    author: 'Augustine of Hippo',
    edition: 'Henry Chadwick · Oxford World’s Classics',
    eraTag: 'LATE_ANTIQUITY',
  },
  {
    id: 'cls-consolation',
    callNo: 'B659.C2',
    title: 'The Consolation of Philosophy',
    author: 'Boethius',
    edition: 'Victor Watts · Penguin Classics',
    eraTag: 'LATE_ANTIQUITY',
  },
  {
    id: 'cls-procopius',
    callNo: 'DF572.P83',
    title: 'Secret History',
    author: 'Procopius of Caesarea',
    edition: 'G.A. Williamson · Byzantine Folio',
    eraTag: 'LATE_ANTIQUITY',
  },
];

export function mapBookToLedgerEntry(book: Book): LedgerEntry {
  let eraTag: Exclude<EraTab, 'ALL'> = 'HELLENIC';
  if (
    book.region === 'Mediterranean & Rome' ||
    book.literaryTradition === 'Roman Historiography & Letters'
  ) {
    eraTag = 'ROMAN';
  } else if (
    book.era === 'Medieval' ||
    book.literaryTradition === 'Byzantine & Orthodox'
  ) {
    eraTag = 'LATE_ANTIQUITY';
  }

  return {
    id: book.id,
    callNo: book.isbn,
    title: book.title,
    author: book.author,
    edition: book.literaryTradition || book.category,
    eraTag,
  };
}
