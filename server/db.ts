import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { MongoClient, type Db } from 'mongodb';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  phoneNormalized: string;
  country?: string;
  countryCode?: string;
  language?: string;
  passwordHash: string;
  createdAt: string;
}

export interface StoredInquiry {
  id: string;
  userId: string | null;
  contactName: string;
  contactEmail: string;
  selectionName: string;
  priceDisplay: string;
  notes: string;
  createdAt: string;
}

export interface StoredTrainingRegistration {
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

export interface StoredDeliveryRequest {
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

export interface StoredLaptop {
  id: string;
  name: string;
  category: string;
  image: string;
  images?: string[];
  imageAlt: string;
  defaultPrice: string;
  summary: string;
  specs: string[];
  isCustom: boolean;
  isNewArrival: boolean;
  createdAt: string;
}

export interface StoreConfig {
  adminPasscodeHash: string | null;
  requireVisitorLogin: boolean;
  customPrices: Record<string, string>;
}

interface DataStoreFile {
  users: StoredUser[];
  inquiries: StoredInquiry[];
  trainingRegistrations: StoredTrainingRegistration[];
  deliveryRequests: StoredDeliveryRequest[];
  adminPasscodeHash: string | null;
  requireVisitorLogin: boolean;
  sessionSecret?: string | null;
  customPrices: Record<string, string>;
  customLaptops: StoredLaptop[];
}

interface StoreSettingsDoc {
  _id: string;
  adminPasscodeHash: string | null;
  requireVisitorLogin: boolean;
  sessionSecret?: string | null;
  customPrices: Record<string, string>;
  updatedAt: string;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

if (!STORE_PATH.startsWith(DATA_DIR + path.sep) || !UPLOADS_DIR.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid store path configuration.');
}

const SETTINGS_DOC_ID = 'store_config';

function sanitizeMongoUri(uri: string): string {
  return uri.replace(/:\/\/([^:@/]+):([^@/]+)@/, '://$1:***@');
}

function getConfiguredMongoUri(): string {
  const raw = (process.env.MONGODB_URI || '').trim();
  if (!raw) return '';
  if (!/^mongodb(\+srv)?:\/\//i.test(raw)) {
    console.warn('[db] Ignoring MONGODB_URI because it does not start with mongodb:// or mongodb+srv://');
    return '';
  }
  return raw;
}

function getConfiguredDbName(): string {
  const raw = (process.env.MONGODB_DB_NAME || '').trim();
  if (raw && /^[a-zA-Z0-9_-]{1,64}$/.test(raw)) {
    return raw;
  }
  return 'mmtech_solution';
}

function readLocalStore(): DataStoreFile {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const empty: DataStoreFile = {
        users: [],
        inquiries: [],
        trainingRegistrations: [],
        deliveryRequests: [],
        adminPasscodeHash: null,
        requireVisitorLogin: true,
        customPrices: {},
        customLaptops: [],
      };
      fs.writeFileSync(STORE_PATH, JSON.stringify(empty, null, 2), 'utf8');
      return empty;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DataStoreFile>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
      trainingRegistrations: Array.isArray(parsed.trainingRegistrations)
        ? parsed.trainingRegistrations
        : [],
      deliveryRequests: Array.isArray(parsed.deliveryRequests)
        ? parsed.deliveryRequests
        : [],
      adminPasscodeHash:
        typeof parsed.adminPasscodeHash === 'string' ? parsed.adminPasscodeHash : null,
      requireVisitorLogin:
        typeof parsed.requireVisitorLogin === 'boolean'
          ? parsed.requireVisitorLogin
          : true,
      sessionSecret:
        typeof parsed.sessionSecret === 'string' && parsed.sessionSecret.length >= 32
          ? parsed.sessionSecret
          : null,
      customPrices:
        parsed.customPrices &&
        typeof parsed.customPrices === 'object' &&
        !Array.isArray(parsed.customPrices)
          ? parsed.customPrices
          : {},
      customLaptops: Array.isArray(parsed.customLaptops) ? parsed.customLaptops : [],
    };
  } catch {
    return {
      users: [],
      inquiries: [],
      trainingRegistrations: [],
      deliveryRequests: [],
      adminPasscodeHash: null,
      requireVisitorLogin: true,
      sessionSecret: null,
      customPrices: {},
      customLaptops: [],
    };
  }
}

function writeLocalStore(store: DataStoreFile): void {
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

let mongoClient: MongoClient | null = null;
let mongoDb: Db | null = null;
let mongoInitPromise: Promise<Db | null> | null = null;
let mongoLastFailedAt = 0;
let mongoLastErrorReason: string | null = null;
const MONGO_RETRY_COOLDOWN_MS = 30_000;

async function ensureMongoIndexesAndSeed(db: Db): Promise<void> {
  const usersCol = db.collection<StoredUser>('users');
  const inquiriesCol = db.collection<StoredInquiry>('inquiries');
  const trainingCol = db.collection<StoredTrainingRegistration>('trainingRegistrations');
  const deliveryCol = db.collection<StoredDeliveryRequest>('deliveryRequests');
  const laptopsCol = db.collection<StoredLaptop>('customLaptops');
  const settingsCol = db.collection<StoreSettingsDoc>('settings');

  await Promise.all([
    usersCol.createIndex({ id: 1 }, { unique: true }),
    usersCol.createIndex({ email: 1 }),
    usersCol.createIndex({ phoneNormalized: 1 }),
    inquiriesCol.createIndex({ id: 1 }, { unique: true }),
    inquiriesCol.createIndex({ userId: 1, createdAt: -1 }),
    trainingCol.createIndex({ id: 1 }, { unique: true }),
    trainingCol.createIndex({ userId: 1, createdAt: -1 }),
    deliveryCol.createIndex({ id: 1 }, { unique: true }),
    deliveryCol.createIndex({ userId: 1, createdAt: -1 }),
    laptopsCol.createIndex({ id: 1 }, { unique: true }),
    laptopsCol.createIndex({ createdAt: -1 }),
  ]);

  const existingSettings = await settingsCol.findOne({ _id: SETTINGS_DOC_ID });
  if (!existingSettings) {
    const legacy = fs.existsSync(STORE_PATH) ? readLocalStore() : null;
    await settingsCol.updateOne(
      { _id: SETTINGS_DOC_ID },
      {
        $setOnInsert: {
          adminPasscodeHash: legacy?.adminPasscodeHash ?? null,
          requireVisitorLogin:
            typeof legacy?.requireVisitorLogin === 'boolean'
              ? legacy.requireVisitorLogin
              : true,
          customPrices: legacy?.customPrices ?? {},
          updatedAt: new Date().toISOString(),
        },
      },
      { upsert: true }
    );

    if (legacy) {
      if (legacy.users.length > 0 && (await usersCol.countDocuments()) === 0) {
        await usersCol.insertMany(legacy.users, { ordered: false }).catch(() => undefined);
      }
      if (legacy.customLaptops.length > 0 && (await laptopsCol.countDocuments()) === 0) {
        await laptopsCol.insertMany(legacy.customLaptops, { ordered: false }).catch(() => undefined);
      }
      if (legacy.inquiries.length > 0 && (await inquiriesCol.countDocuments()) === 0) {
        await inquiriesCol.insertMany(legacy.inquiries, { ordered: false }).catch(() => undefined);
      }
      if (
        legacy.trainingRegistrations.length > 0 &&
        (await trainingCol.countDocuments()) === 0
      ) {
        await trainingCol
          .insertMany(legacy.trainingRegistrations, { ordered: false })
          .catch(() => undefined);
      }
      if (
        legacy.deliveryRequests.length > 0 &&
        (await deliveryCol.countDocuments()) === 0
      ) {
        await deliveryCol
          .insertMany(legacy.deliveryRequests, { ordered: false })
          .catch(() => undefined);
      }
      console.log('[db] Initialized MongoDB collections and migrated existing records.');
    }
  }
}

async function getMongoDb(): Promise<Db | null> {
  const uri = getConfiguredMongoUri();
  if (!uri) return null;

  if (mongoDb) {
    return mongoDb;
  }

  if (mongoLastFailedAt > 0 && Date.now() - mongoLastFailedAt < MONGO_RETRY_COOLDOWN_MS) {
    return null;
  }

  if (!mongoInitPromise) {
    mongoInitPromise = (async () => {
      try {
        const client = new MongoClient(uri, {
          serverSelectionTimeoutMS: 6000,
          connectTimeoutMS: 8000,
          maxPoolSize: 10,
        });
        await client.connect();
        const db = client.db(getConfiguredDbName());
        await ensureMongoIndexesAndSeed(db);
        mongoClient = client;
        mongoDb = db;
        mongoLastFailedAt = 0;
        mongoLastErrorReason = null;
        console.log(
          `[db] Connected to MongoDB (${sanitizeMongoUri(uri)}, db=${getConfiguredDbName()})`
        );
        return db;
      } catch (err) {
        mongoInitPromise = null;
        mongoLastFailedAt = Date.now();
        const message = err instanceof Error ? err.message : 'Unknown connection error';
        mongoLastErrorReason = message.includes('ENOTFOUND')
          ? 'MongoDB Atlas cluster hostname not found in DNS. Verify MONGODB_URI in Settings -> Secrets.'
          : 'Unable to reach MongoDB server.';
        console.warn(
          `[db] MongoDB unavailable (${sanitizeMongoUri(uri)}): ${message}. Falling back to local file storage until connection succeeds.`
        );
        return null;
      }
    })();
  }

  return mongoInitPromise;
}

export async function initializeDatabase(): Promise<void> {
  const uri = getConfiguredMongoUri();
  if (!uri) {
    console.warn(
      '[db] MONGODB_URI is not configured yet; using local file storage fallback until MONGODB_URI is added to secrets.'
    );
    return;
  }
  await getMongoDb();
}

export async function getDatabaseHealth(): Promise<{
  storage: 'mongodb' | 'local_fallback';
  connected: boolean;
  mongoConnected: boolean;
  warning?: string;
}> {
  const uri = getConfiguredMongoUri();
  if (!uri) {
    return { storage: 'local_fallback', connected: true, mongoConnected: false };
  }
  try {
    const db = await getMongoDb();
    if (!db) {
      return {
        storage: 'local_fallback',
        connected: true,
        mongoConnected: false,
        warning: mongoLastErrorReason ?? 'MongoDB connection pending retry; using local fallback.',
      };
    }
    await db.command({ ping: 1 });
    return { storage: 'mongodb', connected: true, mongoConnected: true };
  } catch {
    if (mongoClient) {
      await mongoClient.close().catch(() => undefined);
    }
    mongoClient = null;
    mongoDb = null;
    mongoInitPromise = null;
    mongoLastFailedAt = Date.now();
    mongoLastErrorReason = 'MongoDB ping failed; using local fallback.';
    return {
      storage: 'local_fallback',
      connected: true,
      mongoConnected: false,
      warning: mongoLastErrorReason,
    };
  }
}

export async function closeDatabase(): Promise<void> {
  if (mongoClient) {
    await mongoClient.close().catch(() => undefined);
    mongoClient = null;
    mongoDb = null;
    mongoInitPromise = null;
  }
}

export async function findUserByEmail(normalizedEmail: string): Promise<StoredUser | null> {
  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    return store.users.find((u) => u.email === normalizedEmail) ?? null;
  }
  const user = await db.collection<StoredUser>('users').findOne({ email: normalizedEmail });
  return user ?? null;
}

export async function findUserByPhone(
  candidatesOrPrimary: string | string[],
  rawDigits = ''
): Promise<StoredUser | null> {
  const candidates = Array.from(
    new Set(
      (Array.isArray(candidatesOrPrimary)
        ? candidatesOrPrimary
        : [candidatesOrPrimary, rawDigits]
      ).filter((val) => typeof val === 'string' && val.length >= 7)
    )
  );
  if (candidates.length === 0) return null;

  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    return (
      store.users.find(
        (u) => u.phoneNormalized && candidates.includes(u.phoneNormalized)
      ) ?? null
    );
  }
  const usersCol = db.collection<StoredUser>('users');
  const matched = await usersCol.findOne({ phoneNormalized: { $in: candidates } });
  return matched ?? null;
}

