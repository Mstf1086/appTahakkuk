import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../core/auth.service';
import { GoogleDriveService } from '../../../core/google-drive.service';
import { DocumentsService } from '../documents/documents.service';
import { ContractRecord } from '../contracts/contract-record';
import { HakedisService } from './hakedis.service';
import { HAKEDIS_SHEET_NAME } from './hakedis-record';
import { HakedisComponent } from './hakedis.component';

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
  loadSheetRows: vi.fn(async (_sheetName: string) => [] as string[][]),
  writeSheet: vi.fn(async () => undefined),
  connect: vi.fn(async () => undefined),
  disconnect: vi.fn(),
};

const routerStub = { navigate: vi.fn(async () => true) };

const contract: ContractRecord = {
  id: 'c1',
  contractId: 'SOZ-000001',
  recordNumber: 'DOS-000001',
  firmaAdi: 'ABC Hizmet Ltd.',
  vergiNo: '1234567890',
  tutar: '1.250,75',
  sozlesmeTarihi: '2026-03-15',
};

// Drive'daki "hizmet işleri kabul teklif belgeleri" satırı.
const belgeRow = [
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

// Drive'daki "hizmet işleri kabul tutanakları" satırı.
const tutanakRow = [
  'HİKTUT-000001',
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
  'Belediye',
  '2026-05-05',
  'Ali Veli',
  'Veli Demir',
  '',
  '',
  'işyerinde',
  '2026-05-06',
  '2026-05-07',
  '',
  '2026-04-28',
  'Genel Sekreterlik',
  '3',
  '2026-05-10',
  '',
  '',
];

// Drive'daki "hakediş raporları" satırı.
const raporRow = [
  'HKD-000001',
  'HİKTUT-000001',
  'HIKTB-000001',
  'DOS-000001',
  'SOZ-000001',
  '1',
  '2026-05-01',
  '2026-05-31',
  '100.000,00',
  '',
  '20',
  '20',
  '',
  '2026-06-05',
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

async function createFixture(): Promise<ReturnType<typeof TestBed.createComponent<HakedisComponent>>> {
  const fixture = TestBed.createComponent(HakedisComponent);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture;
}

async function configureProviders(): Promise<void> {
  await TestBed.configureTestingModule({
    imports: [HakedisComponent],
    providers: [
      HakedisService,
      { provide: AuthService, useValue: authStub },
      { provide: GoogleDriveService, useValue: driveStub },
      { provide: Router, useValue: routerStub },
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: {
            paramMap: convertToParamMap({
              recordNumber: 'DOS-000001',
              contractId: 'SOZ-000001',
              belgeId: 'HIKTB-000001',
              tutanakId: 'HİKTUT-000001',
            }),
            data: { contract },
          },
        },
      },
    ],
  }).compileComponents();
}

// Üç tablo da Drive'dan okunur; tablo adına göre satır döner.
function driveRowsWithRapor(): void {
  driveStub.loadSheetRows.mockImplementation((sheetName: string) => {
    if (sheetName === HAKEDIS_SHEET_NAME) {
      return Promise.resolve([raporRow]);
    }
    if (sheetName === 'hizmet işleri kabul tutanakları') {
      return Promise.resolve([tutanakRow]);
    }
    return Promise.resolve([belgeRow]);
  });
}

function driveRowsEmpty(): void {
  driveStub.loadSheetRows.mockImplementation((sheetName: string) => {
    if (sheetName === HAKEDIS_SHEET_NAME) {
      return Promise.resolve([] as string[][]);
    }
    if (sheetName === 'hizmet işleri kabul tutanakları') {
      return Promise.resolve([tutanakRow]);
    }
    return Promise.resolve([belgeRow]);
  });
}

