import { Injectable, effect, inject, signal } from '@angular/core';
import { AuthService } from './auth.service';
import { AppUser, UserProfileService } from './user-profile.service';
import { ErrorLogger } from './error-logger';

// Oturum açan kullanıcının profilini (kurum ve rol bilgisiyle) uygulama genelinde tutar;
// ayarlar modülü ve Apps Script veritabanı katmanı bu sinyalleri kullanır.
@Injectable({ providedIn: 'root' })
export class KimlikService {
  private readonly auth = inject(AuthService);
  private readonly profiles = inject(UserProfileService);
  private readonly logger = inject(ErrorLogger);

  readonly profil = signal<AppUser | null>(null);
  readonly kullaniciId = signal('');
  readonly organizationId = signal('');
  readonly role = signal('');
  readonly hazir = signal(false);

  constructor() {
    effect(() => {
      const user = this.auth.user();
      if (!user) {
        this.profil.set(null);
        this.kullaniciId.set('');
        this.organizationId.set('');
        this.role.set('');
        this.hazir.set(false);
        return;
      }
      this.kullaniciId.set(user.uid);
      void this.yukle(user.uid);
    });
  }

  async yenile(): Promise<void> {
    const uid = this.kullaniciId();
    if (uid) {
      await this.yukle(uid);
    }
  }

  private async yukle(uid: string): Promise<void> {
    try {
      const profil = await this.profiles.profil(uid);
      this.profil.set(profil);
      this.organizationId.set(profil?.organizationId ?? '');
      this.role.set(profil?.role ?? '');
      this.hazir.set(true);
    } catch (error) {
      this.logger.warn('Kullanıcı profili yüklenemedi', error, { uid });
      this.profil.set(null);
      this.organizationId.set('');
      this.role.set('');
      this.hazir.set(false);
    }
  }
}