export async function getOrCreateSessionSecret(): Promise<string> {
  const envSecret = (process.env.SESSION_SECRET || '').trim();
  if (envSecret.length >= 32) {
    return envSecret;
  }

  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    if (typeof store.sessionSecret === 'string' && store.sessionSecret.length >= 32) {
      return store.sessionSecret;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    store.sessionSecret = generated;
    writeLocalStore(store);
    return generated;
  }

  const settingsCol = db.collection<StoreSettingsDoc>('settings');
  const existing = await settingsCol.findOne({ _id: SETTINGS_DOC_ID });
  if (existing && typeof existing.sessionSecret === 'string' && existing.sessionSecret.length >= 32) {
    return existing.sessionSecret;
  }

  const localStore = readLocalStore();
  const nextSecret =
    typeof localStore.sessionSecret === 'string' && localStore.sessionSecret.length >= 32
      ? localStore.sessionSecret
      : crypto.randomBytes(32).toString('hex');

  await settingsCol.updateOne(
    { _id: SETTINGS_DOC_ID },
    {
      $set: {
        sessionSecret: nextSecret,
        updatedAt: new Date().toISOString(),
      },
      $setOnInsert: {
        adminPasscodeHash: null,
        requireVisitorLogin: true,
        customPrices: {},
      },
    },
    { upsert: true }
  );
  return nextSecret;
}

