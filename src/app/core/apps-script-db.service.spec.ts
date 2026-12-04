import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { APPS_SCRIPT_DB_CONFIG } from './apps-script-db.service';
import { AppsScriptDbService } from './apps-script-db.service';
import { KimlikService } from './kimlik.service';
import { AuthService } from './auth.service';

function jsonResponse(body: unknown): Response {
  return {
    ok: true,
    status: 200,
    text: async () => JSON.stringify(body),
  } as Response;
}

// Apps Script hata sayfası: HTTP 200 ama HTML içerik.
function htmlErrorResponse(message: string): Response {
  return {
    ok: true,
    status: 200,
    text: async () =>
      `<!DOCTYPE html><html><body><div style="text-align:center;font-family:monospace;margin:50px auto 0;max-width:600px">${message}</div></body></html>`,
  } as Response;
}

describe('AppsScriptDbService', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let kimlik = { uid: '', kurum: '', rol: '', hazir: false };
  let tokenMock: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    fetchMock = vi.fn(async () =>
      jsonResponse({ ok: true, action: 'list', headers: ['id'], data: [] }),
    );
    vi.stubGlobal('fetch', fetchMock);
    kimlik = { uid: '', kurum: '', rol: '', hazir: false };
    tokenMock = vi.fn(async () => 'token-' + kimlik.uid);
    await TestBed.configureTestingModule({
      providers: [
        AppsScriptDbService,
        {
          provide: APPS_SCRIPT_DB_CONFIG,
          useValue: {
            url: 'https://script.google.com/macros/s/test/exec',
            secret: 'gizli',
          },
        },
        {
          provide: KimlikService,
          useValue: {
            kullaniciId: () => kimlik.uid,
            organizationId: () => kimlik.kurum,
            role: () => kimlik.rol,
            hazir: () => kimlik.hazir,
          },
        },
        { provide: AuthService, useValue: { veriTasiyiciToken: tokenMock } },
      ],
    }).compileComponents();
  });

  function kimlikAyarla(uid: string, kurum: string, rol = 'user'): void {
    kimlik = { uid, kurum, rol, hazir: true };
  }

  it('misafirken tablo okumaz ve yazamaz', async () => {
    const service = TestBed.inject(AppsScriptDbService);

    expect(await service.loadSheetRows('dosyalar', ['DOSYA ID'])).toEqual([]);
    await expect(
      service.writeSheet('dosyalar', ['DOSYA ID'], [['DOS-000001']]),
    ).rejects.toThrow('giriş yapın');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('list isteğini kullanıcı kimliğiyle filtreler', async () => {
    const service = TestBed.inject(AppsScriptDbService);
    kimlikAyarla('u1', 'kurum-1');
    fetchMock.mockResolvedValue(
      jsonResponse({
        ok: true,
        action: 'list',
        headers: ['DOSYA ID', 'KULLANICI ID'],
        data: [{ 'DOSYA ID': 'DOS-000001', 'KULLANICI ID': 'u1' }],
      }),
    );

    const rows = await service.loadSheetRows('dosyalar', ['DOSYA ID']);

    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain('action=list');
    expect(url).toContain('kurumId=kurum-1');
    expect(rows).toEqual([['DOS-000001']]);
  });

  it('normal kullanıcı kurum kimliğiyle listeler', async () => {
    const service = TestBed.inject(AppsScriptDbService);
    kimlikAyarla('u1', 'kurum-1', 'user');
    const rows = await service.loadSheetRows('dosyalar', ['DOSYA ID']);

    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain('kurumId=kurum-1');
    expect(url).not.toContain('kullaniciId=');
    expect(rows).toEqual([]);
  });

  it('site admin tüm satırları filtresiz listeler', async () => {
    const service = TestBed.inject(AppsScriptDbService);
    kimlikAyarla('admin', 'kurum-1', 'siteAdmin');
    await service.loadSheetRows('dosyalar', ['DOSYA ID']);

    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).not.toContain('kullaniciId=');
    expect(url).not.toContain('kurumId=');
  });

  it('kurumsuz normal kullanıcı kendi kimliğiyle listeler', async () => {
    const service = TestBed.inject(AppsScriptDbService);
    kimlikAyarla('u1', '', 'user');
    await service.loadSheetRows('dosyalar', ['DOSYA ID']);

    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain('kullaniciId=u1');
    expect(url).not.toContain('kurumId=');
  });

  it('writeSheet satırlara kullanıcı ve kurum kimliğini ekler', async () => {
    const service = TestBed.inject(AppsScriptDbService);
    kimlikAyarla('u1', 'kurum-1');

    await service.writeSheet('dosyalar', ['DOSYA ID'], [['DOS-000001']]);

    const init = fetchMock.mock.calls[0][1];
    expect(init.method).toBe('POST');
    expect(init.headers['Content-Type']).toBe('text/plain;charset=utf-8');
    const body = JSON.parse(init.body);
    expect(body.action).toBe('yaz');
    expect(body.kullaniciId).toBe('u1');
    expect(body.headers).toEqual(['DOSYA ID', 'KULLANICI ID', 'KURUM ID']);
    expect(body.rows).toEqual([['DOS-000001', 'u1', 'kurum-1']]);
    expect(body.korumaModu).toBe('kurum');
  });

  it('writeSheet site adminde tüm satırları yazar', async () => {
    const service = TestBed.inject(AppsScriptDbService);
    kimlikAyarla('admin', 'kurum-1', 'siteAdmin');

    await service.writeSheet('dosyalar', ['DOSYA ID'], [['DOS-000001']]);

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.korumaModu).toBe('tum');
  });

  it('writeSheet kurum admininde kurum koruması ister', async () => {
    const service = TestBed.inject(AppsScriptDbService);
    kimlikAyarla('u1', 'kurum-1', 'orgAdmin');

    await service.writeSheet('dosyalar', ['DOSYA ID'], [['DOS-000001']]);

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.korumaModu).toBe('kurum');
    expect(body.kurumId).toBe('kurum-1');
  });

  it('ekle isteğinde secret gövdeye eklenir', async () => {
    tokenMock.mockResolvedValue('');
    const service = TestBed.inject(AppsScriptDbService);
    await service.ekle('dosyalar', { 'DOSYA ID': 'DOS-000001' });

    const init = fetchMock.mock.calls[0][1];
    expect(JSON.parse(init.body)).toEqual({
      action: 'ekle',
      sheet: 'dosyalar',
      data: { 'DOSYA ID': 'DOS-000001' },
      secret: 'gizli',
    });
  });

  it('girişli kullanıcı GET isteğine Firebase token parametresini ekler', async () => {
    kimlikAyarla('u1', 'kurum-1');
    const service = TestBed.inject(AppsScriptDbService);
    await service.list('dosyalar');

    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain('token=token-u1');
  });

  it('girişli kullanıcı POST gövdesine Firebase token ekler', async () => {
    kimlikAyarla('u1', 'kurum-1');
    const service = TestBed.inject(AppsScriptDbService);
    await service.ekle('dosyalar', { 'DOSYA ID': 'DOS-000001' });

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.token).toBe('token-u1');
  });

  it('token önbelleğe alınır, yalnızca ilk istekte üretilir', async () => {
    kimlikAyarla('u1', 'kurum-1');
    const service = TestBed.inject(AppsScriptDbService);
    await service.list('dosyalar');
    await service.list('dosyalar');

    expect(tokenMock).toHaveBeenCalledTimes(1);
  });

  it('misafirken token üretilmez ve isteklere eklenmez', async () => {
    tokenMock.mockResolvedValue('');
    const service = TestBed.inject(AppsScriptDbService);
    await service.list('dosyalar');
    await service.ekle('dosyalar', { 'DOSYA ID': 'DOS-000001' });

    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).not.toContain('token=');
    const body = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(body.token).toBeUndefined();
  });

  it('HTML hata sayfasını okunabilir hata mesajına çevirir', async () => {
    fetchMock.mockResolvedValue(htmlErrorResponse('TypeError: Cannot read properties of undefined'));
    const service = TestBed.inject(AppsScriptDbService);

    await expect(service.ping()).rejects.toThrow('Cannot read properties of undefined');
  });

  it('ağ hatasında Türkçe hata fırlatır', async () => {
    fetchMock.mockRejectedValue(new Error('ağ kapalı'));
    const service = TestBed.inject(AppsScriptDbService);

    await expect(service.list('dosyalar')).rejects.toThrow('ulaşılamadı');
  });

  it('kimlikle isteği kullanıcı ve kurum kimliğini taşır', async () => {
    tokenMock.mockResolvedValue('');
    const service = TestBed.inject(AppsScriptDbService);
    kimlikAyarla('u1', 'kurum-1');
    await service.kimlikle('dosyalar');

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body).toEqual({
      action: 'kimlikle',
      sheet: 'dosyalar',
      kullaniciId: 'u1',
      kurumId: 'kurum-1',
      secret: 'gizli',
    });
  });
});