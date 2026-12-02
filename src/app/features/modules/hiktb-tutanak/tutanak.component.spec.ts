import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../core/auth.service';
import { GoogleDriveService } from '../../../core/google-drive.service';
import { DocumentsService } from '../documents/documents.service';
import { ContractRecord } from '../contracts/contract-record';
import { TutanakService } from './tutanak.service';
import { TUTANAK_SHEET_NAME } from './tutanak-record';
import { TutanakComponent } from './tutanak.component';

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

// Drive'daki "hizmet işleri kabul teklif belgeleri" satırı (tutanağın bağlı olduğu belge).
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

async function createFixture(): Promise<ReturnType<typeof TestBed.createComponent<TutanakComponent>>> {
  const fixture = TestBed.createComponent(TutanakComponent);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture;
}

function driveRowsWithTutanak(): void {
  // Teklif belgeleri ve tutanaklar aynı Drive bağlantısından okunur; tablo adına göre ayrılır.
  driveStub.loadSheetRows.mockImplementation((sheetName: string) =>
    Promise.resolve(sheetName === TUTANAK_SHEET_NAME ? [tutanakRow] : [belgeRow]),
  );
}

describe('TutanakComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    driveStub.loadSheetRows.mockReset();
    driveStub.loadSheetRows.mockResolvedValue([]);
    driveStub.writeSheet.mockClear();
    driveStub.connect.mockClear();

    await TestBed.configureTestingModule({
      imports: [TutanakComponent],
      providers: [
        TutanakService,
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

  it('bağlı kabul teklif belgesini ve tutanakları listeler', async () => {
    driveRowsWithTutanak();
    const fixture = await createFixture();

    const belgePanel = (
      Array.from(fixture.nativeElement.querySelectorAll('.record-panel')) as HTMLElement[]
    ).find((panel) => panel.textContent?.includes('BELGE ID'));
    expect(belgePanel?.textContent).toContain('HIKTB-000001');
    expect(fixture.nativeElement.textContent).toContain('Belgeye dön');

    const table = fixture.nativeElement.querySelector('.records') as HTMLTableElement;
    expect(table.textContent).toContain('HİKTUT-000001');
    expect(table.textContent).toContain('Ali Veli');
    expect(table.textContent).toContain('06.05.2026');
  });

  it('belge bulunamazsa yönlendirme notu gösterir', async () => {
    // Teklif belgeleri tablosu boş döner: bağlı belge çözümlenemez.
    driveStub.loadSheetRows.mockImplementation((sheetName: string) =>
      Promise.resolve(sheetName === TUTANAK_SHEET_NAME ? [] : []),
    );
    const fixture = await createFixture();

    expect(fixture.nativeElement.textContent).toContain('Bu adres bir kabul teklif belgesine');
  });

  it('yeni tutanak ekler ve tabloya yazar', async () => {
    driveRowsWithTutanak();
    const fixture = await createFixture();
    driveStub.loadSheetRows.mockImplementation((sheetName: string) =>
      Promise.resolve(sheetName === TUTANAK_SHEET_NAME ? [] : [belgeRow]),
    );
    driveStub.writeSheet.mockClear();

    clickButton(fixture, 'Yeni tutanak');
    fixture.detectChanges();
    // Belgeden öndoldurulan alanlar
    expect((fixture.nativeElement.querySelector('#yukleniciAdi') as HTMLInputElement).value).toBe(
      'ABC Hizmet Ltd.',
    );
    expect((fixture.nativeElement.querySelector('#sozlesmeBedeli') as HTMLInputElement).value).toBe(
      '1.250,75',
    );

    setValue(fixture, '#makamOluruTarihi', '2026-05-05');
    setValue(fixture, '#baskan', 'Ali Veli');
    setValue(fixture, '#muayeneBaslangic', '2026-05-06');
    setValue(fixture, '#muayeneBitis', '2026-05-07');
    setValue(fixture, '#itibariBitisTarihi', '2026-04-28');
    setValue(fixture, '#nushaSayisi', '3');
    setValue(fixture, '#tutanakTarihi', '2026-05-10');
    clickButton(fixture, 'Kaydet');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Tutanak eklendi');
    const table = fixture.nativeElement.querySelector('.records') as HTMLTableElement;
    expect(table.textContent).toContain('HİKTUT-000001');
    expect(driveStub.writeSheet).toHaveBeenCalledTimes(1);
    const [sheetName, header, rows] = driveStub.writeSheet.mock.calls[0] as unknown as [
      string,
      string[],
      string[][],
    ];
    expect(sheetName).toBe(TUTANAK_SHEET_NAME);
    expect(header[0]).toBe('BELGE ID');
    expect(rows[0][1]).toBe('HIKTB-000001');
  });

  it('zorunlu alan boşken hata gösterir ve yazmaz', async () => {
    driveRowsWithTutanak();
    const fixture = await createFixture();
    driveStub.loadSheetRows.mockImplementation((sheetName: string) =>
      Promise.resolve(sheetName === TUTANAK_SHEET_NAME ? [] : [belgeRow]),
    );
    driveStub.writeSheet.mockClear();

    clickButton(fixture, 'Yeni tutanak');
    fixture.detectChanges();
    clickButton(fixture, 'Kaydet');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.field-error').length).toBeGreaterThan(0);
    expect(driveStub.writeSheet).not.toHaveBeenCalled();
  });

  it('tutanak göster KİK057.0/H formunda pencerede açar ve yazdırma çalışır', async () => {
    driveRowsWithTutanak();
    const fixture = await createFixture();
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    clickButton(fixture, 'Tutanak göster');
    fixture.detectChanges();

    const doc = fixture.nativeElement.querySelector('.belge-doc') as HTMLElement;
    expect(doc).toBeTruthy();
    expect(doc.textContent).toContain('HİZMET İŞLERİ KABUL TUTANAĞI');
    // Resmî formdaki 9 alan tablo hâlinde, süre uzatımı parantezi formla birebir
    expect(doc.textContent).toContain('Sözleşmeye göre işin süresi(takvim günü):');
    expect(doc.textContent).toContain('İşin bitirildiği tarih:');
    expect(doc.textContent).toContain('28.04.2026');
    expect(doc.textContent).toContain('1.250,75');
    // Komisyon, bildirim cümlesi ve ANCAK bloğu
    expect(doc.textContent).toContain('Belediye ile yüklenici ABC Hizmet Ltd.');
    expect(doc.textContent).toContain('MUAYENE VE KABUL KOMİSYONUMUZ');
    expect(doc.textContent).toContain('Başkan: Ali Veli');
    expect(doc.textContent).toContain('ANCAK(1)');
    expect(doc.textContent).toContain('SONUÇ: Kabul bakımından muayene ve inceleme işlemlerinin');
    expect(doc.textContent).toContain('3 nüsha olarak düzenlenmiştir.');
    expect(doc.textContent).toContain('Standart Form KİK057.0/H');
    expect(doc.textContent).toContain('Hizmet İşleri Kabul Tutanağı');
    // Yazdır düğmesi belge penceresinin içindedir
    expect(
      (fixture.nativeElement.querySelector('.modal-footer') as HTMLElement).textContent,
    ).toContain('Yazdır');

    clickButton(fixture, 'Yazdır');
    expect(printSpy).toHaveBeenCalledTimes(1);
    printSpy.mockRestore();
  });

  it('düzenle tutanağı günceller ve tabloya yazar', async () => {
    driveRowsWithTutanak();
    const fixture = await createFixture();
    driveStub.writeSheet.mockClear();

    clickButton(fixture, 'Tutanak göster');
    fixture.detectChanges();
    clickButton(fixture, 'Düzenle');
    fixture.detectChanges();
    expect((fixture.nativeElement.querySelector('#baskan') as HTMLInputElement).value).toBe(
      'Ali Veli',
    );

    setValue(fixture, '#baskan', 'Ayşe Yılmaz');
    clickButton(fixture, 'Kaydet');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Tutanak güncellendi');
    expect(driveStub.writeSheet).toHaveBeenCalledTimes(1);
  });

  it('silme onayı tutanağı tablodan kaldırır', async () => {
    driveRowsWithTutanak();
    const fixture = await createFixture();
    driveStub.writeSheet.mockClear();

    clickButton(fixture, 'Tutanak göster');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.belge-doc')).toBeTruthy();

    clickButton(fixture, 'Sil');
    fixture.detectChanges();
    clickButton(fixture, 'Seçili tutanağı sil');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Tutanak silindi');
    expect(fixture.nativeElement.textContent).toContain('Bu belgeye ait tutanak yok');
    expect(driveStub.writeSheet).toHaveBeenCalledTimes(1);
  });

  it('misafir kullanıcıya tutanak işlemleri gösterilmez', async () => {
    authStub.user.set(null);
    const fixture = TestBed.createComponent(TutanakComponent);
    fixture.detectChanges();

    const buttonTexts = (
      Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]
    ).map((button) => button.textContent?.trim());
    expect(buttonTexts).not.toContain('Yeni tutanak');
    expect(buttonTexts).not.toContain('Tutanak göster');
    expect(buttonTexts).not.toContain('Düzenle');
    expect(buttonTexts).not.toContain('Sil');
    expect(buttonTexts).not.toContain('Yazdır');
    authStub.user.set({ uid: 'u1', email: 'a@b.com' });
  });
});