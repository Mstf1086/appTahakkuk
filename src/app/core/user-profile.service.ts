import { Injectable, inject } from '@angular/core';
import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { ErrorLogger } from './error-logger';

export const USERS_COLLECTION = 'users';
export const ORGANIZATIONS_COLLECTION = 'organizations';

export type UserRole = 'siteAdmin' | 'orgAdmin' | 'user';

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  providerIds: string[];
  lastSignInAt: string | null;
  organizationId: string;
  role: UserRole;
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
    const fields = {
      email: user.email ?? null,
      displayName: name,
      providerIds: user.providerData.map((provider) => provider.providerId),
      lastSignInAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      const existing = await getDoc(ref);
      if (existing.exists()) {
        await setDoc(ref, fields, { merge: true });
        return;
      }
      // Yeni kullanıcı: kurum ve rol ataması site admin tarafından yapılır.
      await setDoc(ref, {
        uid: user.uid,
        ...fields,
        organizationId: '',
        role: 'user',
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      this.logger.warn('Kullanıcı belgesi Firestore’a yazılamadı', error, { uid: user.uid });
    }
  }

  async setDisplayName(uid: string, displayName: string): Promise<void> {
    await this.patch(uid, { displayName }, 'Ad soyad Firestore’a yazılamadı');
  }

  async profil(uid: string): Promise<AppUser | null> {
    if (!db) {
      return null;
    }
    const snapshot = await getDoc(doc(db, USERS_COLLECTION, uid));
    if (!snapshot.exists()) {
      return null;
    }
    return toAppUser(snapshot.id, snapshot.data());
  }

  // Kurum yönetimi ve kullanıcı listeleri için tüm kullanıcılar (rol bilgisiyle).
  async listUsers(): Promise<AppUser[]> {
    if (!db) {
      return [];
    }
    try {
      const snapshot = await getDocs(collection(db, USERS_COLLECTION));
      const users = snapshot.docs.map((docSnapshot) => toAppUser(docSnapshot.id, docSnapshot.data()));
      return users.sort((a, b) => (a.email ?? '').localeCompare(b.email ?? '', 'tr'));
    } catch (error) {
      this.logger.warn('Kullanıcı listesi Firestore’dan okunamadı', error);
      throw error;
    }
  }

  async setRole(uid: string, role: UserRole): Promise<void> {
    await this.patch(uid, { role }, 'Kullanıcı rolü güncellenemedi');
  }

  async setOrganization(uid: string, organizationId: string): Promise<void> {
    await this.patch(uid, { organizationId }, 'Kullanıcının kurumu güncellenemedi');
  }

  private async patch(uid: string, fields: Record<string, unknown>, context: string): Promise<void> {
    if (!db) {
      return;
    }
    try {
      // merge: yeni oluşturulmuş kullanıcı belgesi de ilk kez yazılabilir.
      await setDoc(doc(db, USERS_COLLECTION, uid), { uid, ...fields, updatedAt: serverTimestamp() }, { merge: true });
    } catch (error) {
      this.logger.warn(context, error, { uid });
      throw error;
    }
  }
}

function toAppUser(uid: string, data: Record<string, unknown>): AppUser {
  return {
    uid,
    email: typeof data['email'] === 'string' ? data['email'] : null,
    displayName: typeof data['displayName'] === 'string' ? data['displayName'] : null,
    providerIds: Array.isArray(data['providerIds'])
      ? data['providerIds'].filter((id): id is string => typeof id === 'string')
      : [],
    lastSignInAt: toIsoString(data['lastSignInAt']),
    organizationId: typeof data['organizationId'] === 'string' ? data['organizationId'] : '',
    role: isUserRole(data['role']) ? data['role'] : 'user',
  };
}

function isUserRole(value: unknown): value is UserRole {
  return value === 'siteAdmin' || value === 'orgAdmin' || value === 'user';
}

function toIsoString(value: unknown): string | null {
  if (value instanceof Date) {
    return value.toISOString();
  }
  const withToDate = value as { toDate?: () => Date } | null;
  if (withToDate && typeof withToDate.toDate === 'function') {
    return withToDate.toDate().toISOString();
  }
  return null;
}