import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, verifyRefreshToken } from '../utils/jwt.utils';
import { UserRepository } from '../repositories/user.repository';

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  const refreshToken = req.cookies?.refreshToken;
  const headerUserId = req.headers['x-user-id'] as string;
  const headerUserEmail = req.headers['x-user-email'] as string;
  const headerUserRole = req.headers['x-user-role'] as string;

  console.log(`[AUTH MIDDLEWARE] Processing Request: ${req.method} ${req.originalUrl}`);
  console.log(`[AUTH MIDDLEWARE] Authorization Header Present: ${!!authHeader}`);

  try {
    let user = null;
    let jwtValidationResult = "N/A";
    
    const buildUserObj = (dbUser: any, fallbackId?: string, fallbackEmail?: string, fallbackRole?: string) => {
      const mongoId = dbUser?._id || dbUser?.id || fallbackId || Math.random().toString(36).substring(2, 11);
      const publicId = dbUser?.userId || dbUser?.adminId || fallbackId || mongoId;
      return {
        _id: mongoId,
        id: mongoId,
        userId: publicId,
        adminId: dbUser?.adminId || publicId,
        role: dbUser?.role || fallbackRole || 'CUSTOMER',
        collegeId: dbUser?.collegeId,
        email: dbUser?.email || fallbackEmail || '',
        name: dbUser?.name || 'User'
      };
    };

    // 1. Try custom headers (x-user-id / x-user-email)
    if (headerUserId || headerUserEmail) {
        console.log(`[AUTH MIDDLEWARE] Found custom headers x-user-id: ${headerUserId}, x-user-email: ${headerUserEmail}`);
        const dbUser = await UserRepository.findByLogin(headerUserId || headerUserEmail).catch(() => null);
        if (dbUser) {
            user = buildUserObj(dbUser, headerUserId, headerUserEmail, headerUserRole);
        } else if (headerUserId) {
            user = buildUserObj(null, headerUserId, headerUserEmail, headerUserRole);
        }
        if (user) {
            jwtValidationResult = "Success via custom headers";
        }
    }

    // 2. Try Authorization Bearer token
    if (!user && token) {
        try {
            const decoded: any = verifyAccessToken(token);
            console.log("[Authenticate] Decoded token successfully:", decoded);
            if (decoded && (decoded._id || decoded.id)) {
                const searchId = decoded._id || decoded.id;
                const dbUser = await UserRepository.findById(searchId).catch(() => null);
                console.log("[Authenticate] User found in DB via JWT id:", !!dbUser);
                user = buildUserObj(dbUser, searchId, decoded.email, decoded.role);
                jwtValidationResult = "Success via valid JWT Access Token";
            } else {
                jwtValidationResult = "Invalid token payload (missing ID)";
            }
        } catch (e: any) {
            jwtValidationResult = `Failed: ${e.message || e}`;
            console.error("[Authenticate] Token verification failed:", e);
        }
    }

    // 3. Try Refresh Token cookie
    if (!user && refreshToken) {
        try {
            const decoded: any = verifyRefreshToken(refreshToken);
            if (decoded && (decoded._id || decoded.id)) {
                const searchId = decoded._id || decoded.id;
                const dbUser = await UserRepository.findById(searchId).catch(() => null);
                if (dbUser) {
                    user = buildUserObj(dbUser, searchId, decoded.email, decoded.role);
                    jwtValidationResult = "Success via Refresh Token Cookie";
                }
            }
        } catch (e: any) {
            console.log("[Authenticate] Refresh token verification failed:", e.message || e);
        }
    }

    console.log(`[AUTH MIDDLEWARE] JWT Validation Result: ${jwtValidationResult}`);

    if (!user) {
        console.warn(`[AUTH MIDDLEWARE] Authentication failed: User not resolved. Returning 401`);
        return res.status(401).json({ error: "Authentication required. Please login." });
    }

    console.log(`[AUTH MIDDLEWARE] Authenticated User: ${user.name} (ID: ${user.id}), Role: ${user.role}`);
    (req as any).user = user;
    return next();
  } catch (err: any) {
    console.error(`[Authenticate Middleware] Critical Error:`, err);
    return res.status(401).json({ error: "Authentication failed" });
  }
};

export const verifyDBA = (req: Request, res: Response, next: NextFunction) => {
  const user = (req as any).user;
  if (!user || user.role !== 'DBA') {
    return res.status(403).json({ error: "Access denied. DBA role required." });
  }
  next();
};

export const verifyWriter = (req: Request, res: Response, next: NextFunction) => {
  const user = (req as any).user;
  if (!user || user.role !== 'WRITER') {
    return res.status(403).json({ error: "Access denied. Writer role required." });
  }
  next();
};