describe('HakedisComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    driveStub.loadSheetRows.mockReset();
    driveRowsWithRapor();
    driveStub.writeSheet.mockClear();
    driveStub.connect.mockClear();
    await configureProviders();
    await TestBed.inject(DocumentsService).add({
      isinAdi: 'Temizlik hizmeti',
      turu: 'hizmet',
      usulu: 'diger',
      alimTarihi: '2026-01-15',
    });
  });

  it('bağlı tutanağı ve raporları listeler', async () => {
    const fixture = await createFixture();

    const tutanakPanel = (
      Array.from(fixture.nativeElement.querySelectorAll('.record-panel')) as HTMLElement[]
    ).find((panel) => panel.textContent?.includes('TUTANAK ID'));
    expect(tutanakPanel?.textContent).toContain('HİKTUT-000001');
    expect(fixture.nativeElement.textContent).toContain('Tutanağa dön');

    const table = fixture.nativeElement.querySelector('.records') as HTMLTableElement;
    expect(table.textContent).toContain('HKD-000001');
    expect(table.textContent).toContain('01.05.2026');
    // Net ödenecek: 120.000 - 20.000 stopaj - 1.137,60 damga = 98.862,40
    expect(table.textContent).toContain('98.862,40');
  });

  it('tutanak bulunamazsa yönlendirme notu gösterir', async () => {
    driveStub.loadSheetRows.mockImplementation((sheetName: string) => {
      if (sheetName === HAKEDIS_SHEET_NAME) {
        return Promise.resolve([] as string[][]);
      }
      return Promise.resolve([] as string[][]);
    });
    const fixture = await createFixture();

    expect(fixture.nativeElement.textContent).toContain('Bu adres bir kabul tutanağına');
  });

  it('yeni rapor ekler ve "hakediş raporları" tablosuna yazar', async () => {
    driveRowsEmpty();
    const fixture = await createFixture();
    driveStub.writeSheet.mockClear();

    clickButton(fixture, 'Yeni rapor');
    fixture.detectChanges();

    setValue(fixture, '#hakedisNo', '1');
    setValue(fixture, '#donemBaslangic', '2026-05-01');
    setValue(fixture, '#donemBitis', '2026-05-31');
    setValue(fixture, '#buHakedisBedeli', '100.000,00');
    setValue(fixture, '#raporTarihi', '2026-06-05');
    clickButton(fixture, 'Kaydet');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Rapor eklendi');
    const table = fixture.nativeElement.querySelector('.records') as HTMLTableElement;
    expect(table.textContent).toContain('HKD-000001');
    expect(driveStub.writeSheet).toHaveBeenCalledTimes(1);
    const [sheetName, header, rows] = driveStub.writeSheet.mock.calls[0] as unknown as [
      string,
      string[],
      string[][],
    ];
    expect(sheetName).toBe(HAKEDIS_SHEET_NAME);
    expect(header[0]).toBe('HAKEDİŞ ID');
    expect(rows[0][1]).toBe('HİKTUT-000001');
    expect(rows[0][8]).toBe('100.000,00');
  });

  it('zorunlu alan boşken hata gösterir ve yazmaz', async () => {
    driveRowsEmpty();
    const fixture = await createFixture();
    driveStub.writeSheet.mockClear();

    clickButton(fixture, 'Yeni rapor');
    fixture.detectChanges();
    clickButton(fixture, 'Kaydet');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.field-error').length).toBeGreaterThan(0);
    expect(driveStub.writeSheet).not.toHaveBeenCalled();
  });

  it('rapor göster hakediş raporunu pencerede açar ve yazdırma çalışır', async () => {
    const fixture = await createFixture();
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    clickButton(fixture, 'Rapor göster');
    fixture.detectChanges();

    const doc = fixture.nativeElement.querySelector('.belge-doc') as HTMLElement;
    expect(doc).toBeTruthy();
    expect(doc.textContent).toContain('HAKEDİŞ RAPORU');
    expect(doc.textContent).toContain('Hakediş No: 1');
    // Sözleşme/bilgi alanları tutanağa bağlı gelir
    expect(doc.textContent).toContain('ABC Hizmet Ltd.');
    expect(doc.textContent).toContain('28.04.2026');
    // Hesap kalemleri
    expect(doc.textContent).toContain('Kümülatif iş bedeli');
    expect(doc.textContent).toContain('120.000,00');
    expect(doc.textContent).toContain('KDV (20,00%)');
    expect(doc.textContent).toContain('Damga vergisi (0,948%)');
    expect(doc.textContent).toContain('1.137,60');
    expect(doc.textContent).toContain('Ödenecek net tutar');
    expect(doc.textContent).toContain('98.862,40');
    expect(doc.textContent).toContain('MUAYENE VE KABUL KOMİSYONU');
    expect(doc.textContent).toContain('Standart Form Hakediş Raporu');
    // Yazdır düğmesi rapor penceresinin içindedir
    expect(
      (fixture.nativeElement.querySelector('.modal-footer') as HTMLElement).textContent,
    ).toContain('Yazdır');

    clickButton(fixture, 'Yazdır');
    expect(printSpy).toHaveBeenCalledTimes(1);
    printSpy.mockRestore();
  });

  it('düzenle raporu günceller ve tabloya yazar', async () => {
    const fixture = await createFixture();
    driveStub.writeSheet.mockClear();

    clickButton(fixture, 'Rapor göster');
    fixture.detectChanges();
    clickButton(fixture, 'Düzenle');
    fixture.detectChanges();
    expect((fixture.nativeElement.querySelector('#buHakedisBedeli') as HTMLInputElement).value).toBe(
      '100.000,00',
    );

    setValue(fixture, '#buHakedisBedeli', '150.000,00');
    clickButton(fixture, 'Kaydet');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Rapor güncellendi');
    expect(driveStub.writeSheet).toHaveBeenCalledTimes(1);
  });

  it('silme onayı raporu tablodan kaldırır', async () => {
    const fixture = await createFixture();
    driveStub.writeSheet.mockClear();

    clickButton(fixture, 'Rapor göster');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.belge-doc')).toBeTruthy();

    clickButton(fixture, 'Sil');
    fixture.detectChanges();
    clickButton(fixture, 'Seçili raporu sil');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Rapor silindi');
    expect(fixture.nativeElement.textContent).toContain('Bu tutanağa ait rapor yok');
    expect(driveStub.writeSheet).toHaveBeenCalledTimes(1);
  });

  it('misafir kullanıcıya rapor işlemleri gösterilmez', async () => {
    authStub.user.set(null);
    const fixture = TestBed.createComponent(HakedisComponent);
    fixture.detectChanges();

    const buttonTexts = (
      Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]
    ).map((button) => button.textContent?.trim());
    expect(buttonTexts).not.toContain('Yeni rapor');
    expect(buttonTexts).not.toContain('Rapor göster');
    expect(buttonTexts).not.toContain('Düzenle');
    expect(buttonTexts).not.toContain('Sil');
    expect(buttonTexts).not.toContain('Yazdır');
    authStub.user.set({ uid: 'u1', email: 'a@b.com' });
  });
});