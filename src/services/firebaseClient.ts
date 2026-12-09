import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getMessaging, getToken, onMessage, isSupported, Messaging } from 'firebase/messaging';

export const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    'AIzaSyCjG8Dli1_gD_0NwUpqlU4slkmk4XeWey8',
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    'ecoshare-app-353a0.firebaseapp.com',
  projectId:
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'ecoshare-app-353a0',
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    'ecoshare-app-353a0.firebasestorage.app',
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '850341533966',
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    '1:850341533966:web:25ef7ddc0e9ce5fc401f5f',
  measurementId:
    process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || 'G-9VN1G33HLR',
};

const isValidEnvValue = (val: string | undefined): boolean => {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('your_') || trimmed.includes('placeholder')) return false;
  return true;
};

export const isFirebaseConfigured: boolean =
  isValidEnvValue(firebaseConfig.apiKey) &&
  isValidEnvValue(firebaseConfig.authDomain) &&
  isValidEnvValue(firebaseConfig.projectId) &&
  isValidEnvValue(firebaseConfig.appId);

export const isGoogleMapsConfigured: boolean = isValidEnvValue(
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
);

const appInstance: FirebaseApp =
  getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const authInstance: Auth = getAuth(appInstance);
const dbInstance: Firestore = getFirestore(appInstance);

export const firebaseApp = appInstance;
export const firebaseAuth = authInstance;
export const firestoreDb = dbInstance;

export interface FirebaseStatusReport {
  configured: boolean;
  projectId: string;
  missingVars: string[];
  services: {
    auth: boolean;
    firestore: boolean;
    messagingVapid: boolean;
    googleMaps: boolean;
  };
}

export function getFirebaseConfigStatus(): FirebaseStatusReport {
  const requiredMap: Record<string, string | undefined> = {
    NEXT_PUBLIC_FIREBASE_API_KEY: firebaseConfig.apiKey,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: firebaseConfig.authDomain,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: firebaseConfig.projectId,
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: firebaseConfig.storageBucket,
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: firebaseConfig.messagingSenderId,
    NEXT_PUBLIC_FIREBASE_APP_ID: firebaseConfig.appId,
  };

  const missingVars = Object.entries(requiredMap)
    .filter(([, val]) => !isValidEnvValue(val))
    .map(([key]) => key);

  return {
    configured: isFirebaseConfigured,
    projectId: firebaseConfig.projectId,
    missingVars,
    services: {
      auth: !!authInstance,
      firestore: !!dbInstance,
      messagingVapid: isValidEnvValue(process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY),
      googleMaps: isGoogleMapsConfigured,
    },
  };
}

/**
 * Registers the Firebase Cloud Messaging service worker, requests notification
 * permission, and returns the FCM device token if supported.
 */
export async function registerFCMToken(
  onForegroundMessage?: (payload: { title?: string; body?: string }) => void
): Promise<string | null> {
  const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
  if (
    typeof window === 'undefined' ||
    !isFirebaseConfigured ||
    !isValidEnvValue(vapidKey)
  ) {
    return null;
  }

  try {
    const supported = await isSupported();
    if (!supported) return null;

    if ('Notification' in window) {
      const permission = await window.Notification.requestPermission();
      if (permission !== 'granted') return null;
    }

    const messaging: Messaging = getMessaging(appInstance);

    if (onForegroundMessage) {
      onMessage(messaging, (payload) => {
        onForegroundMessage({
          title: payload.notification?.title,
          body: payload.notification?.body,
        });
      });
    }

    let swRegistration: ServiceWorkerRegistration | undefined;
    if ('serviceWorker' in navigator) {
      swRegistration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    }

    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: swRegistration,
    });

    return token || null;
  } catch {
    return null;
  }
}
