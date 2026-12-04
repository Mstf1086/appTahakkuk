import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../core/auth.service';
import { AppsScriptDbService } from '../../../core/apps-script-db.service';
import { DocumentsComponent } from './documents.component';

const STORAGE_KEY = 'tahakkuk.documents.v1';

const authStub = {
  user: signal(null),
  waitForAuthState: async () => null,
};

const dbStub = {
  configured: true,
  kullaniciId: signal('u1'),
  kurumId: signal('k1'),
  kimlikHazir: signal(true),
  loadSheetRows: vi.fn(async () => [] as string[][]),
  writeSheet: vi.fn(async (_sheetName: string, _header: string[], _rows: string[][]) => undefined),
};

function seed(records: unknown[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function clickButton(fixture: { nativeElement: HTMLElement }, text: string): HTMLButtonElement {
  const button = Array.from(fixture.nativeElement.querySelectorAll('button')).find(
    (candidate) => candidate.textContent?.trim() === text,
  ) as HTMLButtonElement | undefined;
  if (!button) {
    throw new Error(`Buton bulunamadı: ${text}`);
  }
  button.click();
  return button;
}

function setValue(fixture: { nativeElement: HTMLElement }, selector: string, value: string): void {
  const element = fixture.nativeElement.querySelector(selector) as
    | HTMLInputElement
    | HTMLSelectElement
    | HTMLTextAreaElement
    | null;
  if (!element) {
    throw new Error(`Alan bulunamadı: ${selector}`);
  }
  element.value = value;
  element.dispatchEvent(new Event(element instanceof HTMLSelectElement ? 'change' : 'input'));
}

const sample = {
  id: 'r1',
  recordNumber: 'DOS-000001',
  isinAdi: 'Kırtasiye alımı',
  turu: 'mal',
  usulu: 'diger',
  alimTarihi: '2026-01-15',
  aciklama: '',
};

describe('DocumentsComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    dbStub.configured = true;
    dbStub.kimlikHazir.set(true);
    dbStub.writeSheet.mockClear();
    dbStub.loadSheetRows.mockReset();
    dbStub.loadSheetRows.mockResolvedValue([]);

    await TestBed.configureTestingModule({
      imports: [DocumentsComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authStub },
        { provide: AppsScriptDbService, useValue: dbStub },
      ],
    }).compileComponents();
  });

  it('kayıtları tablo halinde DOSYA ID sütunuyla listeler', () => {
    seed([sample]);
    dbStub.configured = false;
    dbStub.kimlikHazir.set(false);
    const fixture = TestBed.createComponent(DocumentsComponent);
    fixture.detectChanges();

    const table = fixture.nativeElement.querySelector('.records') as HTMLTableElement;
    expect(table.textContent).toContain('DOSYA ID');
    expect(table.textContent).toContain('DOS-000001');
    expect(table.textContent).toContain('Kırtasiye alımı');
    expect(table.textContent).toContain('Mal');
  });

  it('kayıt yoksa boş durum mesajı gösterir', () => {
    dbStub.configured = false;
    dbStub.kimlikHazir.set(false);
    const fixture = TestBed.createComponent(DocumentsComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Henüz kayıt yok');
  });

  it('yeni kayıt ekler ve kaydı listeye yazar', () => {
    const fixture = TestBed.createComponent(DocumentsComponent);
    fixture.detectChanges();

    clickButton(fixture, 'Yeni kayıt');
    fixture.detectChanges();

    setValue(fixture, '#isinAdi', 'Yazılım geliştirme');
    setValue(fixture, '#turu', 'hizmet');
    setValue(fixture, '#alimTarihi', '2026-02-10');
    setValue(fixture, '#usulu', 'ihale');
    fixture.detectChanges();
    setValue(fixture, '#ihaleUsulu', 'acikIhale');

    clickButton(fixture, 'Kaydet');
    fixture.detectChanges();

    const table = fixture.nativeElement.querySelector('.records') as HTMLTableElement;
    expect(table.textContent).toContain('Yazılım geliştirme');
    expect(table.textContent).toContain('Açık İhale');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')).toHaveLength(1);
  });

  it('eksik alanlarda şema doğrulaması hatası gösterir', () => {
    dbStub.configured = false;
    dbStub.kimlikHazir.set(false);
    const fixture = TestBed.createComponent(DocumentsComponent);
    fixture.detectChanges();

    clickButton(fixture, 'Yeni kayıt');
    fixture.detectChanges();
    clickButton(fixture, 'Kaydet');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.field-error').length).toBeGreaterThan(0);
    expect(fixture.nativeElement.textContent).toContain('İşin adı zorunludur');
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('düzenle akışı seçim modalı açar ve kaydı güncellenir', () => {
    seed([sample]);
    const fixture = TestBed.createComponent(DocumentsComponent);
    fixture.detectChanges();

    clickButton(fixture, 'Düzenle');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Düzenlenecek kaydı seçin');

    const radio = fixture.nativeElement.querySelector('input[type="radio"]') as HTMLInputElement;
    radio.click();
    radio.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    clickButton(fixture, 'Seçili kaydı düzenle');
    fixture.detectChanges();

    const nameInput = fixture.nativeElement.querySelector('#isinAdi') as HTMLInputElement;
    expect(nameInput.value).toBe('Kırtasiye alımı');

    setValue(fixture, '#isinAdi', 'Kırtasiye alımı (güncel)');
    clickButton(fixture, 'Kaydet');
    fixture.detectChanges();

    const table = fixture.nativeElement.querySelector('.records') as HTMLTableElement;
    expect(table.textContent).toContain('Kırtasiye alımı (güncel)');
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    expect(stored).toHaveLength(1);
    expect(stored[0].isinAdi).toBe('Kırtasiye alımı (güncel)');
  });

  it('sil akışı seçilen kaydı kaldırır', () => {
    seed([sample]);
    const fixture = TestBed.createComponent(DocumentsComponent);
    fixture.detectChanges();

    clickButton(fixture, 'Sil');
    fixture.detectChanges();

    const radio = fixture.nativeElement.querySelector('input[type="radio"]') as HTMLInputElement;
    radio.click();
    radio.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    clickButton(fixture, 'Seçili kaydı sil');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Kayıt silindi');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('[]');
  });

  it('bağlı sözleşmesi olan dosya kaydı silinemez', async () => {
    seed([sample]);
    dbStub.loadSheetRows.mockImplementation(async (...args: unknown[]) =>
      (args[0] as string) === 'sözleşmeler' ? [['SOZ-000001', 'DOS-000001', 'Firma', '1234567890', '1.000,00', '2026-01-01', '2026-01-02']] : [],
    );
    const fixture = TestBed.createComponent(DocumentsComponent);
    fixture.detectChanges();

    clickButton(fixture, 'Sil');
    fixture.detectChanges();

    const radio = fixture.nativeElement.querySelector('input[type="radio"]') as HTMLInputElement;
    radio.click();
    radio.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    clickButton(fixture, 'Seçili kaydı sil');
    // Bağlı sözleşme kontrolü asenkron; iki turla beklenir.
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('silinemez');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')).toHaveLength(1);
  });

  it('her satırda Sözleşme Aç düğmesi bulunur', () => {
    seed([sample]);
    dbStub.configured = false;
    dbStub.kimlikHazir.set(false);
    const fixture = TestBed.createComponent(DocumentsComponent);
    fixture.detectChanges();

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('.records tbody button'),
    ) as HTMLButtonElement[];
    const contractButtons = buttons.filter((button) =>
      button.textContent?.includes('Sözleşme Aç'),
    );
    expect(contractButtons).toHaveLength(1);
  });

  it('DOSYA ID’siz eski kayda otomatik kimlik atanır', () => {
    seed([{ ...sample, recordNumber: '' }]);
    dbStub.configured = false;
    dbStub.kimlikHazir.set(false);
    const fixture = TestBed.createComponent(DocumentsComponent);
    fixture.detectChanges();

    const table = fixture.nativeElement.querySelector('.records') as HTMLTableElement;
    expect(table.textContent).toMatch(/DOS-\d{6}/);
  });

  it('veritabanı yapılandırılmışken modül açılışında satırlar otomatik listeye eklenir', async () => {
    seed([sample]);
    dbStub.loadSheetRows.mockResolvedValue([
      ['Kırtasiye alımı', 'Mal', 'Diğer', '', '2026-01-15', ''],
      ['Yazılım geliştirme', 'Hizmet', 'İhale', 'Açık İhale', '2026-03-02', 'Açıklama metni'],
    ]);
    const fixture = TestBed.createComponent(DocumentsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(dbStub.loadSheetRows).toHaveBeenCalledTimes(1);
    expect((dbStub.loadSheetRows.mock.calls as unknown as string[][])[0]?.[0]).toBe('dosyalar');
    const table = fixture.nativeElement.querySelector('.records') as HTMLTableElement;
    expect(table.textContent).toContain('Yazılım geliştirme');
    expect(table.textContent).toContain('Açık İhale');
    expect(fixture.nativeElement.textContent).toContain('Veritabanından 1 kayıt eklendi');

    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    expect(stored).toHaveLength(2);
    expect(stored[1].source).toBe('bulut');
  });

  it('veritabanı yapılandırılmamışken modül açılışında otomatik yükleme yapılmaz', async () => {
    seed([sample]);
    dbStub.configured = false;
    dbStub.kimlikHazir.set(false);
    dbStub.loadSheetRows.mockResolvedValue([
      ['Arıza bakımı', 'Yapım', 'Doğrudan Temin', 'Doğrudan Temin - 22B', '2026-05-20', ''],
    ]);
    const fixture = TestBed.createComponent(DocumentsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(dbStub.loadSheetRows).not.toHaveBeenCalled();
  });

  it('giriş yapmış kullanıcıya yapılandırma uyarısı gösterilir', () => {
    seed([sample]);
    const user = signal<{ uid: string; email: string } | null>({
      uid: 'u1',
      email: 'a@b.com',
    });
    const localAuthStub = { user, waitForAuthState: async () => null };
    TestBed.overrideProvider(AuthService, { useValue: localAuthStub });
    dbStub.configured = false;
    dbStub.kimlikHazir.set(false);
    const fixture = TestBed.createComponent(DocumentsComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Veritabanı yapılandırılmadığı için');
  });

  it('yinelenen satırları atlar', async () => {
    seed([sample]);
    dbStub.loadSheetRows.mockResolvedValue([
      ['Kırtasiye alımı', 'Mal', 'Diğer', '', '2026-01-15', ''],
    ]);
    const fixture = TestBed.createComponent(DocumentsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Kayıtlar zaten listede');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')).toHaveLength(1);
  });
});
