import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

const PORT = 3000;
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
let activeSessionSecret =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32
    ? process.env.SESSION_SECRET
    : '';

import {
  UPLOADS_DIR,
  addCustomLaptop,
  closeDatabase,
  createDeliveryRequest,
  createInquiry,
  createTrainingRegistration,
  createUser,
  deleteCustomLaptop,
  findUserByEmail,
  findUserByPhone,
  getAdminRecordsSummary,
  getCatalogData,
  getDatabaseHealth,
  getOrCreateSessionSecret,
  getStoreConfig,
  getUserDeliveryRequests,
  getUserInquiries,
  getUserTrainingRegistrations,
  initializeDatabase,
  mergeCustomPrices,
  resetCustomPrices,
  setAdminPasscodeHash,
  setRequireVisitorLogin,
  updateCustomLaptop,
  updateUserLoginPrefs,
  type StoredDeliveryRequest,
  type StoredInquiry,
  type StoredLaptop,
  type StoredTrainingRegistration,
  type StoredUser,
} from './server/db.ts';

interface PublicUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  country?: string;
  countryCode?: string;
  language?: string;
}

interface TokenPayload {
  sub: string;
  email: string;
  phone?: string;
  country?: string;
  countryCode?: string;
  language?: string;
  name: string;
  role?: 'user' | 'admin';
  exp: number;
}

interface AuthenticatedRequest extends Request {
  authUser?: PublicUser;
}

type AsyncRouteHandler = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => Promise<void> | void;

function asyncHandler(fn: AsyncRouteHandler) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuffer = Buffer.from(keyHex, 'hex');
    const derivedBuffer = crypto.scryptSync(password, salt, 64);
    if (keyBuffer.length !== derivedBuffer.length) return false;
    return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
  } catch {
    return false;
  }
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function normalizePhone(raw: string, countryCode = '+234'): string {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';

  const dialDigits = countryCode.replace(/\D/g, '');
  const hasIntlPrefix = trimmed.startsWith('+') || trimmed.startsWith('00');
  const intlDigits = trimmed.startsWith('00') ? digits.replace(/^00+/, '') : digits;

  if (hasIntlPrefix) {
    if (
      dialDigits &&
      intlDigits.startsWith(`${dialDigits}0`) &&
      intlDigits.length > dialDigits.length + 6
    ) {
      return `${dialDigits}${intlDigits.slice(dialDigits.length + 1)}`;
    }
    return intlDigits;
  }

  if (dialDigits) {
    if (digits.startsWith(`${dialDigits}0`) && digits.length > dialDigits.length + 6) {
      return `${dialDigits}${digits.slice(dialDigits.length + 1)}`;
    }
    if (digits.startsWith(dialDigits) && digits.length >= dialDigits.length + 7) {
      return digits;
    }
    const localDigits = digits.replace(/^0+/, '');
    return `${dialDigits}${localDigits}`;
  }

  if (digits.length === 11 && digits.startsWith('0')) {
    return `234${digits.slice(1)}`;
  }
  return digits;
}

function buildPhoneCandidates(raw: string, countryCode = '+234'): string[] {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return [];

  const candidates = new Set<string>();
  const primary = normalizePhone(raw, countryCode);
  if (primary.length >= 7) candidates.add(primary);
  if (digits.length >= 7) candidates.add(digits);

  const withoutIntlZero = digits.replace(/^00+/, '');
  if (withoutIntlZero.length >= 7) candidates.add(withoutIntlZero);

  const localOnly = digits.replace(/^0+/, '');
  if (localOnly.length >= 7) candidates.add(localOnly);

  const dialDigits = countryCode.replace(/\D/g, '');
  if (dialDigits && localOnly.length >= 7) {
    if (localOnly.startsWith(dialDigits) && localOnly.length >= dialDigits.length + 7) {
      const strippedDial = localOnly.slice(dialDigits.length).replace(/^0+/, '');
      if (strippedDial.length >= 7) {
        candidates.add(strippedDial);
        candidates.add(`${dialDigits}${strippedDial}`);
      }
    } else {
      candidates.add(`${dialDigits}${localOnly}`);
    }
  }

  // Handle common 10/11-digit Nigerian mobile numbers entered regardless of selected dial prefix
  if (/^[789][01]\d{8}$/.test(localOnly)) {
    candidates.add(`234${localOnly}`);
    candidates.add(`0${localOnly}`);
  }

  return Array.from(candidates);
}

function logAuthEvent(
  route: string,
  status: number,
  reason: string,
  meta: Record<string, string | number | boolean> = {}
): void {
  console.warn('[auth]', JSON.stringify({ route, status, reason, ...meta }));
}

function formatDisplayPhone(rawPhone: string, countryCode: string): string {
  const trimmed = rawPhone.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('+')) return trimmed;
  const cleanCode = countryCode.trim().startsWith('+') ? countryCode.trim() : `+${countryCode.replace(/\D/g, '')}`;
  const cleanNumber = trimmed.replace(/\s+/g, ' ');
  return cleanCode && cleanCode !== '+' ? `${cleanCode} ${cleanNumber}` : cleanNumber;
}

