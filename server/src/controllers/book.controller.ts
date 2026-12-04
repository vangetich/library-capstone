import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { bookService, BookSortOption } from '../services/book.service';
import { enrichmentService } from '../services/enrichment.service';

const lookupSchema = z.object({
  isbn: z.string().optional(),
  title: z.string().optional(),
  author: z.string().optional(),
});

const VALID_SORTS = new Set<BookSortOption>([
  'default',
  'title_asc',
  'title_desc',
  'author',
  'year_asc',
  'year_desc',
  'callNumber',
  'chronology',
]);

export class BookController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const search = typeof req.query.search === 'string' ? req.query.search : undefined;
      const category = typeof req.query.category === 'string' ? req.query.category : undefined;
      const era = typeof req.query.era === 'string' ? req.query.era : undefined;
      const region = typeof req.query.region === 'string' ? req.query.region : undefined;
      const literaryTradition =
        typeof req.query.literaryTradition === 'string'
          ? req.query.literaryTradition
          : undefined;
      const bilingualOnly = req.query.bilingualOnly === 'true';
      const availableOnly = req.query.availableOnly === 'true';
      const translator =
        typeof req.query.translator === 'string' ? req.query.translator : undefined;
      const sortRaw = typeof req.query.sort === 'string' ? req.query.sort : undefined;
      const sort =
        sortRaw && VALID_SORTS.has(sortRaw as BookSortOption)
          ? (sortRaw as BookSortOption)
          : undefined;

      const hasPaginationParams = req.query.page !== undefined || req.query.limit !== undefined;
      if (hasPaginationParams) {
        const page = Number.parseInt(String(req.query.page || '1'), 10);
        const limit = Number.parseInt(String(req.query.limit || '24'), 10);
        const result = await bookService.getBooksPaginated({
          search,
          category,
          era,
          region,
          literaryTradition,
          bilingualOnly,
          availableOnly,
          translator,
          sort,
          page: Number.isNaN(page) ? 1 : page,
          limit: Number.isNaN(limit) ? 24 : limit,
        });
        res.status(200).json(result);
        return;
      }

      const books = await bookService.getAllBooks({
        search,
        category,
        era,
        region,
        literaryTradition,
        bilingualOnly,
        availableOnly,
        translator,
        sort,
      });
      res.status(200).json({
        books,
        pagination: {
          page: 1,
          limit: books.length,
          total: books.length,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: false,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getCategories(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const categories = await bookService.getCategories();
      res.status(200).json({ categories });
    } catch (error) {
      next(error);
    }
  }

  async getFilters(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const search = typeof req.query.search === 'string' ? req.query.search : undefined;
      const category = typeof req.query.category === 'string' ? req.query.category : undefined;
      const era = typeof req.query.era === 'string' ? req.query.era : undefined;
      const region = typeof req.query.region === 'string' ? req.query.region : undefined;
      const literaryTradition =
        typeof req.query.literaryTradition === 'string'
          ? req.query.literaryTradition
          : undefined;
      const availableOnly = req.query.availableOnly === 'true';
      const filters = await bookService.getRoadmapFilters({
        search,
        category,
        era,
        region,
        literaryTradition,
        availableOnly,
      });
      res.status(200).json(filters);
    } catch (error) {
      next(error);
    }
  }

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const book = await bookService.getBookById(req.params.id);
      res.status(200).json({ book });
    } catch (error) {
      next(error);
    }
  }

  async getAvailability(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const prediction = await bookService.predictAvailability(
        req.params.id,
        req.user?.userId
      );
      res.status(200).json({ prediction });
    } catch (error) {
      next(error);
    }
  }

  async lookupMetadata(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = lookupSchema.parse(req.body || {});
      const metadata = await enrichmentService.lookupMetadata(query);
      res.status(200).json({ metadata });
    } catch (error) {
      next(error);
    }
  }
}

export const bookController = new BookController();