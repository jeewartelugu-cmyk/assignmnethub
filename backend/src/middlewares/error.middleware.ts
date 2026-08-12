import { Request, Response, NextFunction } from 'express';
import { errorResponse } from '../utils/response.util';

export const errorMiddleware = (err: any, req: Request, res: Response, next: NextFunction) => {
  console.error(err);
  return errorResponse(res, err.message || 'Internal Server Error', err.errors || null, err.status || 500);
};
