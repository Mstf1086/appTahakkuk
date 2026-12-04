import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../core/auth.service';
import { AppsScriptDbService } from '../../../core/apps-script-db.service';
import { DocumentsService } from '../documents/documents.service';
import { DocumentRecord } from '../documents/document-record';
import { ContractRecord } from './contract-record';
import { ContractsService } from './contracts.service';
import { ContractsComponent } from './contracts.component';

const authStub = {
  user: signal<{ uid: string; email: string } | null>({ uid: 'u1', email: 'a@b.com' }),
  waitForAuthState: async () => null,
};

// Bileşen set() ile bu sinyale yazdığından stub gerçek davranışını taklit etmelidir;
// aksi halde yüklenen sözleşmeler listede görünmez.
const contractsSignal = signal<ContractRecord[]>([]);
const contractsServiceStub = {
  contracts: contractsSignal.asReadonly(),
  set: (contracts: ContractRecord[]) => contractsSignal.set(contracts),
  get: () => contractsSignal(),
  find: vi.fn(() => null),
  loadFromDb: vi.fn(async () => [] as ContractRecord[]),
  mirrorToDb: vi.fn(async () => undefined),
};

const dbStub = {
  configured: true,
  kullaniciId: signal('u1'),
  kurumId: signal('k1'),
  kimlikHazir: signal(true),
  loadSheetRows: vi.fn(async () => [] as string[][]),
  writeSheet: vi.fn(async () => undefined),
};

const documentRecord: DocumentRecord = {
  id: 'r1',
  recordNumber: 'DOS-000001',
  isinAdi: 'Kırtasiye alımı',
  turu: 'mal',
  usulu: 'diger',
  alimTarihi: '2026-01-15',
  aciklama: '',
};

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

