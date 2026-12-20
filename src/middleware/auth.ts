import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import {
  isCompanySessionToken,
  verifySessionToken,
  type CompanyTokenPayload,
} from '../lib/auth-tokens.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  companySession?: CompanyTokenPayload;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Yetkisiz erişim: Oturum belirteci eksik.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Yetkisiz erişim: Oturum belirteci boş.' });
    return;
  }

  if (isCompanySessionToken(token)) {
    const session = verifySessionToken(token);
    if (!session) {
      res.status(401).json({ error: 'Firma oturumunuz sona erdi. Lütfen tekrar giriş yapın.' });
      return;
    }
    req.companySession = session;
    next();
    return;
  }

  try {
    req.user = await adminAuth.verifyIdToken(token);
    next();
    return;
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Oturum doğrulanamadı. Lütfen yeniden giriş yapın.' });
    return;
  }
};
