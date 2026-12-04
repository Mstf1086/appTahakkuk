import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { KimlikService } from './kimlik.service';

// Yalnızca site yöneticisi (siteAdmin) ve kurum yöneticisi (orgAdmin) geçebilir;
// diğer kullanıcılar ve misafirler anasayfaya yönlendirilir.
export const adminGuard: CanActivateFn = async (_route, state) => {
  const authService = inject(AuthService);
  const kimlik = inject(KimlikService);
  const router = inject(Router);

  const user = await authService.waitForAuthState();
  if (!user) {
    return router.createUrlTree(['/login'], {
      queryParams: { returnUrl: state.url },
    });
  }

  if (!kimlik.hazir()) {
    // Profil sinyalleri AuthService etkisiyle yüklenir; kısa bir bekleme yeterli olur.
    for (let deneme = 0; deneme < 20 && !kimlik.hazir(); deneme++) {
      await new Promise((coz) => setTimeout(coz, 100));
    }
  }

  const rol = kimlik.role();
  if (rol === 'siteAdmin' || rol === 'orgAdmin') {
    return true;
  }
  return router.createUrlTree(['/anasayfa']);
};
