import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

const PORT = 3000;
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid store path configuration.');
}

interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

interface StoredInquiry {
  id: string;
  userId: string | null;
  contactName: string;
  contactEmail: string;
  selectionName: string;
  priceDisplay: string;
  notes: string;
  createdAt: string;
}

interface StoredTrainingRegistration {
  id: string;
  userId: string | null;
  parentName: string;
  parentEmail: string;
  parentPhone: string;
  childName: string;
  childAge: number;
  program: string;
  schedule: string;
  notes: string;
  createdAt: string;
}

interface StoredDeliveryRequest {
  id: string;
  userId: string | null;
  recipientName: string;
  recipientEmail: string;
  recipientPhone: string;
  itemName: string;
  quantity: number;
  deliveryZone: string;
  deliveryFee: string;
  deliveryAddress: string;
  preferredWindow: string;
  notes: string;
  createdAt: string;
}

interface DataStore {
  users: StoredUser[];
  inquiries: StoredInquiry[];
  trainingRegistrations: StoredTrainingRegistration[];
  deliveryRequests: StoredDeliveryRequest[];
}

interface PublicUser {
  id: string;
  name: string;
  email: string;
}

interface TokenPayload {
  sub: string;
  email: string;
  name: string;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  authUser?: PublicUser;
}

function readStore(): DataStore {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const empty: DataStore = {
        users: [],
        inquiries: [],
        trainingRegistrations: [],
        deliveryRequests: [],
      };
      fs.writeFileSync(STORE_PATH, JSON.stringify(empty, null, 2), 'utf8');
      return empty;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DataStore>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
      trainingRegistrations: Array.isArray(parsed.trainingRegistrations)
        ? parsed.trainingRegistrations
        : [],
      deliveryRequests: Array.isArray(parsed.deliveryRequests)
        ? parsed.deliveryRequests
        : [],
    };
  } catch {
    return { users: [], inquiries: [], trainingRegistrations: [], deliveryRequests: [] };
  }
}

function writeStore(store: DataStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempPath = path.resolve(DATA_DIR, `store.${crypto.randomUUID()}.tmp`);
  if (!tempPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp store path.');
  }
  fs.writeFileSync(tempPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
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

function signToken(user: PublicUser): string {
  const payload: TokenPayload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifyToken(token: string): PublicUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const expectedSignature = crypto
    .createHmac('sha256', SESSION_SECRET)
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
    if (!payload.sub || !payload.email || !payload.name || typeof payload.exp !== 'number') {
      return null;
    }
    if (Date.now() > payload.exp) {
      return null;
    }
    return { id: payload.sub, email: payload.email, name: payload.name };
  } catch {
    return null;
  }
}

function extractBearerUser(req: Request): PublicUser | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  return verifyToken(token);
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

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/auth/register', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const rawName = typeof body.name === 'string' ? body.name.trim() : '';
    const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const rawPassword = typeof body.password === 'string' ? body.password : '';

    if (rawName.length < 2 || rawName.length > 80) {
      res.status(400).json({ error: 'Please enter your full name (2 to 80 characters).' });
      return;
    }
    if (!EMAIL_PATTERN.test(rawEmail) || rawEmail.length > 120) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (rawPassword.length < 8 || rawPassword.length > 128) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const store = readStore();
    if (store.users.some((u) => u.email === rawEmail)) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const newUser: StoredUser = {
      id: crypto.randomUUID(),
      name: rawName,
      email: rawEmail,
      passwordHash: hashPassword(rawPassword),
      createdAt: new Date().toISOString(),
    };

    store.users.push(newUser);
    writeStore(store);

    const publicUser: PublicUser = { id: newUser.id, name: newUser.name, email: newUser.email };
    const token = signToken(publicUser);
    res.status(201).json({ token, user: publicUser });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const rawPassword = typeof body.password === 'string' ? body.password : '';

    if (!EMAIL_PATTERN.test(rawEmail) || !rawPassword) {
      res.status(400).json({ error: 'Please enter both your email address and password.' });
      return;
    }

    const store = readStore();
    const matched = store.users.find((u) => u.email === rawEmail);
    if (!matched || !verifyPassword(rawPassword, matched.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const publicUser: PublicUser = { id: matched.id, name: matched.name, email: matched.email };
    const token = signToken(publicUser);
    res.json({ token, user: publicUser });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.authUser });
  });

  app.get('/api/inquiries', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.authUser?.id;
    const store = readStore();
    const userInquiries = store.inquiries
      .filter((item) => item.userId === userId)
      .slice(-20)
      .reverse();
    res.json({ inquiries: userInquiries });
  });

  app.post('/api/inquiries', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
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
    const store = readStore();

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

    store.inquiries.push(inquiry);
    writeStore(store);

    res.status(201).json({ inquiry });
  });

  app.get('/api/training-registrations', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.authUser?.id;
    const store = readStore();
    const registrations = store.trainingRegistrations
      .filter((item) => item.userId === userId)
      .slice(-20)
      .reverse();
    res.json({ registrations });
  });

  app.post('/api/training-registrations', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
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
    const store = readStore();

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

    store.trainingRegistrations.push(registration);
    writeStore(store);

    res.status(201).json({ registration });
  });

  app.get('/api/delivery-requests', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.authUser?.id;
    const store = readStore();
    const deliveryRequests = store.deliveryRequests
      .filter((item) => item.userId === userId)
      .slice(-20)
      .reverse();
    res.json({ deliveryRequests });
  });

  app.post('/api/delivery-requests', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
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
    const store = readStore();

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

    store.deliveryRequests.push(deliveryRequest);
    writeStore(store);

    res.status(201).json({ deliveryRequest });
  });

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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
