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

  it('belge göster belgeyi KİK056.0/H formunda pencerede açar ve yazdırma çalışır', async () => {
    driveStub.loadSheetRows.mockResolvedValue([loadedRow]);
    const fixture = await createFixture();
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    clickButton(fixture, 'Belge göster');
    fixture.detectChanges();

    const doc = fixture.nativeElement.querySelector('.belge-doc') as HTMLElement;
    expect(doc).toBeTruthy();
    // Resmî formda başlık "(1)" üst simgesiyle başlar; alanlar numaralandırılmaz.
    expect(doc.textContent).toContain('HİZMET İŞLERİ KABUL TEKLİF BELGESİ(1)');
    expect(doc.querySelector('.belge-doc__mark')?.textContent).toBe('(1)');
    expect(doc.textContent).toContain('HIKTB-000001');
    expect(doc.textContent).toContain('SOZ-000001');
    expect(doc.textContent).toContain('İşin adı:');
    expect(doc.textContent).toContain('Temizlik hizmeti');
    expect(doc.textContent).toContain('Varsa süre uzatımları:');
    expect(doc.textContent).toContain('Süre uzatımı dahil işin bitirilmesi gereken tarih:');
    expect(doc.textContent).toContain('İşin bitirildiği tarih:');
    expect(doc.textContent).toContain('28.04.2026');
    expect(doc.textContent).toContain('45');
    // Alan kutusu resmî form gibi etiket/değer satırlarından oluşur; değer etiketin hizasında başlar.
    const fieldRows = Array.from(doc.querySelectorAll('.belge-doc__fields tr')) as HTMLTableRowElement[];
    expect(fieldRows.length).toBe(9);
    expect(fieldRows[0].querySelector('th')?.textContent?.trim()).toBe('İşin adı:');
    expect(fieldRows[0].querySelector('td')?.textContent?.trim()).toBe('Temizlik hizmeti');
    const sonUzatimSatiri = fieldRows[6].querySelector('td') as HTMLTableCellElement;
    expect(sonUzatimSatiri.textContent?.trim()).toBe('');
    // Bildirim cümlesi formdaki metni ve ön inceleme tarihini içerir
    expect(doc.textContent).toContain(
      'Temizlik hizmeti işinin bitirildiğine ilişkin yüklenici ABC Hizmet Ltd.',
    );
    expect(doc.textContent).toContain('10.05.2026');
    expect(doc.textContent).toContain('tarihinde tarafımızdan/tarafımdan yapılmış');
    expect(doc.textContent).toContain('Gereğinin yapılmasını arz ederim/ederiz.');
    expect(doc.textContent).toContain('Adı Soyadı ve İmzaları');
    expect(doc.textContent).toContain('Ali Veli');
    expect(doc.textContent).toContain('Kontrol Görevlisi');
    expect(doc.textContent).toContain('Standart Form KİK056.0/H');
    // Yazdır düğmesi belge penceresinin içindedir
    expect(
      (fixture.nativeElement.querySelector('.modal-footer') as HTMLElement).textContent,
    ).toContain('Yazdır');

    clickButton(fixture, 'Yazdır');
    expect(printSpy).toHaveBeenCalledTimes(1);
    printSpy.mockRestore();
  });

  it('düzenle belgeyi günceller ve tabloya yazar', async () => {
    driveStub.loadSheetRows.mockResolvedValue([loadedRow]);
    const fixture = await createFixture();
    driveStub.writeSheet.mockClear();

    clickButton(fixture, 'Belge göster');
    fixture.detectChanges();
    clickButton(fixture, 'Düzenle');
    fixture.detectChanges();
    // Form seçili belgenin değerleriyle açılır
    expect((fixture.nativeElement.querySelector('#gorevliBilgileri') as HTMLTextAreaElement).value).toBe(
      'Ali Veli',
    );

    setValue(fixture, '#gorevliBilgileri', 'Ayşe Yılmaz');
    clickButton(fixture, 'Kaydet');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Belge güncellendi');
    expect(driveStub.writeSheet).toHaveBeenCalledTimes(1);

    // Güncellenen belge yeniden açıldığında yeni değer görünür
    clickButton(fixture, 'Belge göster');
    fixture.detectChanges();
    expect((fixture.nativeElement.querySelector('.belge-doc') as HTMLElement).textContent).toContain(
      'Ayşe Yılmaz',
    );
  });

  it('silme onayı belgeyi tablodan kaldırır', async () => {
    driveStub.loadSheetRows.mockResolvedValue([loadedRow]);
    const fixture = await createFixture();
    driveStub.writeSheet.mockClear();

    clickButton(fixture, 'Belge göster');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.belge-doc')).toBeTruthy();

    clickButton(fixture, 'Sil');
    fixture.detectChanges();
    clickButton(fixture, 'Seçili belgeyi sil');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Belge silindi');
    expect(fixture.nativeElement.textContent).toContain('Bu sözleşmeye ait belge yok');
    expect(fixture.nativeElement.querySelector('.belge-doc')).toBeNull();
    expect(driveStub.writeSheet).toHaveBeenCalledTimes(1);
  });

  it('misafir kullanıcıya belge işlemleri gösterilmez', async () => {
    authStub.user.set(null);
    const fixture = TestBed.createComponent(HiktbComponent);
    fixture.detectChanges();

    const buttonTexts = (
      Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]
    ).map((button) => button.textContent?.trim());
    expect(buttonTexts).not.toContain('Yeni belge');
    expect(buttonTexts).not.toContain('Belge göster');
    expect(buttonTexts).not.toContain('Düzenle');
    expect(buttonTexts).not.toContain('Sil');
    expect(buttonTexts).not.toContain('Yazdır');
    authStub.user.set({ uid: 'u1', email: 'a@b.com' });
  });
});