function signToken(user: PublicUser, role: 'user' | 'admin' = 'user'): string {
  if (!activeSessionSecret) {
    throw new Error('Session signing secret is not initialized.');
  }
  const payload: TokenPayload = {
    sub: user.id,
    email: user.email,
    phone: user.phone,
    country: user.country,
    countryCode: user.countryCode,
    language: user.language,
    name: user.name,
    role,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', activeSessionSecret)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifyTokenPayload(token: string): TokenPayload | null {
  if (!activeSessionSecret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const expectedSignature = crypto
    .createHmac('sha256', activeSessionSecret)
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expectedSignature, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as TokenPayload;
    if (
      !payload.sub ||
      typeof payload.email !== 'string' ||
      !payload.name ||
      typeof payload.exp !== 'number'
    ) {
      return null;
    }
    if (Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function extractBearerPayload(req: Request): TokenPayload | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  return verifyTokenPayload(token);
}

function extractBearerUser(req: Request): PublicUser | null {
  const payload = extractBearerPayload(req);
  if (!payload) return null;
  return {
    id: payload.sub,
    email: payload.email,
    phone: typeof payload.phone === 'string' ? payload.phone : '',
    country: typeof payload.country === 'string' ? payload.country : 'Nigeria',
    countryCode: typeof payload.countryCode === 'string' ? payload.countryCode : '+234',
    language: typeof payload.language === 'string' ? payload.language : 'en',
    name: payload.name,
  };
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.authUser = user;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const payload = extractBearerPayload(req);
  if (!payload || payload.role !== 'admin') {
    res.status(401).json({ error: 'Owner passcode required to update store catalog.' });
    return;
  }
  req.authUser = {
    id: payload.sub,
    email: payload.email,
    phone: typeof payload.phone === 'string' ? payload.phone : '',
    name: payload.name,
  };
  next();
}

function isValidLaptopImageUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) return false;
  if (/^\/uploads\/[a-f0-9-]{36}\.(png|jpg|webp)$/.test(trimmed)) {
    return true;
  }
  if (/^\/src\/assets\/images\/[a-zA-Z0-9._-]+\.(png|jpg|jpeg|webp)$/.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function detectImageExtension(buffer: Buffer, declaredMime: string): 'png' | 'jpg' | 'webp' | null {
  if (
    declaredMime === 'image/png' &&
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }
  if (
    declaredMime === 'image/jpeg' &&
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'jpg';
  }
  if (
    declaredMime === 'image/webp' &&
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function stripInvisibleChars(value: string): string {
  return value.replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '').trim();
}

function getSafeBody(req: Request): Record<string, unknown> {
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string' && req.body.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(req.body);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return {};
    }
  }
  return {};
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function startServer() {
  await initializeDatabase();
  if (!activeSessionSecret) {
    activeSessionSecret = await getOrCreateSessionSecret();
  }

  const app = express();
  app.set('trust proxy', 1);
  app.use(
    '/api/admin/uploads',
    express.json({
      limit: '6mb',
      type: ['application/json', 'application/*+json', 'text/plain'],
    })
  );
  app.use(
    express.json({
      limit: '64kb',
      type: ['application/json', 'application/*+json', 'text/plain'],
    })
  );

  app.get(
    '/api/health',
    asyncHandler(async (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-store');
      const dbHealth = await getDatabaseHealth();
      res.status(dbHealth.connected ? 200 : 503).json({
        ok: dbHealth.connected,
        ...dbHealth,
      });
    })
  );

  app.post(
    '/api/auth/register',
    asyncHandler(async (req: Request, res: Response) => {
      const body = getSafeBody(req);
      const rawName = typeof body.name === 'string' ? stripInvisibleChars(body.name) : '';
      const rawEmail =
        typeof body.email === 'string'
          ? stripInvisibleChars(body.email).replace(/\s+/g, '').toLowerCase()
          : '';
      const rawPhone = typeof body.phone === 'string' ? stripInvisibleChars(body.phone) : '';
      const rawCountry =
        typeof body.country === 'string' && body.country.trim()
          ? body.country.trim().slice(0, 80)
          : 'Nigeria';
      const rawCountryCode =
        typeof body.countryCode === 'string' && /^\+\d{1,5}$/.test(body.countryCode.trim())
          ? body.countryCode.trim()
          : '+234';
      const rawLanguage =
        typeof body.language === 'string' && /^[a-z]{2,5}$/i.test(body.language.trim())
          ? body.language.trim().toLowerCase()
          : 'en';
      const rawPassword = typeof body.password === 'string' ? body.password : '';
      const phoneNormalized = rawPhone ? normalizePhone(rawPhone, rawCountryCode) : '';

      if (rawName.length < 2 || rawName.length > 80) {
        res.status(400).json({ error: 'Please enter your full name (2 to 80 characters).' });
        return;
      }
      if (!rawEmail && !rawPhone) {
        res.status(400).json({ error: 'Please enter an email address or phone number.' });
        return;
      }
      if (rawEmail && (!EMAIL_PATTERN.test(rawEmail) || rawEmail.length > 120)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (rawPhone && (phoneNormalized.length < 7 || phoneNormalized.length > 16)) {
        res.status(400).json({ error: 'Please enter a valid phone number (at least 7 digits).' });
        return;
      }
      if (rawPassword.length < 8 || rawPassword.length > 128) {
        res.status(400).json({ error: 'Password must be at least 8 characters long.' });
        return;
      }

      if (rawEmail && (await findUserByEmail(rawEmail))) {
        res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
        return;
      }
      const phoneCandidates = rawPhone ? buildPhoneCandidates(rawPhone, rawCountryCode) : [];
      if (phoneCandidates.length > 0 && (await findUserByPhone(phoneCandidates))) {
        res
          .status(409)
          .json({ error: 'An account with this phone number already exists. Please sign in.' });
        return;
      }

      const formattedPhone = rawPhone ? formatDisplayPhone(rawPhone, rawCountryCode) : '';

      const newUser: StoredUser = {
        id: crypto.randomUUID(),
        name: rawName,
        email: rawEmail,
        phone: formattedPhone,
        phoneNormalized,
        country: rawCountry,
        countryCode: rawCountryCode,
        language: rawLanguage,
        passwordHash: hashPassword(rawPassword),
        createdAt: new Date().toISOString(),
      };

      await createUser(newUser);

      const publicUser: PublicUser = {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        country: newUser.country,
        countryCode: newUser.countryCode,
        language: newUser.language,
      };
      const token = signToken(publicUser, 'user');
      res.status(201).json({ token, user: publicUser });
    })
  );

  app.post(
    '/api/auth/login',
    asyncHandler(async (req: Request, res: Response) => {
      const body = getSafeBody(req);
      const rawIdentifier =
        typeof body.identifier === 'string'
          ? stripInvisibleChars(body.identifier)
          : typeof body.email === 'string'
          ? stripInvisibleChars(body.email)
          : '';
      const rawCountry =
        typeof body.country === 'string' && body.country.trim()
          ? body.country.trim().slice(0, 80)
          : '';
      const rawCountryCode =
        typeof body.countryCode === 'string' && /^\+\d{1,5}$/.test(body.countryCode.trim())
          ? body.countryCode.trim()
          : '+234';
      const rawLanguage =
        typeof body.language === 'string' && /^[a-z]{2,5}$/i.test(body.language.trim())
          ? body.language.trim().toLowerCase()
          : '';
      const rawPassword = typeof body.password === 'string' ? body.password : '';

      if (!rawIdentifier || !rawPassword) {
        logAuthEvent('/api/auth/login', 400, 'missing_fields', {
          hasIdentifier: Boolean(rawIdentifier),
          hasPassword: Boolean(rawPassword),
        });
        res
          .status(400)
          .json({ error: 'Please enter your email or phone number and password.' });
        return;
      }

      const isEmail = rawIdentifier.includes('@');
      let matched: StoredUser | null = null;

      if (isEmail) {
        const normalizedEmail = rawIdentifier.replace(/\s+/g, '').toLowerCase();
        if (!EMAIL_PATTERN.test(normalizedEmail)) {
          logAuthEvent('/api/auth/login', 400, 'invalid_email_format', { isEmail: true });
          res.status(400).json({ error: 'Please enter a valid email address or phone number.' });
          return;
        }
        matched = await findUserByEmail(normalizedEmail);
      } else {
        const rawDigits = rawIdentifier.replace(/\D/g, '');
        const phoneCandidates = buildPhoneCandidates(rawIdentifier, rawCountryCode);
        if (rawDigits.length < 7 || phoneCandidates.length === 0) {
          logAuthEvent('/api/auth/login', 400, 'invalid_phone_format', {
            isEmail: false,
            digitCount: rawDigits.length,
            countryCode: rawCountryCode,
          });
          res.status(400).json({ error: 'Please enter a valid email address or phone number.' });
          return;
        }
        matched = await findUserByPhone(phoneCandidates);
      }

      if (!matched) {
        logAuthEvent('/api/auth/login', 401, 'account_not_found', {
          isEmail,
          countryCode: rawCountryCode,
        });
        res.status(401).json({ error: 'Invalid email/phone or password.' });
        return;
      }

      if (!verifyPassword(rawPassword, matched.passwordHash)) {
        logAuthEvent('/api/auth/login', 401, 'invalid_password', {
          isEmail,
          countryCode: rawCountryCode,
        });
        res.status(401).json({ error: 'Invalid email/phone or password.' });
        return;
      }

      const needsPrefsUpdate = Boolean(
        rawCountry || rawLanguage || (rawCountryCode && !matched.countryCode)
      );
      if (needsPrefsUpdate) {
        const prefsToSave: { country?: string; language?: string; countryCode?: string } = {};
        if (rawCountry) {
          matched.country = rawCountry;
          prefsToSave.country = rawCountry;
        }
        if (rawLanguage) {
          matched.language = rawLanguage;
          prefsToSave.language = rawLanguage;
        }
        if (rawCountryCode && !matched.countryCode) {
          matched.countryCode = rawCountryCode;
          prefsToSave.countryCode = rawCountryCode;
        }
        try {
          await updateUserLoginPrefs(matched.id, prefsToSave);
        } catch (writeErr) {
          console.warn(
            '[auth] Non-fatal metadata save error during login:',
            writeErr instanceof Error ? writeErr.message : 'unknown'
          );
        }
      }

      const publicUser: PublicUser = {
        id: matched.id,
        name: matched.name,
        email: matched.email,
        phone: matched.phone || '',
        country: matched.country || 'Nigeria',
        countryCode: matched.countryCode || rawCountryCode || '+234',
        language: matched.language || rawLanguage || 'en',
      };
      const token = signToken(publicUser, 'user');
      res.json({ token, user: publicUser });
    })
  );

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.authUser });
  });

  app.get(
    '/api/access-config',
    asyncHandler(async (_req: Request, res: Response) => {
      const config = await getStoreConfig();
      res.json({ requireVisitorLogin: config.requireVisitorLogin });
    })
  );

  app.put(
    '/api/admin/access-config',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const body = getSafeBody(req);
      if (typeof body.requireVisitorLogin !== 'boolean') {
        res.status(400).json({ error: 'Invalid visitor login toggle value.' });
        return;
      }
      const requireVisitorLogin = await setRequireVisitorLogin(body.requireVisitorLogin);
      res.json({ requireVisitorLogin });
    })
  );

  // Catalog Endpoint (requires authenticated visitor or owner when visitor gate is enabled)
  app.get(
    '/api/catalog',
    asyncHandler(async (req: Request, res: Response) => {
      const config = await getStoreConfig();
      if (config.requireVisitorLogin && !extractBearerPayload(req)) {
        res.status(401).json({ error: 'Please sign in first to view the catalog.' });
        return;
      }
      const catalog = await getCatalogData();
      res.json(catalog);
    })
  );

  // Owner / Store Manager Authentication
  app.get(
    '/api/admin/status',
    asyncHandler(async (_req: Request, res: Response) => {
      const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
      const config = await getStoreConfig();
      res.json({
        configured: Boolean(envPasscode) || Boolean(config.adminPasscodeHash),
        usingEnvPasscode: Boolean(envPasscode),
      });
    })
  );

  app.get('/api/admin/verify', requireAdmin, (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post(
    '/api/admin/claim',
    asyncHandler(async (req: Request, res: Response) => {
      const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
      const config = await getStoreConfig();
      if (envPasscode || config.adminPasscodeHash) {
        res.status(409).json({ error: 'Owner passcode is already set. Please sign in.' });
        return;
      }

      const body = getSafeBody(req);
      const passcode = typeof body.passcode === 'string' ? stripInvisibleChars(body.passcode) : '';
      if (passcode.length < 6 || passcode.length > 128) {
        res.status(400).json({ error: 'Passcode must be between 6 and 128 characters.' });
        return;
      }

      await setAdminPasscodeHash(hashPassword(passcode));

      const token = signToken(
        { id: 'owner-admin', email: 'owner@mmtechsolution', phone: '', name: 'Store Owner' },
        'admin'
      );
      res.status(201).json({ token });
    })
  );

  const adminAttemptTracker = new Map<string, { count: number; lockUntil: number }>();
  const MAX_ADMIN_ATTEMPTS = 5;
  const ADMIN_LOCK_WINDOW_MS = 15 * 60 * 1000;

  app.post(
    '/api/admin/login',
    asyncHandler(async (req: Request, res: Response) => {
      const clientIp =
        req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() ||
        req.ip ||
        req.socket.remoteAddress ||
        'client';

      const tracker = adminAttemptTracker.get(clientIp);
      const now = Date.now();
      if (tracker && tracker.lockUntil > now) {
        const minutesLeft = Math.max(1, Math.ceil((tracker.lockUntil - now) / 60000));
        res.status(429).json({
          error: `Too many wrong passcode attempts. Access locked for ${minutesLeft} minute(s).`,
        });
        return;
      }

      const body = getSafeBody(req);
      const passcode = typeof body.passcode === 'string' ? stripInvisibleChars(body.passcode) : '';
      if (!passcode) {
        res.status(400).json({ error: 'Please enter the owner passcode.' });
        return;
      }

      const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
      const config = await getStoreConfig();

      let isValid = false;
      if (config.adminPasscodeHash) {
        isValid = verifyPassword(passcode, config.adminPasscodeHash);
      } else if (envPasscode) {
        isValid = timingSafeCompareStrings(passcode, envPasscode);
      } else {
        res.status(409).json({ error: 'Owner passcode has not been set up yet.' });
        return;
      }

      if (!isValid) {
        const nextCount = (tracker && tracker.lockUntil <= now ? tracker.count : 0) + 1;
        const lockUntil = nextCount >= MAX_ADMIN_ATTEMPTS ? now + ADMIN_LOCK_WINDOW_MS : 0;
        adminAttemptTracker.set(clientIp, { count: nextCount, lockUntil });
        res.status(401).json({
          error:
            lockUntil > 0
              ? 'Too many wrong passcode attempts. Access locked for 15 minutes.'
              : 'Invalid owner passcode. Restricted to website owner only.',
        });
        return;
      }

      adminAttemptTracker.delete(clientIp);
      const token = signToken(
        { id: 'owner-admin', email: 'owner@mmtechsolution', phone: '', name: 'Store Owner' },
        'admin'
      );
      res.json({ token });
    })
  );

  app.put(
    '/api/admin/passcode',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const body = getSafeBody(req);
      const newPasscode =
        typeof body.newPasscode === 'string' ? stripInvisibleChars(body.newPasscode) : '';
      if (newPasscode.length < 6 || newPasscode.length > 128) {
        res.status(400).json({ error: 'New passcode must be between 6 and 128 characters.' });
        return;
      }

      await setAdminPasscodeHash(hashPassword(newPasscode));

      const token = signToken(
        { id: 'owner-admin', email: 'owner@mmtechsolution', phone: '', name: 'Store Owner' },
        'admin'
      );
      res.json({ ok: true, token });
    })
  );

  // Owner Price & Laptop Catalog Management
  app.put(
    '/api/admin/prices',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const body = getSafeBody(req);
      const rawPrices = body.prices;
      if (!rawPrices || typeof rawPrices !== 'object' || Array.isArray(rawPrices)) {
        res.status(400).json({ error: 'Invalid prices payload.' });
        return;
      }

      const sanitized: Record<string, string> = {};
      for (const [key, val] of Object.entries(rawPrices as Record<string, unknown>)) {
        if (!/^[a-z0-9-]{1,64}$/.test(key)) {
          res.status(400).json({ error: 'Invalid item identifier in price list.' });
          return;
        }
        if (typeof val !== 'string') {
          res.status(400).json({ error: 'Price values must be text.' });
          return;
        }
        const trimmed = val.trim();
        if (trimmed.length > 0) {
          if (trimmed.length > 40) {
            res.status(400).json({ error: 'Price label must be 40 characters or less.' });
            return;
          }
          sanitized[key] = trimmed;
        }
      }

      const customPrices = await mergeCustomPrices(sanitized);
      res.json({ customPrices });
    })
  );

  app.post(
    '/api/admin/prices/reset',
    requireAdmin,
    asyncHandler(async (_req: Request, res: Response) => {
      const customPrices = await resetCustomPrices();
      res.json({ customPrices });
    })
  );

  app.post('/api/admin/uploads', requireAdmin, (req: Request, res: Response) => {
    const body = getSafeBody(req);
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
    const dataBase64Raw = typeof body.dataBase64 === 'string' ? body.dataBase64.trim() : '';

    const cleanBase64 = dataBase64Raw.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    if (!cleanBase64 || cleanBase64.length > 5_600_000) {
      res.status(400).json({ error: 'Image must be a valid PNG, JPEG, or WebP file under 4 MB.' });
      return;
    }

    const buffer = Buffer.from(cleanBase64, 'base64');
    if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) {
      res.status(400).json({ error: 'Image size must be under 4 MB.' });
      return;
    }

    const ext = detectImageExtension(buffer, mimeType);
    if (!ext) {
      res.status(400).json({ error: 'Only PNG, JPEG, or WebP images are supported.' });
      return;
    }

    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }

    const fileName = `${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, fileName);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload file path.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ imageUrl: `/uploads/${fileName}` });
  });

  app.post(
    '/api/admin/laptops',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const body = getSafeBody(req);
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const category = typeof body.category === 'string' ? body.category.trim() : '';
      const defaultPrice =
        typeof body.defaultPrice === 'string' ? body.defaultPrice.trim() : '';
      const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
      const singleImage = typeof body.image === 'string' ? body.image.trim() : '';
      const rawImages = Array.isArray(body.images)
        ? body.images
            .filter((item): item is string => typeof item === 'string')
            .map((item) => item.trim())
            .filter((item) => item.length > 0)
        : [];
      const images = Array.from(
        new Set(
          rawImages.length > 0
            ? singleImage && !rawImages.includes(singleImage)
              ? [singleImage, ...rawImages]
              : rawImages
            : singleImage
            ? [singleImage]
            : []
        )
      ).slice(0, 4);
      const isNewArrival = body.isNewArrival !== false;
      const rawSpecs = Array.isArray(body.specs) ? body.specs : [];
      const specs = rawSpecs
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
        .slice(0, 6);

      if (name.length < 2 || name.length > 100) {
        res.status(400).json({ error: 'Please enter the laptop model name.' });
        return;
      }
      if (category.length < 2 || category.length > 60) {
        res.status(400).json({ error: 'Please enter the brand or category (e.g. HP Business Laptop).' });
        return;
      }
      if (defaultPrice.length < 1 || defaultPrice.length > 40) {
        res.status(400).json({ error: 'Please enter the laptop price.' });
        return;
      }
      if (summary.length < 5 || summary.length > 400) {
        res.status(400).json({ error: 'Please enter a short description of the laptop.' });
        return;
      }
      if (images.length === 0 || !images.every((url) => isValidLaptopImageUrl(url))) {
        res.status(400).json({
          error: 'Please upload 1 to 4 valid laptop photos (PNG, JPEG, WebP) or https:// image URLs.',
        });
        return;
      }
      if (specs.length === 0) {
        res.status(400).json({ error: 'Please provide at least one hardware specification.' });
        return;
      }

      const laptop: StoredLaptop = {
        id: `laptop-${crypto.randomUUID().slice(0, 8)}`,
        name,
        category,
        image: images[0],
        images,
        imageAlt: `${name} — ${category} available at M.M TECH SOLUTION`,
        defaultPrice,
        summary,
        specs,
        isCustom: true,
        isNewArrival,
        createdAt: new Date().toISOString(),
      };

      await addCustomLaptop(laptop);
      res.status(201).json({ laptop });
    })
  );

  app.put(
    '/api/admin/laptops/:id',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const id = req.params.id;
      if (!/^[a-z0-9-]{1,64}$/.test(id)) {
        res.status(400).json({ error: 'Invalid laptop ID.' });
        return;
      }

      const body = getSafeBody(req);
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const category = typeof body.category === 'string' ? body.category.trim() : '';
      const defaultPrice =
        typeof body.defaultPrice === 'string' ? body.defaultPrice.trim() : '';
      const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
      const singleImage = typeof body.image === 'string' ? body.image.trim() : '';
      const rawImages = Array.isArray(body.images)
        ? body.images
            .filter((item): item is string => typeof item === 'string')
            .map((item) => item.trim())
            .filter((item) => item.length > 0)
        : [];
      const images = Array.from(
        new Set(
          rawImages.length > 0
            ? singleImage && !rawImages.includes(singleImage)
              ? [singleImage, ...rawImages]
              : rawImages
            : singleImage
            ? [singleImage]
            : []
        )
      ).slice(0, 4);
      const isNewArrival = body.isNewArrival !== false;
      const rawSpecs = Array.isArray(body.specs) ? body.specs : [];
      const specs = rawSpecs
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
        .slice(0, 6);

      if (name.length < 2 || name.length > 100) {
        res.status(400).json({ error: 'Please enter the laptop model name.' });
        return;
      }
      if (category.length < 2 || category.length > 60) {
        res.status(400).json({ error: 'Please enter the brand or category (e.g. HP Business Laptop).' });
        return;
      }
      if (defaultPrice.length < 1 || defaultPrice.length > 40) {
        res.status(400).json({ error: 'Please enter the laptop price.' });
        return;
      }
      if (summary.length < 5 || summary.length > 400) {
        res.status(400).json({ error: 'Please enter a short description of the laptop.' });
        return;
      }
      if (images.length === 0 || !images.every((url) => isValidLaptopImageUrl(url))) {
        res.status(400).json({
          error: 'Please upload 1 to 4 valid laptop photos (PNG, JPEG, WebP) or https:// image URLs.',
        });
        return;
      }
      if (specs.length === 0) {
        res.status(400).json({ error: 'Please provide at least one hardware specification.' });
        return;
      }

      const result = await updateCustomLaptop(id, {
        name,
        category,
        image: images[0],
        images,
        imageAlt: `${name} — ${category} available at M.M TECH SOLUTION`,
        defaultPrice,
        summary,
        specs,
        isNewArrival,
      });

      if (!result) {
        res.status(404).json({ error: 'Laptop not found.' });
        return;
      }

      const prevImages = new Set(
        [
          ...(Array.isArray(result.previous.images) ? result.previous.images : []),
          result.previous.image,
        ].filter(Boolean)
      );
      const nextImages = new Set(images);
      for (const oldUrl of prevImages) {
        if (!nextImages.has(oldUrl) && oldUrl.startsWith('/uploads/')) {
          const fileName = oldUrl.slice('/uploads/'.length);
          if (/^[a-f0-9-]{36}\.(png|jpg|webp)$/.test(fileName)) {
            const filePath = path.resolve(UPLOADS_DIR, fileName);
            if (filePath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(filePath)) {
              fs.unlinkSync(filePath);
            }
          }
        }
      }

      res.json({ laptop: result.updated });
    })
  );

  app.delete(
    '/api/admin/laptops/:id',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const id = req.params.id;
      if (!/^[a-z0-9-]{1,64}$/.test(id)) {
        res.status(400).json({ error: 'Invalid laptop ID.' });
        return;
      }

      const target = await deleteCustomLaptop(id);
      if (!target) {
        res.status(404).json({ error: 'Laptop not found.' });
        return;
      }

      const allTargetImages = Array.from(
        new Set([...(Array.isArray(target.images) ? target.images : []), target.image].filter(Boolean))
      );
      for (const imgUrl of allTargetImages) {
        if (imgUrl.startsWith('/uploads/')) {
          const fileName = imgUrl.slice('/uploads/'.length);
          if (/^[a-f0-9-]{36}\.(png|jpg|webp)$/.test(fileName)) {
            const filePath = path.resolve(UPLOADS_DIR, fileName);
            if (filePath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(filePath)) {
              fs.unlinkSync(filePath);
            }
          }
        }
      }

      res.json({ deletedId: id });
    })
  );

  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const filename = req.params.filename;
    if (!/^[a-f0-9-]{36}\.(png|jpg|webp)$/.test(filename)) {
      res.status(404).end();
      return;
    }
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(targetPath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(targetPath);
  });

  app.get(
    '/api/admin/records',
    requireAdmin,
    asyncHandler(async (_req: Request, res: Response) => {
      const summary = await getAdminRecordsSummary();
      res.json(summary);
    })
  );

  app.get(
    '/api/inquiries',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
      const userId = req.authUser?.id;
      if (!userId) {
        res.status(401).json({ error: 'Authentication required. Please sign in.' });
        return;
      }
      const userInquiries = await getUserInquiries(userId);
      res.json({ inquiries: userInquiries });
    })
  );

  app.post(
    '/api/inquiries',
    asyncHandler(async (req: Request, res: Response) => {
      const body = getSafeBody(req);
      const contactName = typeof body.contactName === 'string' ? body.contactName.trim() : '';
      const contactEmail =
        typeof body.contactEmail === 'string' ? body.contactEmail.trim().toLowerCase() : '';
      const selectionName =
        typeof body.selectionName === 'string' ? body.selectionName.trim() : '';
      const priceDisplay =
        typeof body.priceDisplay === 'string' ? body.priceDisplay.trim() : '[Price]';
      const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 500) : '';

      if (contactName.length < 2 || contactName.length > 80) {
        res.status(400).json({ error: 'Please enter your full name.' });
        return;
      }
      if (!EMAIL_PATTERN.test(contactEmail) || contactEmail.length > 120) {
        res.status(400).json({ error: 'Please enter a valid work email address.' });
        return;
      }
      if (selectionName.length < 2 || selectionName.length > 100) {
        res.status(400).json({ error: 'Please choose a workstation or laptop configuration.' });
        return;
      }

      const authUser = extractBearerUser(req);

      const inquiry: StoredInquiry = {
        id: crypto.randomUUID(),
        userId: authUser ? authUser.id : null,
        contactName,
        contactEmail,
        selectionName,
        priceDisplay: priceDisplay.slice(0, 40) || '[Price]',
        notes,
        createdAt: new Date().toISOString(),
      };

      await createInquiry(inquiry);
      res.status(201).json({ inquiry });
    })
  );

  app.get(
    '/api/training-registrations',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
      const userId = req.authUser?.id;
      if (!userId) {
        res.status(401).json({ error: 'Authentication required. Please sign in.' });
        return;
      }
      const registrations = await getUserTrainingRegistrations(userId);
      res.json({ registrations });
    })
  );

  app.post(
    '/api/training-registrations',
    asyncHandler(async (req: Request, res: Response) => {
      const body = getSafeBody(req);
      const parentName = typeof body.parentName === 'string' ? body.parentName.trim() : '';
      const parentEmail =
        typeof body.parentEmail === 'string' ? body.parentEmail.trim().toLowerCase() : '';
      const parentPhone = typeof body.parentPhone === 'string' ? body.parentPhone.trim() : '';
      const childName = typeof body.childName === 'string' ? body.childName.trim() : '';
      const childAge =
        typeof body.childAge === 'number'
          ? body.childAge
          : Number.parseInt(String(body.childAge ?? ''), 10);
      const program = typeof body.program === 'string' ? body.program.trim() : '';
      const schedule = typeof body.schedule === 'string' ? body.schedule.trim() : '';
      const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 500) : '';

      if (parentName.length < 2 || parentName.length > 80) {
        res.status(400).json({ error: 'Please enter the parent or guardian full name.' });
        return;
      }
      if (!EMAIL_PATTERN.test(parentEmail) || parentEmail.length > 120) {
        res.status(400).json({ error: 'Please enter a valid parent email address.' });
        return;
      }
      if (parentPhone.length < 6 || parentPhone.length > 25) {
        res.status(400).json({ error: 'Please enter a valid parent phone or WhatsApp number.' });
        return;
      }
      if (childName.length < 2 || childName.length > 80) {
        res.status(400).json({ error: 'Please enter the child’s full name.' });
        return;
      }
      if (!Number.isInteger(childAge) || childAge < 5 || childAge > 18) {
        res.status(400).json({ error: 'Please enter a child age between 5 and 18.' });
        return;
      }
      if (program.length < 2 || program.length > 100) {
        res.status(400).json({ error: 'Please select a computer training program.' });
        return;
      }
      if (schedule.length < 2 || schedule.length > 60) {
        res.status(400).json({ error: 'Please select a preferred class schedule.' });
        return;
      }

      const authUser = extractBearerUser(req);

      const registration: StoredTrainingRegistration = {
        id: crypto.randomUUID(),
        userId: authUser ? authUser.id : null,
        parentName,
        parentEmail,
        parentPhone,
        childName,
        childAge,
        program,
        schedule,
        notes,
        createdAt: new Date().toISOString(),
      };

      await createTrainingRegistration(registration);
      res.status(201).json({ registration });
    })
  );

  app.get(
    '/api/delivery-requests',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
      const userId = req.authUser?.id;
      if (!userId) {
        res.status(401).json({ error: 'Authentication required. Please sign in.' });
        return;
      }
      const deliveryRequests = await getUserDeliveryRequests(userId);
      res.json({ deliveryRequests });
    })
  );

  app.post(
    '/api/delivery-requests',
    asyncHandler(async (req: Request, res: Response) => {
      const body = getSafeBody(req);
      const recipientName = typeof body.recipientName === 'string' ? body.recipientName.trim() : '';
      const recipientEmail =
        typeof body.recipientEmail === 'string' ? body.recipientEmail.trim().toLowerCase() : '';
      const recipientPhone =
        typeof body.recipientPhone === 'string' ? body.recipientPhone.trim() : '';
      const itemName = typeof body.itemName === 'string' ? body.itemName.trim() : '';
      const quantity =
        typeof body.quantity === 'number'
          ? body.quantity
          : Number.parseInt(String(body.quantity ?? '1'), 10);
      const deliveryZone = typeof body.deliveryZone === 'string' ? body.deliveryZone.trim() : '';
      const deliveryFee = typeof body.deliveryFee === 'string' ? body.deliveryFee.trim() : '₦0';
      const deliveryAddress =
        typeof body.deliveryAddress === 'string' ? body.deliveryAddress.trim() : '';
      const preferredWindow =
        typeof body.preferredWindow === 'string' ? body.preferredWindow.trim() : '';
      const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 500) : '';

      if (recipientName.length < 2 || recipientName.length > 80) {
        res.status(400).json({ error: 'Please enter the recipient full name.' });
        return;
      }
      if (!EMAIL_PATTERN.test(recipientEmail) || recipientEmail.length > 120) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (recipientPhone.length < 6 || recipientPhone.length > 25) {
        res.status(400).json({ error: 'Please enter a valid phone or WhatsApp number.' });
        return;
      }
      if (itemName.length < 2 || itemName.length > 120) {
        res.status(400).json({ error: 'Please select an item for delivery.' });
        return;
      }
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
        res.status(400).json({ error: 'Please enter a quantity between 1 and 50.' });
        return;
      }
      if (deliveryZone.length < 2 || deliveryZone.length > 100) {
        res.status(400).json({ error: 'Please select a delivery zone.' });
        return;
      }
      if (deliveryAddress.length < 5 || deliveryAddress.length > 240) {
        res.status(400).json({ error: 'Please enter the full delivery street address.' });
        return;
      }
      if (preferredWindow.length < 2 || preferredWindow.length > 60) {
        res.status(400).json({ error: 'Please select a preferred delivery time window.' });
        return;
      }

      const authUser = extractBearerUser(req);

      const deliveryRequest: StoredDeliveryRequest = {
        id: crypto.randomUUID(),
        userId: authUser ? authUser.id : null,
        recipientName,
        recipientEmail,
        recipientPhone,
        itemName,
        quantity,
        deliveryZone,
        deliveryFee: deliveryFee.slice(0, 40) || '₦0',
        deliveryAddress,
        preferredWindow,
        notes,
        createdAt: new Date().toISOString(),
      };

      await createDeliveryRequest(deliveryRequest);
      res.status(201).json({ deliveryRequest });
    })
  );

  app.get('/robots.txt', (req: Request, res: Response) => {
    const protoHeader = req.headers['x-forwarded-proto'];
    const protocol = typeof protoHeader === 'string' ? protoHeader.split(',')[0].trim() : req.protocol;
    const host = req.get('host');
    const origin = process.env.APP_URL?.replace(/\/+$/, '') || (host ? `${protocol}://${host}` : '');
    const sitemapLine = origin ? `Sitemap: ${origin}/sitemap.xml\n` : '';
    res.type('text/plain').send(`User-agent: *\nAllow: /\n${sitemapLine}`);
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const protoHeader = req.headers['x-forwarded-proto'];
    const protocol = typeof protoHeader === 'string' ? protoHeader.split(',')[0].trim() : req.protocol;
    const host = req.get('host');
    const origin =
      process.env.APP_URL?.replace(/\/+$/, '') || (host ? `${protocol}://${host}` : 'https://mmtechsolution.com');
    const lastMod = new Date().toISOString().split('T')[0];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${origin}/</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>`;

    res.type('application/xml').send(xml);
  });

  app.use('/api', (req: Request, res: Response) => {
    logAuthEvent(req.path, 404, 'api_route_not_found', { method: req.method });
    res.status(404).json({ error: 'Requested service route was not found. Please refresh and try again.' });
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api/')) {
      const status =
        err && typeof err === 'object' && 'status' in err && typeof (err as { status: unknown }).status === 'number'
          ? (err as { status: number }).status
          : 500;
      const errName = err instanceof Error ? err.name : 'UnknownError';
      const errCode =
        err && typeof err === 'object' && 'code' in err && typeof (err as { code: unknown }).code === 'number'
          ? (err as { code: number }).code
          : 0;
      logAuthEvent(req.path, status, 'express_middleware_error', {
        method: req.method,
        errName,
        errCode,
      });
      if (status === 413) {
        res.status(413).json({ error: 'The uploaded data or image is too large. Keep images under 4 MB.' });
        return;
      }
      if (errCode === 11000) {
        res.status(409).json({ error: 'This record already exists. Please refresh or sign in.' });
        return;
      }
      if (
        errName === 'MongoServerSelectionError' ||
        errName === 'MongoNetworkError' ||
        errName === 'MongoNetworkTimeoutError'
      ) {
        res.status(503).json({
          error: 'Database is temporarily unavailable. Please check your connection and try again.',
        });
        return;
      }
      if (status >= 400 && status < 500) {
        res.status(status).json({ error: 'Please check your entered details and try submitting again.' });
        return;
      }
      res.status(500).json({ error: 'The server ran into a temporary issue. Please try again.' });
      return;
    }
    next(err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = async () => {
    await closeDatabase();
    server.close(() => {
      process.exit(0);
    });
  };
  process.once('SIGINT', () => {
    void shutdown();
  });
  process.once('SIGTERM', () => {
    void shutdown();
  });
}

startServer().catch((err) => {
  console.error('[server] Fatal startup error:', err instanceof Error ? err.message : 'unknown');
  process.exit(1);
});
