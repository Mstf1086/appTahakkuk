import { Injectable, InjectionToken, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { ErrorLogger } from './error-logger';
import { KimlikService } from './kimlik.service';
import { AuthService } from './auth.service';

export interface AppsScriptDbConfig {
  url: string;
  secret: string;
}

export const APPS_SCRIPT_DB_CONFIG = new InjectionToken<AppsScriptDbConfig>('APPS_SCRIPT_DB_CONFIG', {
  factory: () => environment.appsScript,
});

export interface AppsScriptDbRow {
  [column: string]: string;
}

export interface AppsScriptDbSheetInfo {
  ad: string;
  satir: number;
  sutun: number;
}

export interface AppsScriptDbResult<T = AppsScriptDbRow[]> {
  ok: boolean;
  action?: string;
  headers?: string[];
  data?: T;
  sayfalar?: AppsScriptDbSheetInfo[];
  error?: string;
}

// Apps Script hata sayfaları HTTP 200 ile HTML döner; okunabilir mesaj bu div içinde bulunur.
const HTML_ERROR_PATTERN = /max-width:600px">\s*([^<]{1,300})/;

export const KULLANICI_ID_COLUMN = 'KULLANICI ID';
export const KURUM_ID_COLUMN = 'KURUM ID';

@Injectable({ providedIn: 'root' })
export class AppsScriptDbService {
  private readonly logger = inject(ErrorLogger);
  private readonly config = inject(APPS_SCRIPT_DB_CONFIG);
  private readonly kimlik = inject(KimlikService);
  private readonly auth = inject(AuthService);

  readonly configured = Boolean(this.config.url);

  // Firebase ID token'ı oturumda bir kez alınır; Firebase SDK zaten 1 saat boyunca
  // geçerli bir token üretir. Süre dolmadan (55. dakikada) yenilenir.
  private static readonly TOKEN_OMUR_MS = 55 * 60 * 1000;
  private tokenOnbellek: { deger: string; zaman: number } | null = null;

  // Kullanıcı kayıtları paylaşılan veritabanında ayrıştırıldığı için istekler kimlikle gider.
  kullaniciId(): string {
    return this.kimlik.kullaniciId();
  }

  organizationId(): string {
    return this.kimlik.organizationId();
  }

  kimlikHazir(): boolean {
    return this.kimlik.hazir();
  }

  // Giriş yapan kullanıcının Firebase ID token'ını (önbellekli) döner; misafirde boş string.
  private async tasidiTokeni(): Promise<string> {
    const onbellek = this.tokenOnbellek;
    if (onbellek && Date.now() - onbellek.zaman < AppsScriptDbService.TOKEN_OMUR_MS) {
      return onbellek.deger;
    }
    const token = await this.auth.veriTasiyiciToken(Boolean(onbellek));
    if (token) {
      this.tokenOnbellek = { deger: token, zaman: Date.now() };
    } else {
      this.tokenOnbellek = null;
    }
    return token;
  }

  async ping(): Promise<AppsScriptDbResult> {
    return this.get({ action: 'ping' }, 'ping');
  }

  // list: filtre verilmezse tüm satırlar; kullaniciId/kurumId verilirse o satırlar döner.
  async list(sheet: string, kullaniciId?: string, paramsOverride?: Record<string, string>): Promise<AppsScriptDbResult> {
    const params: Record<string, string> =
      paramsOverride ?? { action: 'list', sheet };
    if (!paramsOverride && kullaniciId) {
      params['kullaniciId'] = kullaniciId;
    }
    return this.get(params, 'list');
  }

  async ekle(sheet: string, data: unknown): Promise<AppsScriptDbResult> {
    return this.post({ action: 'ekle', sheet, data }, 'ekle');
  }

  async guncelle(sheet: string, data: unknown, key = 'id'): Promise<AppsScriptDbResult> {
    return this.post({ action: 'guncelle', sheet, data, key }, 'guncelle');
  }

  async sil(sheet: string, data: unknown, key = 'id'): Promise<AppsScriptDbResult> {
    return this.post({ action: 'sil', sheet, data, key }, 'sil');
  }

  async kopyala(
    kaynakId: string,
    hedefAdlar?: Record<string, string>,
  ): Promise<AppsScriptDbResult> {
    return this.post({ action: 'kopyala', kaynakId, hedefAdlar }, 'kopyala');
  }

  async sayfalar(kaynakId: string): Promise<AppsScriptDbResult> {
    return this.post({ action: 'sayfalar', kaynakId }, 'sayfalar');
  }

  // Paylaşılan eski kayıtları oturum açan kullanıcıya atar (KULLANICI ID / KURUM ID doldurma).
  async kimlikle(sheet: string): Promise<AppsScriptDbResult> {
    return this.post(
      {
        action: 'kimlikle',
        sheet,
        kullaniciId: this.kullaniciId(),
        kurumId: this.kimlik.organizationId(),
      },
      'kimlikle',
    );
  }

  // Modüllerin kullandığı tablo arayüzü: site admin tüm satırları; diğer kullanıcılar kendi
  // kurumunun (kurumu yoksa yalnızca kendi) satırlarını, başlık sırasına göre döner.
  // Kimlik yoksa (misafir) hiçbir kayıt dönmez.
  async loadSheetRows(sheetName: string, headers: string[]): Promise<string[][]> {
    const kullaniciId = this.kullaniciId();
    if (!kullaniciId) {
      return [];
    }
    const params: Record<string, string> = { action: 'list', sheet: sheetName };
    if (this.kimlik.role() !== 'siteAdmin' && this.kimlik.organizationId()) {
      params['kurumId'] = this.kimlik.organizationId();
    } else if (this.kimlik.role() !== 'siteAdmin') {
      params['kullaniciId'] = kullaniciId;
    }
    const result = await this.list(sheetName, undefined, params);
    const rows = result.data ?? [];
    return rows.map((row) => headers.map((header) => toCellValue(row[header])));
  }

  // Tabloyu başlık satırı + satırlar olarak yazar: satırlara KULLANICI ID ve KURUM ID eklenir.
  // Site admin her şeyi yazabilir (tam yeniden yazma); kurum admini yalnızca kendi kurumunun
  // satırlarını değiştirir (diğer kurumların satırları korunur); normal kullanıcı yalnızca
  // kendi satırlarını. Misafir yazamaz.
  async writeSheet(sheetName: string, headers: string[], rows: (string | number)[][]): Promise<void> {
    const kullaniciId = this.kullaniciId();
    if (!kullaniciId) {
      throw new Error('Kayıtları veritabanına yazmak için giriş yapın.');
    }
    const kimlikSutunlari = headers.includes(KULLANICI_ID_COLUMN)
      ? headers
      : [...headers, KULLANICI_ID_COLUMN, KURUM_ID_COLUMN];
    const kimlikliSatirlar = rows.map((row) => [...row, kullaniciId, this.kimlik.organizationId()]);
    const korumaModu = this.kimlik.role() === 'siteAdmin'
      ? 'tum'
      : this.kimlik.organizationId()
        ? 'kurum'
        : 'kullanici';
    await this.post(
      {
        action: 'yaz',
        sheet: sheetName,
        headers: kimlikSutunlari,
        rows: kimlikliSatirlar,
        kullaniciId,
        kurumId: this.kimlik.organizationId(),
        korumaModu,
      },
      'yaz',
    );
  }

  private async get(
    params: Record<string, string>,
    context: string,
  ): Promise<AppsScriptDbResult> {
    // Apps Script'te CORS "Authorization" başlığı okunamadığından token sorgu parametresiyle
    // gider; script tarafında tek kimlik kanalı olarak doğrulanır.
    const token = await this.tasidiTokeni();
    const url = new URL(this.baseUrl());
    Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
    if (token) {
      url.searchParams.set('token', token);
    }
    return this.request(url.toString(), { method: 'GET' }, context);
  }

  private async post(body: Record<string, unknown>, context: string): Promise<AppsScriptDbResult> {
    // Apps Script web app CORS ön uçuşunu (OPTIONS) yanıtlamaz; text/plain gövdesi ön uçuşu
    // tetiklemeden POST'u 302 → googleusercontent echo akışına sokar. Gövde yine JSON metindir;
    // Authorization başlığı da CORS ön uçuşunu tetikleyeceği için token gövdeye yazılır.
    const token = await this.tasidiTokeni();
    return this.request(
      this.baseUrl(),
      {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          ...body,
          ...(token ? { token } : {}),
          secret: this.secret(),
        }),
      },
      context,
    );
  }

  private async request(
    url: string,
    init: RequestInit,
    context: string,
  ): Promise<AppsScriptDbResult> {
    if (!this.configured) {
      this.logger.error('Apps Script veritabanı yapılandırılmamış', undefined, { context });
      throw new Error('Apps Script veritabanı yapılandırılmamış (VITE_APPS_SCRIPT_URL).');
    }
    let response: Response;
    try {
      response = await fetch(url, { redirect: 'follow', ...init });
    } catch (error) {
      this.logger.error(`Apps Script isteği gönderilemedi (${context})`, error, { url });
      throw new Error('Apps Script veritabanına ulaşılamadı.');
    }
    const text = await response.text();
    const result = parseYanit(text);
    if (!response.ok || !result.ok) {
      this.logger.warn(`Apps Script yanıtı başarısız (${context})`, undefined, {
        status: response.status,
        error: result.error,
      });
      throw new Error(result.error ?? 'Apps Script işlemi başarısız oldu.');
    }
    return result;
  }

  private baseUrl(): string {
    return this.config.url;
  }

  private secret(): string {
    return this.config.secret;
  }
}

