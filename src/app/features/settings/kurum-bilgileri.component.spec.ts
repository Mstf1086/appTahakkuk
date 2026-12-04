import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KimlikService } from '../../core/kimlik.service';
import { KurumBilgileri } from './kurum-record';
import { KurumService } from './kurum.service';
import { KurumBilgileriComponent } from './kurum-bilgileri.component';

const kayitliKurum: KurumBilgileri = {
  organizationId: 'k1',
  name: 'Test Belediyesi',
  taxNo: '1234567890',
  address: 'Cumhuriyet Cad. No: 1',
  city: 'Ankara',
  district: 'Çankaya',
  phone: '0312 000 00 00',
  email: 'bilgi@example.com',
  authorizedPerson: 'Ada Yılmaz',
  adminUid: 'u1',
  updatedAt: null,
};

function setValue(fixture: { nativeElement: HTMLElement }, selector: string, value: string): void {
  const element = fixture.nativeElement.querySelector(selector) as HTMLInputElement | null;
  if (!element) {
    throw new Error(`Alan bulunamadı: ${selector}`);
  }
  element.value = value;
  element.dispatchEvent(new Event('input'));
}

describe('KurumBilgileriComponent', () => {
  let load: ReturnType<typeof vi.fn>;
  let save: ReturnType<typeof vi.fn>;
  let kurumId: ReturnType<typeof signal>;
  let rolu: ReturnType<typeof signal>;

  beforeEach(async () => {
    load = vi.fn(async () => kayitliKurum);
    save = vi.fn(async () => undefined);
    kurumId = signal('k1');
    rolu = signal('orgAdmin');

    await TestBed.configureTestingModule({
      imports: [KurumBilgileriComponent],
      providers: [
        { provide: KurumService, useValue: { yukle: load, kaydet: save } },
        {
          provide: KimlikService,
          useValue: {
            organizationId: kurumId,
            role: rolu,
            kullaniciId: () => 'u1',
            hazir: () => true,
          },
        },
      ],
    }).compileComponents();
  });

  async function createFixture() {
    const fixture = TestBed.createComponent(KurumBilgileriComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  it('mevcut kurum bilgilerini forma yazar', async () => {
    const fixture = await createFixture();

    expect((fixture.nativeElement.querySelector('#name') as HTMLInputElement).value).toBe(
      'Test Belediyesi',
    );
    expect((fixture.nativeElement.querySelector('#city') as HTMLInputElement).value).toBe('Ankara');
  });

  it('geçerli formu kurum kimliğiyle kaydeder', async () => {
    const fixture = await createFixture();
    setValue(fixture, '#name', '  Yeni Kurum  ');

    const kaydet = (
      Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]
    ).find((button) => button.textContent?.trim() === 'Kaydet');
    kaydet?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0][0].organizationId).toBe('k1');
    expect(save.mock.calls[0][0].name).toBe('Yeni Kurum');
    expect(fixture.nativeElement.textContent).toContain('Kurum bilgileri kaydedildi.');
  });

  it('kurum atanmamış kullanıcıya bilgi mesajı gösterir', async () => {
    kurumId.set('');
    const fixture = await createFixture();

    expect(fixture.nativeElement.textContent).toContain('Size bir kurum atanmamış');
    expect(save).not.toHaveBeenCalled();
  });

  it('düzeltme ekibi olmayan kullanıcı formu salt okunur görür', async () => {
    rolu.set('user');
    const fixture = await createFixture();

    const input = fixture.nativeElement.querySelector('#name') as HTMLInputElement;
    expect(input.readOnly).toBe(true);
    expect(
      Array.from(fixture.nativeElement.querySelectorAll('button') as HTMLButtonElement[]).some(
        (button) => button.textContent?.trim() === 'Kaydet',
      ),
    ).toBe(false);
  });
});