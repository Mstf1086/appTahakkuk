import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../core/auth.service';
import { GoogleDriveService } from '../../../core/google-drive.service';
import { DocumentsService } from '../documents/documents.service';
import { ContractRecord } from '../contracts/contract-record';
import { HiktbComponent } from './hiktb.component';

const authStub = {
  user: signal<{ uid: string; email: string } | null>({ uid: 'u1', email: 'a@b.com' }),
  waitForAuthState: async () => null,
};

const driveStub = {
  status: signal('connected'),
  busy: signal(false),
  error: signal(''),
  info: signal(null as unknown),
  isLinked: signal(true),
  hasSessionToken: signal(true),
  loadSheetRows: vi.fn(async () => [] as string[][]),
  writeSheet: vi.fn(async () => undefined),
  connect: vi.fn(async () => undefined),
  disconnect: vi.fn(),
};

const contract: ContractRecord = {
  id: 'c1',
  contractId: 'SOZ-000001',
  recordNumber: 'DOS-000001',
  firmaAdi: 'ABC Hizmet Ltd.',
  vergiNo: '1234567890',
  tutar: '1.250,75',
  sozlesmeTarihi: '2026-03-15',
};

const loadedRow = [
  'HIKTB-000001',
  'DOS-000001',
  'SOZ-000001',
  'Temizlik hizmeti',
  'ABC Hizmet Ltd.',
  '2026-03-15',
  '1.250,75',
  '45',
  '2026-04-30',
  '',
  '',
  '2026-04-28',
  '2026-05-10',
  '',
  '',
  '',
  'Ali Veli',
  'Kontrol Görevlisi',
  '',
];

function clickButton(fixture: { nativeElement: HTMLElement }, text: string): HTMLButtonElement {
  const button = (
    Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]
  ).find((candidate) => candidate.textContent?.trim() === text);
  if (!button) {
    throw new Error(`Buton bulunamadı: ${text}`);
  }
  button.click();
  return button;
}

function setValue(fixture: { nativeElement: HTMLElement }, selector: string, value: string): void {
  const element = fixture.nativeElement.querySelector(selector) as HTMLInputElement | null;
  if (!element) {
    throw new Error(`Alan bulunamadı: ${selector}`);
  }
  element.value = value;
  element.dispatchEvent(new Event('input'));
}

async function createFixture(): Promise<ReturnType<typeof TestBed.createComponent<HiktbComponent>>> {
  const fixture = TestBed.createComponent(HiktbComponent);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture;
}