export async function createUser(newUser: StoredUser): Promise<void> {
  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    store.users.push(newUser);
    writeLocalStore(store);
    return;
  }
  await db.collection<StoredUser>('users').insertOne({ ...newUser });
}

export async function updateUserLoginPrefs(
  userId: string,
  prefs: { country?: string; language?: string; countryCode?: string }
): Promise<void> {
  const updateFields: Partial<StoredUser> = {};
  if (prefs.country) updateFields.country = prefs.country;
  if (prefs.language) updateFields.language = prefs.language;
  if (prefs.countryCode) updateFields.countryCode = prefs.countryCode;
  if (Object.keys(updateFields).length === 0) return;

  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    const target = store.users.find((u) => u.id === userId);
    if (!target) return;
    if (updateFields.country) target.country = updateFields.country;
    if (updateFields.language) target.language = updateFields.language;
    if (updateFields.countryCode && !target.countryCode) {
      target.countryCode = updateFields.countryCode;
    }
    writeLocalStore(store);
    return;
  }

  await db
    .collection<StoredUser>('users')
    .updateOne({ id: userId }, { $set: updateFields });
}

export async function getStoreConfig(): Promise<StoreConfig> {
  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    return {
      adminPasscodeHash: store.adminPasscodeHash,
      requireVisitorLogin: store.requireVisitorLogin,
      customPrices: store.customPrices,
    };
  }

  const doc = await db
    .collection<StoreSettingsDoc>('settings')
    .findOne({ _id: SETTINGS_DOC_ID });
  return {
    adminPasscodeHash:
      doc && typeof doc.adminPasscodeHash === 'string' ? doc.adminPasscodeHash : null,
    requireVisitorLogin:
      doc && typeof doc.requireVisitorLogin === 'boolean'
        ? doc.requireVisitorLogin
        : true,
    customPrices:
      doc?.customPrices &&
      typeof doc.customPrices === 'object' &&
      !Array.isArray(doc.customPrices)
        ? doc.customPrices
        : {},
  };
}

