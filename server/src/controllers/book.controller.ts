import { Request, Response, NextFunction } from 'express';
import { bookService } from '../services/book.service';

export class BookController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const search = typeof req.query.search === 'string' ? req.query.search : undefined;
      const category = typeof req.query.category === 'string' ? req.query.category : undefined;
      const books = await bookService.getAllBooks({ search, category });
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