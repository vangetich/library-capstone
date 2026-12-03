import { Request, Response, NextFunction } from 'express';
import { bookService } from '../services/book.service';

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
      const translator =
        typeof req.query.translator === 'string' ? req.query.translator : undefined;
      const sortRaw = typeof req.query.sort === 'string' ? req.query.sort : undefined;
      const sort =
        sortRaw === 'callNumber' || sortRaw === 'chronology' || sortRaw === 'author'
          ? sortRaw
          : undefined;

      const books = await bookService.getAllBooks({
        search,
        category,
        era,
        region,
        literaryTradition,
        bilingualOnly,
        translator,
        sort,
      });
      res.status(200).json({ books });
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
      const filters = await bookService.getRoadmapFilters({
        search,
        category,
        era,
        region,
        literaryTradition,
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
}

export const bookController = new BookController();