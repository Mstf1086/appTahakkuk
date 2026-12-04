import { Injectable, inject } from '@angular/core';
import { addDoc, collection, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../core/firebase';
import { ORGANIZATIONS_COLLECTION } from '../../core/user-profile.service';
import { ErrorLogger } from '../../core/error-logger';
import { KurumBilgileri, emptyKurum, toKurum } from './kurum-record';

// Kurumlar kurum bazlı çalışır: tüm kullanıcı kayıtları kuruma bağlanır. Kurum oluşturma ve
// kurum ataması site admin yapar; kurum admin yalnızca kendi kurumunu düzenler.
@Injectable({ providedIn: 'root' })
export class KurumService {
  private readonly logger = inject(ErrorLogger);

  async list(): Promise<KurumBilgileri[]> {
    if (!db) {
      return [];
    }
    const snapshot = await getDocs(collection(db, ORGANIZATIONS_COLLECTION));
    return snapshot.docs
      .map((docSnapshot) => toKurum(docSnapshot.data(), docSnapshot.id))
      .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  }

  async yukle(kurumId: string): Promise<KurumBilgileri> {
    if (!db || !kurumId) {
      return emptyKurum();
    }
    const snapshot = await getDoc(doc(db, ORGANIZATIONS_COLLECTION, kurumId));
    if (!snapshot.exists()) {
      return emptyKurum();
    }
    return toKurum(snapshot.data(), kurumId);
  }

  // Site admin yeni kurum oluşturur; kimlik döner (kullanıcılara kurum ataması için).
  async olustur(kurumAdi: string, adminUid: string): Promise<string> {
    if (!db) {
      throw new Error('Veritabanı yapılandırılmamış.');
    }
    const ref = await addDoc(collection(db, ORGANIZATIONS_COLLECTION), {
      name: kurumAdi.trim(),
      adminUid,
      olusturmaTarihi: serverTimestamp(),
    });
    return ref.id;
  }

  async kaydet(kurum: KurumBilgileri): Promise<void> {
    if (!db) {
      throw new Error('Veritabanı yapılandırılmamış.');
    }
    const ref = doc(db, ORGANIZATIONS_COLLECTION, kurum.organizationId);
    const fields: Record<string, unknown> = {
      name: kurum.name.trim(),
      taxNo: kurum.taxNo.trim(),
      address: kurum.address.trim(),
      city: kurum.city.trim(),
      district: kurum.district.trim(),
      phone: kurum.phone.trim(),
      email: kurum.email.trim(),
      authorizedPerson: kurum.authorizedPerson.trim(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(ref, fields, { merge: true });
    } catch (error) {
      this.logger.warn('Kurum bilgileri Firestore’a yazılamadı', error, { kurumId: kurum.organizationId });
      throw error;
    }
  }

  // Kurum adminliği devri: yeni admin kullanıcısı atanır.
  async adminAta(kurumId: string, adminUid: string): Promise<void> {
    if (!db) {
      throw new Error('Veritabanı yapılandırılmamış.');
    }
    await setDoc(
      doc(db, ORGANIZATIONS_COLLECTION, kurumId),
      { adminUid, guncellenmeTarihi: serverTimestamp() },
      { merge: true },
    );
  }
}