export async function setRequireVisitorLogin(enabled: boolean): Promise<boolean> {
  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    store.requireVisitorLogin = enabled;
    writeLocalStore(store);
    return store.requireVisitorLogin;
  }

  await db.collection<StoreSettingsDoc>('settings').updateOne(
    { _id: SETTINGS_DOC_ID },
    {
      $set: {
        requireVisitorLogin: enabled,
        updatedAt: new Date().toISOString(),
      },
      $setOnInsert: {
        adminPasscodeHash: null,
        customPrices: {},
      },
    },
    { upsert: true }
  );
  return enabled;
}

export async function setAdminPasscodeHash(hash: string): Promise<void> {
  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    store.adminPasscodeHash = hash;
    writeLocalStore(store);
    return;
  }

  await db.collection<StoreSettingsDoc>('settings').updateOne(
    { _id: SETTINGS_DOC_ID },
    {
      $set: {
        adminPasscodeHash: hash,
        updatedAt: new Date().toISOString(),
      },
      $setOnInsert: {
        requireVisitorLogin: true,
        customPrices: {},
      },
    },
    { upsert: true }
  );
}

export async function mergeCustomPrices(
  sanitizedPrices: Record<string, string>
): Promise<Record<string, string>> {
  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    store.customPrices = { ...store.customPrices, ...sanitizedPrices };
    writeLocalStore(store);
    return store.customPrices;
  }

  const config = await getStoreConfig();
  const nextPrices = { ...config.customPrices, ...sanitizedPrices };
  await db.collection<StoreSettingsDoc>('settings').updateOne(
    { _id: SETTINGS_DOC_ID },
    {
      $set: {
        customPrices: nextPrices,
        updatedAt: new Date().toISOString(),
      },
      $setOnInsert: {
        adminPasscodeHash: null,
        requireVisitorLogin: true,
      },
    },
    { upsert: true }
  );
  return nextPrices;
}

