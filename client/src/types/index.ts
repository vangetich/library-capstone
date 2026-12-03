export type Role = 'USER' | 'ADMIN';
export type BorrowStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'RETURNED';
export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  category: string;
  era?: string | null;
  region?: string | null;
  literaryTradition?: string | null;
  callNumber?: string | null;
  originalTitle?: string | null;
  century?: string | null;
  chronologySortKey?: number | null;
  translator?: string | null;
  publisher?: string | null;
  publicationYear?: number | null;
  format?: string | null;
  bilingualFacingText?: boolean;
  provenanceNote?: string | null;
  readingProgress?: string | null;
  folios?: string[];
  description?: string;
  imageUrl?: string;
  totalCopies: number;
  availableCopies: number;
  averageRating?: number;
  reviewCount?: number;
}

export interface Review {
  id: string;
  userId: string;
  bookId: string;
  rating: number;
  comment: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
  };
}

export type SuggestionStatus =
  | 'PENDING'
  | 'UNDER_CONSIDERATION'
  | 'UPDATING_SOON'
  | 'APPROVED'
  | 'DECLINED';

export interface SuggestionMessage {
  id: string;
  suggestionId: string;
  senderId?: string | null;
  senderRole: string;
  stage: SuggestionStatus;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface BookSuggestion {
  id: string;
  userId: string;
  user?: {
    id: string;
    name: string;
    email: string;
  };
  title: string;
  author: string;
  isbn?: string | null;
  category: string;
  era?: string | null;
  region?: string | null;
  literaryTradition?: string | null;
  description?: string | null;
  justification?: string | null;
  requestedCopies: number;
  status: SuggestionStatus;
  librarianNote?: string | null;
  reviewedBy?: {
    id: string;
    name: string;
  } | null;
  reviewedAt?: string | null;
  catalogedBookId?: string | null;
  messages: SuggestionMessage[];
  createdAt: string;
  updatedAt: string;
}