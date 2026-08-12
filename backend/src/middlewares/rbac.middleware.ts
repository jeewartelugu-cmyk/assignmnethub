import { Request, Response, NextFunction } from 'express';
import { UserRole } from '../../../shared/types';

export const verifyRole = (roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    if (!user || !roles.includes(user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }
    next();
  };
};

export const verifyDBA = verifyRole([UserRole.DBA]);
export const verifyWriter = verifyRole([UserRole.WRITER]);
export const verifyCustomer = verifyRole([UserRole.CUSTOMER]);
