export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
  firestoreDatabaseId?: string;
}

export interface FirebaseEnvInput {
  VITE_FIREBASE_API_KEY?: string;
  VITE_FIREBASE_AUTH_DOMAIN?: string;
  VITE_FIREBASE_PROJECT_ID?: string;
  VITE_FIREBASE_STORAGE_BUCKET?: string;
  VITE_FIREBASE_MESSAGING_SENDER_ID?: string;
  VITE_FIREBASE_APP_ID?: string;
  VITE_FIREBASE_FIRESTORE_DATABASE_ID?: string;
}

export interface FirebaseConfigResolution {
  isConfigured: boolean;
  source: 'env' | 'applet_config' | 'none';
  config: FirebaseWebConfig | null;
  errorMessage: string | null;
}

function cleanValue(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function isPlaceholderValue(value: string): boolean {
  if (!value) return true;
  const lower = value.toLowerCase();
  return (
    lower.startsWith('my_') ||
    lower.includes('placeholder') ||
    lower === 'remixed-project-id' ||
    lower === 'your-project-id'
  );
}

export function resolveFirebaseConfig(
  envInput: FirebaseEnvInput | null | undefined,
  fallbackConfig: Partial<FirebaseWebConfig> | null | undefined,
): FirebaseConfigResolution {
  const envApiKey = cleanValue(envInput?.VITE_FIREBASE_API_KEY);
  const envProjectId = cleanValue(envInput?.VITE_FIREBASE_PROJECT_ID);
  const envAppId = cleanValue(envInput?.VITE_FIREBASE_APP_ID);
  const envAuthDomain = cleanValue(envInput?.VITE_FIREBASE_AUTH_DOMAIN);
  const envStorageBucket = cleanValue(envInput?.VITE_FIREBASE_STORAGE_BUCKET);
  const envMessagingSenderId = cleanValue(envInput?.VITE_FIREBASE_MESSAGING_SENDER_ID);
  const envDatabaseId = cleanValue(envInput?.VITE_FIREBASE_FIRESTORE_DATABASE_ID);

  const hasAnyEnv = Boolean(envApiKey || envProjectId || envAppId);
  if (hasAnyEnv) {
    if (
      isPlaceholderValue(envApiKey) ||
      isPlaceholderValue(envProjectId) ||
      isPlaceholderValue(envAppId)
    ) {
      return {
        isConfigured: false,
        source: 'none',
        config: null,
        errorMessage:
          'ค่าตัวแปรสภาพแวดล้อม Firebase (VITE_FIREBASE_*) ยังไม่ครบถ้วน กรุณาตรวจสอบ API Key, Project ID และ App ID',
      };
    }

    return {
      isConfigured: true,
      source: 'env',
      config: {
        apiKey: envApiKey,
        authDomain: envAuthDomain || `${envProjectId}.firebaseapp.com`,
        projectId: envProjectId,
        storageBucket: envStorageBucket || undefined,
        messagingSenderId: envMessagingSenderId || undefined,
        appId: envAppId,
        firestoreDatabaseId: envDatabaseId || undefined,
      },
      errorMessage: null,
    };
  }

  const fbApiKey = cleanValue(fallbackConfig?.apiKey);
  const fbProjectId = cleanValue(fallbackConfig?.projectId);
  const fbAppId = cleanValue(fallbackConfig?.appId);
  const fbAuthDomain = cleanValue(fallbackConfig?.authDomain);
  const fbStorageBucket = cleanValue(fallbackConfig?.storageBucket);
  const fbMessagingSenderId = cleanValue(fallbackConfig?.messagingSenderId);
  const fbDatabaseId = cleanValue(fallbackConfig?.firestoreDatabaseId);

  if (
    !isPlaceholderValue(fbApiKey) &&
    !isPlaceholderValue(fbProjectId) &&
    !isPlaceholderValue(fbAppId)
  ) {
    return {
      isConfigured: true,
      source: 'applet_config',
      config: {
        apiKey: fbApiKey,
        authDomain: fbAuthDomain || `${fbProjectId}.firebaseapp.com`,
        projectId: fbProjectId,
        storageBucket: fbStorageBucket || undefined,
        messagingSenderId: fbMessagingSenderId || undefined,
        appId: fbAppId,
        firestoreDatabaseId: fbDatabaseId || undefined,
      },
      errorMessage: null,
    };
  }

  return {
    isConfigured: false,
    source: 'none',
    config: null,
    errorMessage:
      'ยังไม่ได้ตั้งค่า Firebase สำหรับบันทึกผลลง Cloud Firestore (ตรวจสอบ firebase-applet-config.json หรือตัวแปร VITE_FIREBASE_*)',
  };
}
