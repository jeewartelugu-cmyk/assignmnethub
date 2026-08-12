import jwt from 'jsonwebtoken';

const ACCESS_TOKEN_SECRET = process.env.JWT_SECRET || 'access_secret';
const REFRESH_TOKEN_SECRET = process.env.JWT_REFRESH_SECRET || 'refresh_secret';

export const generateAccessToken = (user: any) => {
  return jwt.sign({ id: user.id, role: user.role, collegeId: user.collegeId }, ACCESS_TOKEN_SECRET, { expiresIn: '15m' });
};

const getSessionTtlDays = (): number => {
  const envVal = process.env.SESSION_TTL_DAYS || process.env.REMEMBER_ME_DAYS;
  const parsed = envVal ? parseInt(envVal, 10) : 30;
  return !isNaN(parsed) && parsed > 0 ? parsed : 30;
};

// rememberMe=true issues a long-lived refresh token (configurable via SESSION_TTL_DAYS, default 30 days)
// so the user stays logged in across browser/app restarts.
export const generateRefreshToken = (user: any, rememberMe: boolean = false) => {
  const days = getSessionTtlDays();
  return jwt.sign({ id: user.id, rememberMe: !!rememberMe }, REFRESH_TOKEN_SECRET, { expiresIn: rememberMe ? `${days}d` : '1d' });
};

export const getRememberMeMaxAgeMs = (): number => {
  return getSessionTtlDays() * 24 * 60 * 60 * 1000;
};

export const REFRESH_TOKEN_MAX_AGE_MS = {
  get REMEMBER_ME() { return getRememberMeMaxAgeMs(); },
  DEFAULT: 24 * 60 * 60 * 1000,
};

export const verifyAccessToken = (token: string) => {
  return jwt.verify(token, ACCESS_TOKEN_SECRET);
};

export const verifyRefreshToken = (token: string) => {
  return jwt.verify(token, REFRESH_TOKEN_SECRET);
};