describe('ContractsComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    contractsSignal.set([]);
    dbStub.configured = true;
    dbStub.loadSheetRows.mockReset();
    dbStub.loadSheetRows.mockResolvedValue([]);
    dbStub.writeSheet.mockClear();

    await TestBed.configureTestingModule({
      imports: [ContractsComponent],
      providers: [
        { provide: AuthService, useValue: authStub },
        { provide: AppsScriptDbService, useValue: dbStub },
        {
          provide: ContractsService,
          useValue: contractsServiceStub,
        },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ recordNumber: 'DOS-000001' }) } },
        },
      ],
    }).compileComponents();
  });

  it('bilinmeyen DOSYA ID için uyarı gösterir', () => {
    const fixture = TestBed.createComponent(ContractsComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Bu adres bir dosya kaydına işaret etmiyor');
  });

  it('seçili dosya kaydının bilgilerini gösterir', async () => {
    await TestBed.inject(DocumentsService).add({
      isinAdi: 'Kırtasiye alımı',
      turu: 'mal',
      usulu: 'diger',
      alimTarihi: '2026-01-15',
    });
    const fixture = TestBed.createComponent(ContractsComponent);
    fixture.detectChanges();

    const panel = fixture.nativeElement.querySelector('.record-panel') as HTMLElement;
    expect(panel.textContent).toContain('DOS-000001');
    expect(panel.textContent).toContain('Kırtasiye alımı');
    expect(panel.textContent).toContain('Alım tarihi');
  });

  it('veritabanı yapılandırılmışken sözleşmeleri otomatik yükler ve listeler', async () => {
    const service = TestBed.inject(DocumentsService);
    await service.add({
      isinAdi: 'Kırtasiye alımı',
      turu: 'mal',
      usulu: 'diger',
      alimTarihi: '2026-01-15',
    });
    dbStub.configured = true;
    dbStub.loadSheetRows.mockResolvedValue([
      ['SOZ-000001', 'DOS-000001', 'ABC Ltd. Şti.', '1234567890', '1.250,75', '2026-03-15', ''],
    ]);
    const fixture = TestBed.createComponent(ContractsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(dbStub.loadSheetRows).toHaveBeenCalledWith('sözleşmeler', expect.any(Array));
    const table = fixture.nativeElement.querySelector('.records') as HTMLTableElement;
    expect(table.textContent).toContain('SOZ-000001');
    expect(table.textContent).toContain('ABC Ltd. Şti.');
    expect(table.textContent).toContain('DOS-000001');
    expect(table.textContent).toContain('1.250,75');
  });

  it('yeni sözleşme ekler ve "sözleşmeler" sayfasına yazar', async () => {
    const service = TestBed.inject(DocumentsService);
    await service.add({
      isinAdi: 'Kırtasiye alımı',
      turu: 'mal',
      usulu: 'diger',
      alimTarihi: '2026-01-15',
    });
    dbStub.configured = true;
    const fixture = TestBed.createComponent(ContractsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    dbStub.writeSheet.mockClear();

    clickButton(fixture, 'Yeni sözleşme');
    fixture.detectChanges();
    setValue(fixture, '#firmaAdi', 'ABC Ltd. Şti.');
    setValue(fixture, '#vergiNo', '1234567890');
    setValue(fixture, '#tutar', '1.250,75');
    setValue(fixture, '#sozlesmeTarihi', '2026-03-15');
    clickButton(fixture, 'Kaydet');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Sözleşme eklendi');
    const table = fixture.nativeElement.querySelector('.records') as HTMLTableElement;
    expect(table.textContent).toContain('SOZ-000001');
    expect(dbStub.writeSheet).toHaveBeenCalledTimes(1);
    const [sheetName, header, rows] = dbStub.writeSheet.mock.calls[0] as unknown as [
      string,
      string[],
      string[][],
    ];
    expect(sheetName).toBe('sözleşmeler');
    expect(header[0]).toBe('Sözleşme ID');
    expect(header[1]).toBe('DOSYA ID');
    expect(rows[0][1]).toBe('DOS-000001');
  });

  it('geçersiz girdide hata gösterir ve yazmaz', async () => {
    const service = TestBed.inject(DocumentsService);
    await service.add({
      isinAdi: 'Kırtasiye alımı',
      turu: 'mal',
      usulu: 'diger',
      alimTarihi: '2026-01-15',
    });
    dbStub.configured = true;
    const fixture = TestBed.createComponent(ContractsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    clickButton(fixture, 'Yeni sözleşme');
    fixture.detectChanges();
    setValue(fixture, '#vergiNo', '123');
    clickButton(fixture, 'Kaydet');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.field-error').length).toBeGreaterThan(0);
    // Sadece sözleşme yazımı yapılmamalı (dosyalar tablosu aynalaması hariç).
    const contractWrite = dbStub.writeSheet.mock.calls.find(
      (call) => (call as unknown as string[])[0] === 'sözleşmeler',
    );
    expect(contractWrite).toBeUndefined();
  });

  it('silme onayı sözleşmeyi listeden ve tablodan kaldırır', async () => {
    const service = TestBed.inject(DocumentsService);
    await service.add({
      isinAdi: 'Kırtasiye alımı',
      turu: 'mal',
      usulu: 'diger',
      alimTarihi: '2026-01-15',
    });
    dbStub.configured = true;
    dbStub.loadSheetRows.mockResolvedValue([
      ['SOZ-000001', 'DOS-000001', 'ABC Ltd. Şti.', '1234567890', '1.250,75', '2026-03-15', ''],
    ]);
    const fixture = TestBed.createComponent(ContractsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    dbStub.writeSheet.mockClear();

    clickButton(fixture, 'Sil');
    fixture.detectChanges();
    clickButton(fixture, 'Seçili sözleşmeyi sil');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Sözleşme silindi');
    expect(fixture.nativeElement.textContent).toContain('Bu kayda ait sözleşme yok');
    expect(dbStub.writeSheet).toHaveBeenCalledTimes(1);
  });

  it('kullanıcı misafirse sözleşme işlemleri gösterilmez', () => {
    authStub.user.set(null);
    const service = TestBed.inject(DocumentsService);
    void service.add({
      isinAdi: 'Kırtasiye alımı',
      turu: 'mal',
      usulu: 'diger',
      alimTarihi: '2026-01-15',
    });
    const fixture = TestBed.createComponent(ContractsComponent);
    fixture.detectChanges();

    expect(
      (Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]).some(
        (button) => button.textContent?.includes('Yeni sözleşme'),
      ),
    ).toBe(false);
  });
});