export async function resetCustomPrices(): Promise<Record<string, string>> {
  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    store.customPrices = {};
    writeLocalStore(store);
    return {};
  }

  await db.collection<StoreSettingsDoc>('settings').updateOne(
    { _id: SETTINGS_DOC_ID },
    {
      $set: {
        customPrices: {},
        updatedAt: new Date().toISOString(),
      },
      $setOnInsert: {
        adminPasscodeHash: null,
        requireVisitorLogin: true,
      },
    },
    { upsert: true }
  );
  return {};
}

export async function getCatalogData(): Promise<{
  customPrices: Record<string, string>;
  customLaptops: StoredLaptop[];
}> {
  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    return {
      customPrices: store.customPrices,
      customLaptops: store.customLaptops,
    };
  }

  const [config, customLaptops] = await Promise.all([
    getStoreConfig(),
    db
      .collection<StoredLaptop>('customLaptops')
      .find({}, { projection: { _id: 0 } })
      .sort({ createdAt: -1 })
      .toArray(),
  ]);
  return {
    customPrices: config.customPrices,
    customLaptops,
  };
}

export async function addCustomLaptop(laptop: StoredLaptop): Promise<void> {
  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    store.customLaptops.unshift(laptop);
    writeLocalStore(store);
    return;
  }

  await db.collection<StoredLaptop>('customLaptops').insertOne({ ...laptop });
}

export async function updateCustomLaptop(
  id: string,
  updates: Omit<StoredLaptop, 'id' | 'isCustom' | 'createdAt'>
): Promise<{ previous: StoredLaptop; updated: StoredLaptop } | null> {
  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    const index = store.customLaptops.findIndex((item) => item.id === id);
    if (index < 0) return null;
    const previous = { ...store.customLaptops[index] };
    const updated: StoredLaptop = {
      ...previous,
      ...updates,
    };
    store.customLaptops[index] = updated;
    if (id in store.customPrices) {
      delete store.customPrices[id];
    }
    writeLocalStore(store);
    return { previous, updated };
  }

  const laptopsCol = db.collection<StoredLaptop>('customLaptops');
  const previous = await laptopsCol.findOne({ id }, { projection: { _id: 0 } });
  if (!previous) return null;

  const updated: StoredLaptop = {
    ...previous,
    ...updates,
  };
  await laptopsCol.updateOne({ id }, { $set: updates });

  const config = await getStoreConfig();
  if (id in config.customPrices) {
    const nextPrices = { ...config.customPrices };
    delete nextPrices[id];
    await db.collection<StoreSettingsDoc>('settings').updateOne(
      { _id: SETTINGS_DOC_ID },
      { $set: { customPrices: nextPrices, updatedAt: new Date().toISOString() } }
    );
  }

  return { previous, updated };
}

