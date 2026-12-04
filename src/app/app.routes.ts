import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { adminGuard } from './core/admin.guard';
import { hiktbContractGuard } from './features/modules/contracts/contract-guard.service';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/login/login.component').then((m) => m.LoginComponent),
    title: 'Giriş | Tahakkuk',
  },
  {
    path: '',
    loadComponent: () => import('./layout/shell.component').then((m) => m.ShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'anasayfa' },
      {
        path: 'anasayfa',
        loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
        title: 'Anasayfa | Tahakkuk',
      },
      {
        path: 'modules/damga-vergisi-modulu',
        loadComponent: () =>
          import('./features/modules/stamp-tax/stamp-tax.component').then((m) => m.StampTaxComponent),
        title: 'Damga Vergisi Hesaplama | Tahakkuk',
      },
      {
        path: 'modules/dosya',
        loadComponent: () =>
          import('./features/modules/documents/documents.component').then(
            (m) => m.DocumentsComponent,
          ),
        title: 'Dosya Modülü | Tahakkuk',
      },
      {
        path: 'modules/sozlesmeler',
        loadComponent: () =>
          import('./features/modules/contracts/contracts-liste.component').then(
            (m) => m.ContractsListeComponent,
          ),
        title: 'Sözleşmeler | Tahakkuk',
      },
      {
        path: 'modules/sozlesme/:recordNumber',
        loadComponent: () =>
          import('./features/modules/contracts/contracts.component').then(
            (m) => m.ContractsComponent,
          ),
        title: 'Sözleşme Modülü | Tahakkuk',
      },
      {
        path: 'modules/hiktb-liste',
        loadComponent: () =>
          import('./features/modules/hiktb/hiktb-liste.component').then(
            (m) => m.HiktbListeComponent,
          ),
        title: 'Hizmet İşleri Kabul Teklif Belgeleri | Tahakkuk',
      },
      {
        path: 'modules/hiktb/:recordNumber/:contractId',
        canActivate: [hiktbContractGuard],
        loadComponent: () =>
          import('./features/modules/hiktb/hiktb.component').then((m) => m.HiktbComponent),
        title: 'Hizmet İşleri Kabul Teklif Belgesi | Tahakkuk',
      },
      {
        path: 'modules/tutanak-liste',
        loadComponent: () =>
          import('./features/modules/hiktb-tutanak/tutanak-liste.component').then(
            (m) => m.TutanakListeComponent,
          ),
        title: 'Hizmet İşleri Kabul Tutanakları | Tahakkuk',
      },
      {
        path: 'modules/tutanak/:recordNumber/:contractId/:belgeId',
        canActivate: [hiktbContractGuard],
        loadComponent: () =>
          import('./features/modules/hiktb-tutanak/tutanak.component').then(
            (m) => m.TutanakComponent,
          ),
        title: 'Hizmet İşleri Kabul Tutanağı | Tahakkuk',
      },
      {
        path: 'modules/hakedis-liste',
        loadComponent: () =>
          import('./features/modules/hakedis/hakedis-liste.component').then(
            (m) => m.HakedisListeComponent,
          ),
        title: 'Hakediş Raporları | Tahakkuk',
      },
      {
        path: 'modules/hakedis/:recordNumber/:contractId/:belgeId/:tutanakId',
        canActivate: [hiktbContractGuard],
        loadComponent: () =>
          import('./features/modules/hakedis/hakedis.component').then(
            (m) => m.HakedisComponent,
          ),
        title: 'Hakediş Raporu | Tahakkuk',
      },
      {
        path: 'profile',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/profile/profile.component').then((m) => m.ProfileComponent),
        title: 'Profil | Tahakkuk',
      },
      {
        path: 'modules/ayarlar',
        canActivate: [authGuard],
        loadComponent: () => import('./features/settings/settings.component').then((m) => m.SettingsComponent),
        title: 'Ayarlar | Tahakkuk',
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'kurum-bilgileri' },
          {
            path: 'kurum-bilgileri',
            loadComponent: () =>
              import('./features/settings/kurum-bilgileri.component').then(
                (m) => m.KurumBilgileriComponent,
              ),
            title: 'Kurum Bilgileri | Tahakkuk',
          },
        ],
      },
      {
        path: 'modules/kullanici-yonetimi',
        canActivate: [authGuard, adminGuard],
        loadComponent: () =>
          import('./features/modules/kullanici-yonetimi/kullanici-yonetimi.component').then(
            (m) => m.KullaniciYonetimiComponent,
          ),
        title: 'Kullanıcı Yönetimi | Tahakkuk',
      },
      {
        path: 'policy',
        loadComponent: () =>
          import('./features/legal/policy.component').then((m) => m.PolicyComponent),
        title: 'Gizlilik Politikası | Tahakkuk',
      },
      {
        path: 'terms',
        loadComponent: () =>
          import('./features/legal/terms.component').then((m) => m.TermsComponent),
        title: 'Kullanım Koşulları | Tahakkuk',
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