describe('HiktbComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    driveStub.loadSheetRows.mockReset();
    driveStub.loadSheetRows.mockResolvedValue([]);
    driveStub.writeSheet.mockClear();
    driveStub.connect.mockClear();

    await TestBed.configureTestingModule({
      imports: [HiktbComponent],
      providers: [
        { provide: AuthService, useValue: authStub },
        { provide: GoogleDriveService, useValue: driveStub },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({
                recordNumber: 'DOS-000001',
                contractId: 'SOZ-000001',
              }),
              data: { contract },
            },
          },
        },
      ],
    }).compileComponents();

    await TestBed.inject(DocumentsService).add({
      isinAdi: 'Temizlik hizmeti',
      turu: 'hizmet',
      usulu: 'diger',
      alimTarihi: '2026-01-15',
    });
  });

  it('sözleşme panelini ve Drive’daki belgeyi listeler', async () => {
    driveStub.loadSheetRows.mockResolvedValue([loadedRow]);
    const fixture = await createFixture();

    // Dosya ve sözleşme panelleri aynı sınıfı kullanır; sözleşme panelini bul.
    const panels = Array.from(
      fixture.nativeElement.querySelectorAll('.record-panel'),
    ) as HTMLElement[];
    const panel = panels.find((candidate) => candidate.textContent?.includes('SÖZLEŞME ID'));
    expect(panel).toBeTruthy();
    expect(panel?.textContent).toContain('SOZ-000001');
    expect(panel?.textContent).toContain('ABC Hizmet Ltd.');
    // ₺ simgesi olmadan 1.250,75, tarihler 31.12.2026 biçiminde
    expect(panel?.textContent).toContain('1.250,75');
    expect(panel?.textContent).toContain('15.03.2026');

    expect(driveStub.loadSheetRows).toHaveBeenCalledWith(
      'hizmet işleri kabul teklif belgeleri',
      expect.any(Array),
    );
    const table = fixture.nativeElement.querySelector('.records') as HTMLTableElement;
    expect(table.textContent).toContain('HIKTB-000001');
    expect(table.textContent).toContain('28.04.2026');
  });

  it('sözleşme verisi yoksa yönlendirme notu gösterir', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [HiktbComponent],
      providers: [
        { provide: AuthService, useValue: authStub },
        { provide: GoogleDriveService, useValue: driveStub },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({
                recordNumber: 'DOS-000001',
                contractId: 'SOZ-999999',
              }),
              data: {},
            },
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(HiktbComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Bu adres bir sözleşmeye işaret etmiyor');
  });

  it('yeni belge ekler ve "hizmet işleri kabul teklif belgeleri" tablosuna yazar', async () => {
    const fixture = await createFixture();
    driveStub.writeSheet.mockClear();

    clickButton(fixture, 'Yeni belge');
    fixture.detectChanges();
    // Sözleşmeden öndoldurulan alanlar
    expect((fixture.nativeElement.querySelector('#yukleniciAdi') as HTMLInputElement).value).toBe(
      'ABC Hizmet Ltd.',
    );
    expect((fixture.nativeElement.querySelector('#sozlesmeBedeli') as HTMLInputElement).value).toBe(
      '1.250,75',
    );

    setValue(fixture, '#isinSuresi', '45');
    setValue(fixture, '#sozlesmeBitisTarihi', '2026-04-30');
    setValue(fixture, '#isinBitirildigiTarih', '2026-04-28');
    setValue(fixture, '#onIncelemeTarihi', '2026-05-10');
    setValue(fixture, '#gorevliBilgileri', 'Ali Veli');
    setValue(fixture, '#gorevUnvanlari', 'Kontrol Görevlisi');
    clickButton(fixture, 'Kaydet');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Belge eklendi');
    const table = fixture.nativeElement.querySelector('.records') as HTMLTableElement;
    expect(table.textContent).toContain('HIKTB-000001');
    expect(driveStub.writeSheet).toHaveBeenCalledTimes(1);
    const [sheetName, header, rows] = driveStub.writeSheet.mock.calls[0] as unknown as [
      string,
      string[],
      string[][],
    ];
    expect(sheetName).toBe('hizmet işleri kabul teklif belgeleri');
    expect(header[0]).toBe('BELGE ID');
    expect(rows[0][0]).toBe('HIKTB-000001');
    // Zorunlu alanlar boşsa belge eklenmez
    expect(rows[0][4]).toBe('ABC Hizmet Ltd.');
  });

  it('zorunlu alan boşken hata gösterir ve yazmaz', async () => {
    const fixture = await createFixture();
    driveStub.writeSheet.mockClear();

    clickButton(fixture, 'Yeni belge');
    fixture.detectChanges();
    clickButton(fixture, 'Kaydet');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.field-error').length).toBeGreaterThan(0);
    expect(driveStub.writeSheet).not.toHaveBeenCalled();
  });

  it('silme onayı belgeyi tablodan kaldırır', async () => {
    driveStub.loadSheetRows.mockResolvedValue([loadedRow]);
    const fixture = await createFixture();
    driveStub.writeSheet.mockClear();

    clickButton(fixture, 'Sil');
    fixture.detectChanges();
    clickButton(fixture, 'Seçili belgeyi sil');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Belge silindi');
    expect(fixture.nativeElement.textContent).toContain('Bu sözleşmeye ait belge yok');
    expect(driveStub.writeSheet).toHaveBeenCalledTimes(1);
  });

  it('misafir kullanıcıya belge işlemleri gösterilmez', async () => {
    authStub.user.set(null);
    const fixture = TestBed.createComponent(HiktbComponent);
    fixture.detectChanges();

    expect(
      (Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]).some(
        (button) => button.textContent?.includes('Yeni belge'),
      ),
    ).toBe(false);
    authStub.user.set({ uid: 'u1', email: 'a@b.com' });
  });
});