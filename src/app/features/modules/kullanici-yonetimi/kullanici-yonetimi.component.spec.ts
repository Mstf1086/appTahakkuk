import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../core/auth.service';
import { KimlikService } from '../../../core/kimlik.service';
import { AppUser, UserProfileService } from '../../../core/user-profile.service';
import { KullaniciYonetimiComponent } from './kullanici-yonetimi.component';
import { KurumService } from '../../settings/kurum.service';

function kullanici(uid: string, email: string, organizationId: string, role: string): AppUser {
  return {
    uid,
    email,
    displayName: uid,
    providerIds: ['password'],
    lastSignInAt: null,
    organizationId,
    role: role as AppUser['role'],
  };
}

describe('KullaniciYonetimiComponent', () => {
  let role: ReturnType<typeof signal>;
  let organizationId: ReturnType<typeof signal>;
  let kullanicilar: AppUser[];
  let setRole: ReturnType<typeof vi.fn>;
  let setOrganization: ReturnType<typeof vi.fn>;
  let kullaniciOlustur: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    role = signal('');
    organizationId = signal('');
    kullanicilar = [
      kullanici('u1', 'a@b.com', 'k1', 'orgAdmin'),
      kullanici('u2', 'b@b.com', 'k1', 'user'),
      kullanici('u3', 'c@b.com', 'k2', 'user'),
    ];
    setRole = vi.fn(async () => undefined);
    setOrganization = vi.fn(async () => undefined);
    kullaniciOlustur = vi.fn(async () => 'u4');

    await TestBed.configureTestingModule({
      imports: [KullaniciYonetimiComponent],
      providers: [
        {
          provide: KimlikService,
          useValue: {
            role,
            organizationId,
            kullaniciId: () => 'u1',
            hazir: () => true,
            profil: signal({ uid: 'u1', email: 'a@b.com', displayName: 'u1', providerIds: ['password'], lastSignInAt: null, organizationId: 'k1', role: 'orgAdmin' }),
          },
        },
        {
          provide: UserProfileService,
          useValue: { listUsers: async () => kullanicilar, setRole, setOrganization },
        },
        {
          provide: KurumService,
          useValue: {
            list: async () => [{ organizationId: 'k1', name: 'Kurum 1' }, { organizationId: 'k2', name: 'Kurum 2' }],
            olustur: vi.fn(async () => 'k3'),
            adminAta: vi.fn(async () => undefined),
          },
        },
        { provide: AuthService, useValue: { user: signal(null), kullaniciOlustur } },
      ],
    }).compileComponents();
  });

  async function olustur(): Promise<ReturnType<typeof TestBed.createComponent<KullaniciYonetimiComponent>>> {
    const fixture = TestBed.createComponent(KullaniciYonetimiComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  it('kurum admini yalnızca kendi kurumunun kullanıcılarını görür', async () => {
    role.set('orgAdmin');
    organizationId.set('k1');
    const fixture = await olustur();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('a@b.com');
    expect(text).toContain('b@b.com');
    expect(text).not.toContain('c@b.com');
  });

  it('site admini tüm kullanıcıları ve kurumları görür', async () => {
    role.set('siteAdmin');
    organizationId.set('k1');
    const fixture = await olustur();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('c@b.com');
    expect(text).toContain('Kurum 1');
    expect(text).toContain('Kurum 2');
  });

  it('kurumsuz kullanıcı listesinde görünmez', async () => {
    kullanicilar.push(kullanici('u5', 'd@b.com', '', 'user'));
    role.set('orgAdmin');
    organizationId.set('k1');
    const fixture = await olustur();

    expect(fixture.nativeElement.textContent).not.toContain('d@b.com');
  });

  it('kurum admini kullanıcı ekler ve kuruma atar', async () => {
    role.set('orgAdmin');
    organizationId.set('k1');
    const fixture = await olustur();
    const component = fixture.componentInstance;
    component.yeniKullanici.eposta = 'yeni@b.com';
    component.yeniKullanici.sifre = 'sifre123';
    component.yeniKullanici.adSoyad = 'Yeni Kullanıcı';

    await component.kullaniciEkle();

    expect(kullaniciOlustur).toHaveBeenCalledWith('yeni@b.com', 'sifre123', 'Yeni Kullanıcı');
    expect(setOrganization).toHaveBeenCalledWith('u4', 'k1');
    expect(setRole).toHaveBeenCalledWith('u4', 'user');
  });

  it('kurum admini başka bir kullanıcıyı kurum yöneticisi yapar', async () => {
    role.set('orgAdmin');
    organizationId.set('k1');
    const fixture = await olustur();
    const component = fixture.componentInstance;

    await component.kurumAdminYap(kullanici('u2', 'b@b.com', 'k1', 'user'));

    expect(setRole).toHaveBeenCalledWith('u2', 'orgAdmin');
  });
});