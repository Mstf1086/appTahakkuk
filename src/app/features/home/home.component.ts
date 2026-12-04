import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../core/seo.service';
import { KimlikService } from '../../core/kimlik.service';

interface HomeModule {
  code: string;
  title: string;
  description: string;
  path?: string;
}

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  templateUrl: './home.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './home.component.css',
})
export class HomeComponent {
  private readonly seoService = inject(SeoService);
  private readonly kimlik = inject(KimlikService);

  // Kullanıcı Yönetimi kartı yalnızca site ve kurum yöneticilerine görünür.
  readonly yoneticiMi = computed(() => {
    const rol = this.kimlik.role();
    return rol === 'siteAdmin' || rol === 'orgAdmin';
  });

  constructor() {
    this.seoService.setPage({
      title: 'Anasayfa | Tahakkuk',
      description:
        'Tahakkuk anasayfasından modüllere erişin: dosya, sözleşme, kabul teklif belgesi, kabul tutanağı ve hakediş raporu modülleriyle damga vergisi hesaplama aracı.',
      keywords:
        'tahakkuk, anasayfa, dosya modülü, sözleşme, kabul teklif belgesi, kabul tutanağı, hakediş raporu, damga vergisi hesaplama',
      path: '/anasayfa',
    });
  }

  readonly mainModules: HomeModule[] = [
    {
      code: 'DS',
      title: 'Dosya Modülü',
      description:
        'İş kayıtlarını oluşturun, düzenleyin ve silin; kayıtlar veritabanındaki "dosyalar" sayfasına otomatik yazılır.',
      path: '/modules/dosya',
    },
    {
      code: 'SZ',
      title: 'Sözleşme Modülü',
      description:
        'Tüm sözleşmeleri tek listede arayın ve açın; sözleşme yönetimi Dosya Modülü\'ndeki "Sözleşme Aç" düğmesiyle yapılır.',
      path: '/modules/sozlesmeler',
    },
    {
      code: 'HK',
      title: 'Hizmet İşleri Kabul Teklif Belgesi',
      description:
        'Tüm kabul teklif belgelerini (KİK056.0/H) listede arayın; "Aç" düğmesi belgeyi HİKTB modülünde görüntüler.',
      path: '/modules/hiktb-liste',
    },
    {
      code: 'TK',
      title: 'Hizmet İşleri Kabul Tutanağı',
      description:
        'Tüm kabul tutanaklarını (KİK057.0/H) listede arayın; "Aç" düğmesi tutanağı tutanak modülünde görüntüler.',
      path: '/modules/tutanak-liste',
    },
    {
      code: 'HR',
      title: 'Hakediş Raporu',
      description:
        'Tüm hakediş raporlarını listede arayın; "Aç" düğmesi raporu hakediş modülünde görüntüler.',
      path: '/modules/hakedis-liste',
    },
  ];

  readonly helperModules: HomeModule[] = [
    {
      code: 'DV',
      title: 'Damga Vergisi Hesaplama',
      description: 'KDV hariç fatura bedeli üzerinden damga vergisi kesintisi hesaplar.',
      path: '/modules/damga-vergisi-modulu',
    },
    {
      code: 'KY',
      title: 'Kullanıcı Yönetimi',
      description:
        'Kullanıcıları ve kurumları yönetin; site ve kurum yöneticileri rol ve kurum ataması yapar.',
      path: '/modules/kullanici-yonetimi',
    },
  ];
}
