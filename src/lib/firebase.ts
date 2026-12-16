import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  Firestore,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
} from 'firebase/firestore';
import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';

// User-provided Firebase configuration for portfolio-597ea
export const firebaseConfig = {
  apiKey: 'AIzaSyAEVs8GEPBUyd7zG-ukuZ92DcMZ3AwFud4',
  authDomain: 'portfolio-597ea.firebaseapp.com',
  projectId: 'portfolio-597ea',
  storageBucket: 'portfolio-597ea.firebasestorage.app',
  messagingSenderId: '97282456382',
  appId: '1:97282456382:web:a82b9524ee8697b171ca6f',
  measurementId: 'G-4JV78L6KSK',
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

let firestoreInstance: Firestore;
try {
  firestoreInstance = initializeFirestore(app, {
    experimentalAutoDetectLongPolling: true,
  });
} catch {
  firestoreInstance = getFirestore(app);
}
export const db = firestoreInstance;

export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function initAnalytics() {
  try {
    if (typeof window !== 'undefined' && (await isSupported())) {
      return getAnalytics(app);
    }
  } catch {
    // Analytics optional in sandboxed frames
  }
  return null;
}

export async function testConnection(): Promise<{ ok: boolean; reason?: string }> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, reason: message };
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function compressImageToDataUrl(file: File, maxDim: number, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const isPng = file.type === 'image/png';
        const mime = isPng ? 'image/png' : 'image/jpeg';
        const output = canvas.toDataURL(mime, isPng ? undefined : quality);
        resolve(output);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads media to Firebase Storage when rules permit; gracefully falls back to
 * a compact canvas-compressed Data URL so logo & project uploads work reliably
 * even before Storage CORS/rules are configured.
 */
export async function uploadMediaFile(
  file: File,
  folder: string,
  options?: { maxDim?: number; quality?: number }
): Promise<{ url: string; via: 'storage' | 'inline' }> {
  const maxDim = options?.maxDim ?? 900;
  const quality = options?.quality ?? 0.8;

  try {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageRef = ref(storage, `media/${folder}/${Date.now()}_${safeName}`);
    const uploadPromise = uploadBytes(storageRef, file);
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Storage upload timeout')), 4500)
    );
    await Promise.race([uploadPromise, timeoutPromise]);
    const url = await getDownloadURL(storageRef);
    return { url, via: 'storage' };
  } catch {
    const dataUrl = await compressImageToDataUrl(file, maxDim, quality);
    return { url: dataUrl, via: 'inline' };
  }
}
