import { Injectable, inject } from '@angular/core';
import { User } from 'firebase/auth';
import {
  DocumentData,
  deleteField,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { ErrorLogger } from './error-logger';

export const USERS_COLLECTION = 'kullanıcılar';

export interface DriveLinkInfo {
  uid: string;
  email: string;
  folderName: string;
  folderId: string;
  folderUrl: string;
  connectedAt: string;
}

@Injectable({ providedIn: 'root' })
export class UserProfileService {
  private readonly logger = inject(ErrorLogger);

  async ensureUser(user: User, displayName?: string): Promise<void> {
    if (!db) {
      return;
    }
    const ref = doc(db, USERS_COLLECTION, user.uid);
    const name = displayName ?? user.displayName ?? null;
    const fields: DocumentData = {
      email: user.email ?? null,
      displayName: name,
      providerIds: user.providerData.map((provider) => provider.providerId),
      lastSignInAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      const existing = await getDoc(ref);
      if (existing.exists()) {
        await updateDoc(ref, fields);
        return;
      }
      await setDoc(ref, { uid: user.uid, ...fields, createdAt: serverTimestamp() });
    } catch (error) {
      this.logger.warn('Kullanıcı belgesi Firestore’a yazılamadı', error, { uid: user.uid });
    }
  }

  async setDisplayName(uid: string, displayName: string): Promise<void> {
    await this.patch(uid, { displayName }, 'Ad soyad Firestore’a yazılamadı');
  }

  async setDriveLink(info: DriveLinkInfo): Promise<void> {
    await this.patch(info.uid, { driveLink: info }, 'Drive bağlantısı Firestore’a yazılamadı');
  }

  async getDriveLink(uid: string): Promise<DriveLinkInfo | null> {
    if (!db) {
      return null;
    }
    try {
      const snapshot = await getDoc(doc(db, USERS_COLLECTION, uid));
      if (!snapshot.exists()) {
        return null;
      }
      return normalizeDriveLink(snapshot.data()['driveLink'], uid);
    } catch (error) {
      this.logger.warn('Drive bağlantısı Firestore’dan okunamadı', error, { uid });
      return null;
    }
  }

  async clearDriveLink(uid: string): Promise<void> {
    await this.patch(
      uid,
      { driveLink: deleteField() },
      'Drive bağlantısı Firestore’dan silinemedi',
    );
  }

  private async patch(uid: string, fields: DocumentData, context: string): Promise<void> {
    if (!db) {
      return;
    }
    try {
      await updateDoc(doc(db, USERS_COLLECTION, uid), { ...fields, updatedAt: serverTimestamp() });
    } catch (error) {
      this.logger.warn(context, error, { uid });
    }
  }
}

function normalizeDriveLink(value: unknown, uid: string): DriveLinkInfo | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const info = value as Partial<DriveLinkInfo>;
  if (
    info.uid !== uid ||
    !info.email ||
    !info.folderId ||
    !info.folderUrl ||
    !info.connectedAt
  ) {
    return null;
  }
  return {
    uid,
    email: info.email,
    folderName: info.folderName ?? 'tahakkuk.web.app',
    folderId: info.folderId,
    folderUrl: info.folderUrl,
    connectedAt: info.connectedAt,
  };
}
