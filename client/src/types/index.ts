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