// Veritabanı hatalarını kullanıcıya gösterilebilir Türkçe mesaja çevirir.
export function toSyncErrorMessage(error: unknown): string {
  return error instanceof Error && error.message ? error.message : 'Senkronizasyon başarısız oldu.';
}

// Tablo hücrelerini metne çevirir; ISO tarih damgaları tarih kısmına indirilir.
function toCellValue(value: unknown): string {
  if (value === undefined || value === null) {
    return '';
  }
  const text = String(value);
  const datePrefix = /^\d{4}-\d{2}-\d{2}T/.exec(text);
  return datePrefix ? text.slice(0, 10) : text;
}

function parseYanit(text: string): AppsScriptDbResult {
  const trimmed = text.trim();
  if (trimmed.startsWith('{')) {
    try {
      return JSON.parse(trimmed) as AppsScriptDbResult;
    } catch {
      return { ok: false, error: 'Apps Script yanıtı okunamadı.' };
    }
  }
  const match = HTML_ERROR_PATTERN.exec(trimmed);
  if (match) {
    return { ok: false, error: decodeHtml(match[1].trim()) };
  }
  return { ok: false, error: 'Apps Script beklenmeyen bir yanıt döndürdü.' };
}

function decodeHtml(value: string): string {
  return value
    .replace(/'/g, "'")
    .replace(/"/g, '"')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/&/g, '&');
}