import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ErrorLogger } from '../../../core/error-logger';
import { AuthService } from '../../../core/auth.service';
import { KimlikService } from '../../../core/kimlik.service';
import { AppUser, UserProfileService, UserRole } from '../../../core/user-profile.service';
import { SeoService } from '../../../core/seo.service';
import { KurumBilgileri } from '../../settings/kurum-record';
import { KurumService } from '../../settings/kurum.service';

@Component({
  selector: 'app-kullanici-yonetimi',
  templateUrl: './kullanici-yonetimi.component.html',
  styleUrl: './kullanici-yonetimi.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KullaniciYonetimiComponent {
  private readonly kimlik = inject(KimlikService);
  private readonly profiles = inject(UserProfileService);
  private readonly kurumService = inject(KurumService);
  private readonly auth = inject(AuthService);
  private readonly logger = inject(ErrorLogger);
  private readonly seoService = inject(SeoService);

  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly actionMessage = signal('');
  readonly actionError = signal('');
  readonly kullanicilar = signal<AppUser[]>([]);
  readonly kurumlar = signal<KurumBilgileri[]>([]);

  readonly rol = this.kimlik.role;
  readonly kurumId = this.kimlik.organizationId;
  readonly siteAdmin = computed(() => this.rol() === 'siteAdmin');
  readonly kurumAdmin = computed(() => this.rol() === 'orgAdmin');
  readonly yonetici = computed(() => this.siteAdmin() || this.kurumAdmin());

  // Görünürlük: site admin tüm kullanıcıları görür; diğerleri yalnızca kendi kurumunun
  // kullanıcılarını (kurumu atanmamış kullanıcılar listelenmez). Arama kutusu filtreler.
  readonly kullaniciArama = signal('');
  readonly gorunenKullanicilar = computed(() => {
    const term = this.kullaniciArama().trim().toLocaleLowerCase('tr');
    return this.temelKullaniciListesi().filter((user) => {
      if (!term) {
        return true;
      }
      const metinler = [user.email, user.displayName, this.kurumAdi(user.organizationId), this.rolEtiketi(user.role)];
      return metinler.some((metin) => (metin ?? '').toLocaleLowerCase('tr').includes(term));
    });
  });

  private readonly temelKullaniciListesi = computed(() => {
    if (this.siteAdmin()) {
      return this.kullanicilar();
    }
    const kurumId = this.kurumId();
    if (!kurumId) {
      return [];
    }
    return this.kullanicilar().filter((user) => user.organizationId === kurumId);
  });

  readonly kurumSecenekleri = computed(() => {
    if (this.siteAdmin()) {
      return this.kurumlar();
    }
    return this.kurumlar().filter((kurum) => kurum.organizationId === this.kurumId());
  });

  // Site adminin kurum tablosunda arama yapabilmesi için.
  readonly kurumArama = signal('');
  readonly gorunenKurumlar = computed(() => {
    const term = this.kurumArama().trim().toLocaleLowerCase('tr');
    if (!term) {
      return this.kurumlar();
    }
    return this.kurumlar().filter((kurum) =>
      [kurum.name, kurum.email, kurum.taxNo].some((metin) => (metin ?? '').toLocaleLowerCase('tr').includes(term)),
    );
  });

  // Kurum admini kullanıcılara site admini rolü veremez.
  readonly rolSecenekleri = computed<UserRole[]>(() =>
    this.siteAdmin() ? ['user', 'orgAdmin', 'siteAdmin'] : ['user', 'orgAdmin'],
  );

  readonly yeniKullanici = { eposta: '', sifre: '', adSoyad: '' };
  readonly yeniKullaniciKurumId = signal('');
  readonly yeniKurum = signal('');

  constructor() {
    this.seoService.setPage({
      title: 'Kullanıcı Yönetimi | Tahakkuk',
      description:
        'Tahakkuk kullanıcı yönetimi: kurumunuza bağlı kullanıcıları listeleyin; site ve kurum yöneticileri kullanıcı ve kurum atamalarını yapar.',
      path: '/modules/kullanici-yonetimi',
    });
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.kullanicilar.set(await this.profiles.listUsers());
      this.kurumlar.set(await this.kurumService.list());
      this.errorMessage.set('');
    } catch (error) {
      this.logger.error('Kullanıcı listesi yüklenemedi', error);
      this.errorMessage.set('Kullanıcı listesi yüklenemedi. Lütfen daha sonra tekrar deneyin.');
    } finally {
      this.loading.set(false);
    }
  }

  async rolDegistir(user: AppUser, role: UserRole): Promise<void> {
    if (role === user.role) {
      return;
    }
    await this.calistir(async () => {
      await this.profiles.setRole(user.uid, role);
      this.actionMessage.set(
        `${user.email ?? user.uid} kullanıcısının rolü ${rolEtiketi(role)} olarak güncellendi.`,
      );
    });
  }

  async kurumDegistir(user: AppUser, kurumId: string): Promise<void> {
    if (kurumId === user.organizationId) {
      return;
    }
    await this.calistir(async () => {
      await this.profiles.setOrganization(user.uid, kurumId);
      const kurum = this.kurumlar().find((item) => item.organizationId === kurumId);
      this.actionMessage.set(
        `${user.email ?? user.uid} kullanıcısının kurumu ${kurum?.name ?? kurumId} olarak atandı.`,
      );
    });
  }

  // Kurum adminliği: rol + kurum belgesindeki adminUid birlikte güncellenir.
  async kurumAdminYap(user: AppUser): Promise<void> {
    if (!user.organizationId) {
      this.actionError.set('Kullanıcıya önce kurum atanmalı.');
      return;
    }
    await this.calistir(async () => {
      await this.profiles.setRole(user.uid, 'orgAdmin');
      await this.kurumService.adminAta(user.organizationId, user.uid);
      this.actionMessage.set(`${user.email ?? user.uid} kullanıcısı kurum yöneticisi yapıldı.`);
    });
  }

  // Kurum admini yeni kullanıcı ekler: hesap açılır ve kendi kurumuna atanır.
  async kullaniciEkle(): Promise<void> {
    const eposta = this.yeniKullanici.eposta.trim();
    const sifre = this.yeniKullanici.sifre;
    const adSoyad = this.yeniKullanici.adSoyad.trim();
    if (!eposta || !sifre) {
      this.actionError.set('E-posta ve şifre zorunludur.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eposta)) {
      this.actionError.set('Geçerli bir e-posta adresi girin.');
      return;
    }
    if (sifre.length < 6) {
      this.actionError.set('Şifre en az 6 karakter olmalıdır.');
      return;
    }
    const hedefKurumId = this.siteAdmin()
      ? (this.yeniKullaniciKurumId() || (this.kurumlar()[0]?.organizationId ?? ''))
      : this.kurumId();
    if (!hedefKurumId) {
      this.actionError.set('Kullanıcı eklemek için önce bir kurum seçin/atanın.');
      return;
    }
    await this.calistir(async () => {
      const uid = await this.auth.kullaniciOlustur(eposta, sifre, adSoyad);
      await this.profiles.setOrganization(uid, hedefKurumId);
      await this.profiles.setRole(uid, 'user');
      this.actionMessage.set(`${eposta} kullanıcısı eklendi ve kuruma atandı.`);
      this.yeniKullanici.eposta = '';
      this.yeniKullanici.sifre = '';
      this.yeniKullanici.adSoyad = '';
    });
  }

  async kurumOlustur(): Promise<void> {
    const kurumAdi = this.yeniKurum().trim();
    if (!kurumAdi) {
      this.actionError.set('Kurum adı zorunludur.');
      return;
    }
    await this.calistir(async () => {
      const adminUid = this.kimlik.kullaniciId();
      await this.kurumService.olustur(kurumAdi, adminUid);
      this.yeniKurum.set('');
      this.actionMessage.set(`${kurumAdi} kurumu oluşturuldu.`);
    });
  }

  kurumAdi(kurumId: string): string {
    return this.kurumlar().find((kurum) => kurum.organizationId === kurumId)?.name ?? (kurumId || '-');
  }

  // Kurum tablosunda yönetici kolonu için: adminUid ile eşleşen kullanıcının e-postası.
  kurumYoneticisi(kurum: KurumBilgileri): string {
    if (!kurum.adminUid) {
      return '-';
    }
    return this.kullanicilar().find((kullanici) => kullanici.uid === kurum.adminUid)?.email ?? '-';
  }

  async yenile(): Promise<void> {
    await this.load();
  }

  rolEtiketi(rol: string): string {
    return rolEtiketi(rol);
  }

  private async calistir(islem: () => Promise<void>): Promise<void> {
    this.actionMessage.set('');
    this.actionError.set('');
    try {
      await islem();
      await this.load();
    } catch (error) {
      this.logger.error('Kullanıcı yönetimi işlemi başarısız', error);
      this.actionError.set('İşlem başarısız oldu. Lütfen tekrar deneyin.');
    }
  }
}

export function rolEtiketi(rol: string): string {
  return rol === 'siteAdmin'
    ? 'Site yöneticisi'
    : rol === 'orgAdmin'
      ? 'Kurum yöneticisi'
      : 'Kullanıcı';
}