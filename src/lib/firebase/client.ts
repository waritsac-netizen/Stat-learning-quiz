import {getApp, getApps, initializeApp, type FirebaseApp} from 'firebase/app';
import {
  doc,
  getDocFromServer,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';
import {
  resolveFirebaseConfig,
  type FirebaseConfigResolution,
  type FirebaseEnvInput,
  type FirebaseWebConfig,
} from './config';

const appletConfigModules = import.meta.glob<{
  default?: Partial<FirebaseWebConfig>;
}>('../../../firebase-applet-config.json', {eager: true});

function readBundledAppletConfig(): Partial<FirebaseWebConfig> | null {
  const firstModule = Object.values(appletConfigModules)[0];
  return firstModule?.default ?? (firstModule as Partial<FirebaseWebConfig> | undefined) ?? null;
}

export interface FirebaseClientState {
  isConfigured: boolean;
  source: FirebaseConfigResolution['source'];
  app: FirebaseApp | null;
  db: Firestore | null;
  projectId: string | null;
  firestoreDatabaseId: string | null;
  configError: string | null;
}

let cachedState: FirebaseClientState | null = null;
let connectionTested = false;

function readViteFirebaseEnv(): FirebaseEnvInput {
  const metaEnv =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env as Record<string, unknown>)
      : {};

  return {
    VITE_FIREBASE_API_KEY:
      typeof metaEnv.VITE_FIREBASE_API_KEY === 'string'
        ? metaEnv.VITE_FIREBASE_API_KEY
        : undefined,
    VITE_FIREBASE_AUTH_DOMAIN:
      typeof metaEnv.VITE_FIREBASE_AUTH_DOMAIN === 'string'
        ? metaEnv.VITE_FIREBASE_AUTH_DOMAIN
        : undefined,
    VITE_FIREBASE_PROJECT_ID:
      typeof metaEnv.VITE_FIREBASE_PROJECT_ID === 'string'
        ? metaEnv.VITE_FIREBASE_PROJECT_ID
        : undefined,
    VITE_FIREBASE_STORAGE_BUCKET:
      typeof metaEnv.VITE_FIREBASE_STORAGE_BUCKET === 'string'
        ? metaEnv.VITE_FIREBASE_STORAGE_BUCKET
        : undefined,
    VITE_FIREBASE_MESSAGING_SENDER_ID:
      typeof metaEnv.VITE_FIREBASE_MESSAGING_SENDER_ID === 'string'
        ? metaEnv.VITE_FIREBASE_MESSAGING_SENDER_ID
        : undefined,
    VITE_FIREBASE_APP_ID:
      typeof metaEnv.VITE_FIREBASE_APP_ID === 'string'
        ? metaEnv.VITE_FIREBASE_APP_ID
        : undefined,
    VITE_FIREBASE_FIRESTORE_DATABASE_ID:
      typeof metaEnv.VITE_FIREBASE_FIRESTORE_DATABASE_ID === 'string'
        ? metaEnv.VITE_FIREBASE_FIRESTORE_DATABASE_ID
        : undefined,
  };
}

async function runStartupConnectionCheck(db: Firestore): Promise<void> {
  if (connectionTested) {
    return;
  }
  connectionTested = true;

  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error(
        'Please check your Firebase configuration (Firestore client is offline).',
      );
    }
    // Note: permission-denied is expected here because V1 Firestore rules deny all client reads.
  }
}

export function getFirebaseClientState(): FirebaseClientState {
  if (cachedState) {
    return cachedState;
  }

  const resolution = resolveFirebaseConfig(
    readViteFirebaseEnv(),
    readBundledAppletConfig(),
  );
  if (!resolution.isConfigured || !resolution.config) {
    cachedState = {
      isConfigured: false,
      source: 'none',
      app: null,
      db: null,
      projectId: null,
      firestoreDatabaseId: null,
      configError:
        resolution.errorMessage ??
        'ยังไม่ได้ตั้งค่า Firebase สำหรับการเชื่อมต่อ Cloud Firestore',
    };
    return cachedState;
  }

  try {
    const app = getApps().length > 0 ? getApp() : initializeApp(resolution.config);
    const db = resolution.config.firestoreDatabaseId
      ? getFirestore(app, resolution.config.firestoreDatabaseId)
      : getFirestore(app);

    void runStartupConnectionCheck(db);

    cachedState = {
      isConfigured: true,
      source: resolution.source,
      app,
      db,
      projectId: resolution.config.projectId,
      firestoreDatabaseId: resolution.config.firestoreDatabaseId ?? '(default)',
      configError: null,
    };
    return cachedState;
  } catch (error) {
    cachedState = {
      isConfigured: false,
      source: 'none',
      app: null,
      db: null,
      projectId: null,
      firestoreDatabaseId: null,
      configError:
        error instanceof Error
          ? `ไม่สามารถเริ่มต้นการเชื่อมต่อ Firebase ได้: ${error.message}`
          : 'ไม่สามารถเริ่มต้นการเชื่อมต่อ Firebase ได้',
    };
    return cachedState;
  }
}