export async function deleteCustomLaptop(id: string): Promise<StoredLaptop | null> {
  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    const target = store.customLaptops.find((item) => item.id === id) ?? null;
    if (!target) return null;
    store.customLaptops = store.customLaptops.filter((item) => item.id !== id);
    delete store.customPrices[id];
    writeLocalStore(store);
    return target;
  }

  const laptopsCol = db.collection<StoredLaptop>('customLaptops');
  const target = await laptopsCol.findOne({ id }, { projection: { _id: 0 } });
  if (!target) return null;

  await laptopsCol.deleteOne({ id });
  const config = await getStoreConfig();
  if (id in config.customPrices) {
    const nextPrices = { ...config.customPrices };
    delete nextPrices[id];
    await db.collection<StoreSettingsDoc>('settings').updateOne(
      { _id: SETTINGS_DOC_ID },
      { $set: { customPrices: nextPrices, updatedAt: new Date().toISOString() } }
    );
  }
  return target;
}

export async function getUserInquiries(userId: string): Promise<StoredInquiry[]> {
  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    return store.inquiries
      .filter((item) => item.userId === userId)
      .slice(-20)
      .reverse();
  }

  return db
    .collection<StoredInquiry>('inquiries')
    .find({ userId }, { projection: { _id: 0 } })
    .sort({ createdAt: -1 })
    .limit(20)
    .toArray();
}

export async function createInquiry(inquiry: StoredInquiry): Promise<void> {
  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    store.inquiries.push(inquiry);
    writeLocalStore(store);
    return;
  }

  await db.collection<StoredInquiry>('inquiries').insertOne({ ...inquiry });
}

export async function getUserTrainingRegistrations(
  userId: string
): Promise<StoredTrainingRegistration[]> {
  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    return store.trainingRegistrations
      .filter((item) => item.userId === userId)
      .slice(-20)
      .reverse();
  }

  return db
    .collection<StoredTrainingRegistration>('trainingRegistrations')
    .find({ userId }, { projection: { _id: 0 } })
    .sort({ createdAt: -1 })
    .limit(20)
    .toArray();
}

export async function createTrainingRegistration(
  registration: StoredTrainingRegistration
): Promise<void> {
  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    store.trainingRegistrations.push(registration);
    writeLocalStore(store);
    return;
  }

  await db
    .collection<StoredTrainingRegistration>('trainingRegistrations')
    .insertOne({ ...registration });
}

export async function getUserDeliveryRequests(
  userId: string
): Promise<StoredDeliveryRequest[]> {
  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    return store.deliveryRequests
      .filter((item) => item.userId === userId)
      .slice(-20)
      .reverse();
  }

  return db
    .collection<StoredDeliveryRequest>('deliveryRequests')
    .find({ userId }, { projection: { _id: 0 } })
    .sort({ createdAt: -1 })
    .limit(20)
    .toArray();
}

export async function createDeliveryRequest(
  deliveryRequest: StoredDeliveryRequest
): Promise<void> {
  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    store.deliveryRequests.push(deliveryRequest);
    writeLocalStore(store);
    return;
  }

  await db
    .collection<StoredDeliveryRequest>('deliveryRequests')
    .insertOne({ ...deliveryRequest });
}

export interface AdminRecordsSummary {
  totalUsers: number;
  inquiries: StoredInquiry[];
  trainingRegistrations: StoredTrainingRegistration[];
  deliveryRequests: StoredDeliveryRequest[];
}

export async function getAdminRecordsSummary(): Promise<AdminRecordsSummary> {
  const db = await getMongoDb();
  if (!db) {
    const store = readLocalStore();
    return {
      totalUsers: store.users.length,
      inquiries: [...store.inquiries].slice(-50).reverse(),
      trainingRegistrations: [...store.trainingRegistrations].slice(-50).reverse(),
      deliveryRequests: [...store.deliveryRequests].slice(-50).reverse(),
    };
  }

  const [totalUsers, inquiries, trainingRegistrations, deliveryRequests] = await Promise.all([
    db.collection<StoredUser>('users').countDocuments(),
    db
      .collection<StoredInquiry>('inquiries')
      .find({}, { projection: { _id: 0 } })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray(),
    db
      .collection<StoredTrainingRegistration>('trainingRegistrations')
      .find({}, { projection: { _id: 0 } })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray(),
    db
      .collection<StoredDeliveryRequest>('deliveryRequests')
      .find({}, { projection: { _id: 0 } })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray(),
  ]);

  return {
    totalUsers,
    inquiries,
    trainingRegistrations,
    deliveryRequests,
  };
}
