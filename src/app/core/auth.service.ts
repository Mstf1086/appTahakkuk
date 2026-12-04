import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  User,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { getApps, initializeApp } from 'firebase/app';
import { environment } from '../../environments/environment';
import { auth } from './firebase';
import { ErrorLogger } from './error-logger';
import { UserProfileService } from './user-profile.service';

export type AuthMode = 'login' | 'register';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly router = inject(Router);
  private readonly logger = inject(ErrorLogger);
  private readonly profiles = inject(UserProfileService);
  private readonly currentUser = signal<User | null>(null);
  private readonly stateReady = signal(false);
  private resolveState: ((user: User | null) => void) | null = null;
  private readonly statePromise = new Promise<User | null>((resolve) => {
    this.resolveState = resolve;
  });

  readonly user = this.currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUser() !== null);
  readonly isConfigured = auth !== null;

  constructor() {
    if (!auth) {
      this.stateReady.set(true);
      this.resolveState?.(null);
      return;
    }

    onAuthStateChanged(auth, (user) => {
      this.currentUser.set(user);
      this.stateReady.set(true);
      this.resolveState?.(user);
      this.resolveState = null;
      // E-posta/Google girişi, kayıt ve oturum geri yükleme tek noktada kapsanır.
      if (user) {
        void this.profiles.ensureUser(user);
      }
    });
  }

  async waitForAuthState(): Promise<User | null> {
    if (this.stateReady()) {
      return this.currentUser();
    }
    return this.statePromise;
  }

  // Apps Script veritabanına giden isteklerde kullanılan Firebase ID token'ı.
  // Token 1 saatte bir biter; forceRefresh ile Apps Script'in önbelleği dışına çıkılır.
  async veriTasiyiciToken(forceRefresh = false): Promise<string> {
    const user = this.currentUser();
    if (!user) {
      return '';
    }
    try {
      return await user.getIdToken(forceRefresh);
    } catch (error) {
      this.logger.warn('Firebase ID token alınamadı', error);
      return '';
    }
  }

  async login(email: string, password: string): Promise<void> {
    const client = this.requireAuth();
    await signInWithEmailAndPassword(client, email, password);
  }

  // Google ile giriş: Firebase kendi OAuth popup'ını açar; ek Cloud Console yapılandırması
  // gerektirmez.
  async loginWithGoogle(): Promise<void> {
    const client = this.requireAuth();
    const credential = await signInWithPopup(client, new GoogleAuthProvider());
    void this.profiles.ensureUser(credential.user);
  }

  async register(email: string, password: string, displayName: string): Promise<void> {
    const client = this.requireAuth();
    const credential = await createUserWithEmailAndPassword(client, email, password);
    if (displayName) {
      await updateProfile(credential.user, { displayName });
    }
    void this.profiles.ensureUser(credential.user, (displayName || credential.user.displayName) ?? undefined);
  }

  // Kurum admininin kullanıcı eklemesi: ana oturumu etkilenmeden ikincil bir uygulama
  // örneği üzerinden hesap oluşturulur; yeni kullanıcının uid'si döner (kurum/rol ataması
  // çağıran tarafında yapılır).
  async kullaniciOlustur(email: string, password: string, displayName: string): Promise<string> {
    const config = environment.firebase;
    let secondary = getApps().find((app) => app.name === 'kullanici-olustur');
    if (!secondary) {
      secondary = initializeApp(config, 'kullanici-olustur');
    }
    const client = getAuth(secondary);
    const credential = await createUserWithEmailAndPassword(client, email, password);
    if (displayName) {
      await updateProfile(credential.user, { displayName });
    }
    await signOut(client);
    return credential.user.uid;
  }

  async logout(): Promise<void> {
    const client = this.requireAuth();
    await signOut(client);
    this.clearAppBrowserData();
    await this.router.navigate(['/login']);
  }

  private clearAppBrowserData(): void {
    for (const store of [sessionStorage, localStorage]) {
      try {
        const keys: string[] = [];
        for (let index = 0; index < store.length; index += 1) {
          const key = store.key(index);
          if (key?.startsWith('tahakkuk.')) {
            keys.push(key);
          }
        }
        for (const key of keys) {
          store.removeItem(key);
        }
      } catch (error) {
        // Gizli sekme veya depolama erişimi kapali olabilir.
        this.logger.warn('Çıkışta tarayıcı deposu temizlenemedi', error);
      }
    }
  }

  async updateDisplayName(displayName: string): Promise<void> {
    const user = this.currentUser();
    if (!user) {
      return;
    }
    await updateProfile(user, { displayName });
    this.currentUser.set({ ...user, displayName } as User);
    void this.profiles.setDisplayName(user.uid, displayName);
  }

  private requireAuth() {
    if (!auth) {
      throw new Error('FIREBASE_NOT_CONFIGURED');
    }
    return auth;
  }
}
