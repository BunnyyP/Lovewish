import {
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  query,
  where,
  limit,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import {
  getFirebaseClient,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './firebaseClient';
import {
  BirthdayConfig,
  CategoryItem,
  OrderRecord,
  PackagePlan,
  PaymentRecord,
  PlatformSettings,
  SurpriseProject,
  UserProfile,
} from '../types';
import { compressBase64Image } from '../utils/imageCompressor';
import { uploadMediaToCloudStorage } from './mediaCloudService';

export interface CloudSyncResult {
  success: boolean;
  message: string;
}

// Run startup connection check on client load
if (typeof window !== 'undefined') {
  testConnection().catch(() => {});
}

async function uploadBase64MediaIfNeeded(
  dataUrl: string | undefined,
  defaultName: string,
  type: string
): Promise<string | undefined> {
  if (!dataUrl || typeof dataUrl !== 'string') return dataUrl;
  if (!dataUrl.startsWith('data:')) return dataUrl;

  try {
    const result = await uploadMediaToCloudStorage(dataUrl, defaultName, type);
    if (result && result.url) {
      return result.url;
    }
  } catch {
    // Ignore upload notice
  }
  return dataUrl;
}

export async function sanitizeConfigMediaForCloud(config: BirthdayConfig): Promise<BirthdayConfig> {
  const sanitized = JSON.parse(JSON.stringify(config)) as BirthdayConfig;
  const tasks: Promise<void>[] = [];

  if (sanitized.introMusicAudioUrl?.startsWith('data:')) {
    tasks.push(
      uploadBase64MediaIfNeeded(
        sanitized.introMusicAudioUrl,
        sanitized.introMusicAudioName || 'intro_music.mp3',
        'audio/mpeg'
      ).then((res) => {
        if (res) sanitized.introMusicAudioUrl = res;
      })
    );
  }

  if (sanitized.musicAudioUrl?.startsWith('data:')) {
    tasks.push(
      uploadBase64MediaIfNeeded(
        sanitized.musicAudioUrl,
        sanitized.musicAudioName || 'background_music.mp3',
        'audio/mpeg'
      ).then((res) => {
        if (res) sanitized.musicAudioUrl = res;
      })
    );
  }

  if (sanitized.celebrationVideoUrl?.startsWith('data:')) {
    tasks.push(
      uploadBase64MediaIfNeeded(
        sanitized.celebrationVideoUrl,
        sanitized.celebrationVideoName || 'celebration_video.mp4',
        'video/mp4'
      ).then((res) => {
        if (res) sanitized.celebrationVideoUrl = res;
      })
    );
  }

  if (sanitized.surpriseBoxMediaUrl?.startsWith('data:')) {
    tasks.push(
      uploadBase64MediaIfNeeded(
        sanitized.surpriseBoxMediaUrl,
        sanitized.surpriseBoxMediaName || 'surprise_media',
        sanitized.surpriseBoxMediaType === 'video' ? 'video/mp4' : 'image/jpeg'
      ).then((res) => {
        if (res) sanitized.surpriseBoxMediaUrl = res;
      })
    );
  }

  if (Array.isArray(sanitized.polaroids)) {
    tasks.push(
      Promise.all(
        sanitized.polaroids.map(async (polaroid) => {
          if (polaroid.url && polaroid.url.startsWith('data:image')) {
            const compressed = await compressBase64Image(polaroid.url, 600, 0.72);
            return { ...polaroid, url: compressed };
          }
          return polaroid;
        })
      ).then((list) => {
        sanitized.polaroids = list;
      })
    );
  }

  await Promise.race([Promise.all(tasks), new Promise((resolve) => setTimeout(resolve, 6000))]);
  return sanitized;
}

/**
 * Syncs a customer's SurpriseProject document to Firestore when signed into Firebase Auth.
 */
export async function syncProjectToFirestore(project: SurpriseProject): Promise<void> {
  const { db, auth } = getFirebaseClient();
  if (!db || !auth?.currentUser) return;

  const docPath = `surpriseProjects/${project.id}`;
  try {
    await setDoc(
      doc(db, 'surpriseProjects', project.id),
      {
        ...project,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function fetchPublicProjectFromFirestore(shareId: string): Promise<SurpriseProject | null> {
  const { db } = getFirebaseClient();
  if (!db) return null;
  const docPath = `surpriseProjects/${shareId}`;
  try {
    const snap = await getDoc(doc(db, 'surpriseProjects', shareId));
    if (snap.exists()) {
      return snap.data() as SurpriseProject;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function fetchCustomerOrdersFromFirestore(uid: string): Promise<OrderRecord[]> {
  const { db, auth } = getFirebaseClient();
  if (!db || !auth?.currentUser) return [];
  const colPath = 'orders';
  try {
    const q = query(collection(db, colPath), where('customerUid', '==', uid), limit(50));
    const snaps = await getDocs(q);
    return snaps.docs.map((d) => d.data() as OrderRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function fetchCategoriesFromFirestore(): Promise<CategoryItem[]> {
  const { db } = getFirebaseClient();
  if (!db) return [];
  const colPath = 'categories';
  try {
    const q = query(collection(db, colPath), limit(50));
    const snaps = await getDocs(q);
    return snaps.docs.map((d) => d.data() as CategoryItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function fetchPackagesFromFirestore(): Promise<PackagePlan[]> {
  const { db } = getFirebaseClient();
  if (!db) return [];
  const colPath = 'packages';
  try {
    const q = query(collection(db, colPath), limit(50));
    const snaps = await getDocs(q);
    return snaps.docs.map((d) => d.data() as PackagePlan);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function saveUserProfileToFirestore(profile: UserProfile): Promise<void> {
  const { db, auth } = getFirebaseClient();
  if (!db || !auth?.currentUser) return;
  const path = `users/${profile.uid}`;
  try {
    await setDoc(
      doc(db, 'users', profile.uid),
      {
        ...profile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function savePlatformSettingsToFirestore(settings: PlatformSettings): Promise<void> {
  const { db, auth } = getFirebaseClient();
  if (!db || !auth?.currentUser?.emailVerified) return;
  const path = 'platformSettings/public';
  const payload: Record<string, unknown> = {
    brandName: settings.brandName || 'LoveWish',
    tagline: settings.tagline || '',
    upiId: settings.upiId || 'lovewish.pay@upi',
    upiMerchantName: settings.upiMerchantName || '',
    upiQrUrl: settings.upiQrUrl || '',
    paymentInstructions: settings.paymentInstructions || '',
    supportEmail: settings.supportEmail || '',
    supportPhone: settings.supportPhone || '',
    whatsappNumber: settings.whatsappNumber || '',
    heroBannerTitle: settings.heroBannerTitle || '',
    heroBannerSubtitle: settings.heroBannerSubtitle || '',
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'platformSettings', 'public'), payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function savePaymentToFirestore(payment: PaymentRecord): Promise<void> {
  const { db, auth } = getFirebaseClient();
  if (!db || !auth?.currentUser?.emailVerified) return;
  const path = `payments/${payment.id}`;
  const createdTs = payment.createdAt
    ? Timestamp.fromDate(new Date(payment.createdAt))
    : serverTimestamp();
  const payload: Record<string, unknown> = {
    id: payment.id,
    orderId: payment.orderId,
    orderCode: payment.orderCode || '',
    customerUid: payment.customerUid,
    amount: Number(payment.amount),
    method: 'upi',
    upiId: payment.upiId || '',
    utrNumber: payment.utrNumber || '',
    screenshotUrl: payment.screenshotUrl || '',
    status: payment.status,
    adminNote: payment.adminNote || '',
    createdAt: createdTs,
    updatedAt: serverTimestamp(),
  };
  if (payment.verifiedBy) {
    payload.verifiedBy = payment.verifiedBy;
  }
  if (payment.verifiedAt) {
    payload.verifiedAt = Timestamp.fromDate(new Date(payment.verifiedAt));
  }
  try {
    await setDoc(doc(db, 'payments', payment.id), payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
