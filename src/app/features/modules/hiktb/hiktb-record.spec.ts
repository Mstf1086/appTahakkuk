import { describe, expect, it } from 'vitest';
import {
  addHiktb,
  createBelgeId,
  deleteHiktb,
  formatBelgeId,
  fromHiktbSheetRow,
  listHiktbForContract,
  loadHiktb,
  parseBelgeId,
  sortHiktb,
  toHiktbSheetRow,
  updateHiktb,
  validateHiktbInput,
  HiktbRecord,
} from './hiktb-record';

const baseInput = {
  recordNumber: 'DOS-000001',
  contractId: 'SOZ-000001',
  isinAdi: 'Temizlik hizmeti',
  yukleniciAdi: 'ABC Hizmet Ltd.',
  sozlesmeTarihi: '2026-03-15',
  sozlesmeBedeli: '1.250,75',
  isinSuresi: '45',
  sozlesmeBitisTarihi: '2026-04-30',
  sureUzatlari: '',
  uzatimliBitisTarihi: '',
  isinBitirildigiTarih: '2026-04-28',
  onIncelemeTarihi: '2026-05-10',
  talepTarihi: '',
  talimatVeren: '',
  gununTarihi: '',
  gorevliBilgileri: 'Ali Veli',
  gorevUnvanlari: 'Kontrol Görevlisi',
};

const validInput = {
  yukleniciAdi: baseInput.yukleniciAdi,
  sozlesmeTarihi: baseInput.sozlesmeTarihi,
  sozlesmeBedeli: baseInput.sozlesmeBedeli,
  isinSuresi: baseInput.isinSuresi,
  sozlesmeBitisTarihi: baseInput.sozlesmeBitisTarihi,
  isinBitirildigiTarih: baseInput.isinBitirildigiTarih,
  onIncelemeTarihi: baseInput.onIncelemeTarihi,
  gorevliBilgileri: baseInput.gorevliBilgileri,
  gorevUnvanlari: baseInput.gorevUnvanlari,
};

describe('hiktb-record', () => {
  it('belge kimliğini HİKTB-000001 biçiminde üretir', () => {
    expect(formatBelgeId(1)).toBe('HIKTB-000001');
    expect(parseBelgeId('HIKTB-000001')).toBe(1);
    expect(parseBelgeId('REC-000001')).toBeNull();
  });

  it('mevcut kayıtlardan sonraki sırayı atar', () => {
    const first = addHiktb([], baseInput);
    expect(first.record.belgeId).toBe('HIKTB-000001');

    const second = addHiktb(first.records, { ...baseInput, isinAdi: 'Başka iş' });
    expect(second.record.belgeId).toBe('HIKTB-000002');
    expect(createBelgeId(second.records)).toBe('HIKTB-000003');
  });

  it('belge kimliğine göre artan sıralar', () => {
    const a: Pick<HiktbRecord, 'id' | 'belgeId'> = { id: 'a', belgeId: 'HIKTB-000002' };
    const b: Pick<HiktbRecord, 'id' | 'belgeId'> = { id: 'b', belgeId: 'HIKTB-000001' };
    const sorted = sortHiktb([
      { ...baseInput, ...a } as HiktbRecord,
      { ...baseInput, ...b } as HiktbRecord,
    ]);
    expect(sorted.map((r) => r.belgeId)).toEqual(['HIKTB-000001', 'HIKTB-000002']);
  });

  it('belgeler yalnızca sözleşmeye göre filtreler', () => {
    const { records } = addHiktb([], baseInput);
    expect(listHiktbForContract(records, 'DOS-000001', 'SOZ-000001')).toHaveLength(1);
    expect(listHiktbForContract(records, 'DOS-000001', 'SOZ-999999')).toHaveLength(0);
    expect(listHiktbForContract(records, '', '')).toHaveLength(0);
  });

  it('zorunlu alanlar eksikken hata üretir', () => {
    const errors = validateHiktbInput({
      ...validInput,
      yukleniciAdi: '',
      sozlesmeTarihi: '',
      sozlesmeBedeli: '',
      isinSuresi: '',
      sozlesmeBitisTarihi: '',
      isinBitirildigiTarih: '',
      onIncelemeTarihi: '',
      gorevliBilgileri: '',
      gorevUnvanlari: '',
    });
    expect(Object.keys(errors).sort()).toEqual([
      'gorevUnvanlari',
      'gorevliBilgileri',
      'isinBitirildigiTarih',
      'isinSuresi',
      'onIncelemeTarihi',
      'sozlesmeBedeli',
      'sozlesmeBitisTarihi',
      'sozlesmeTarihi',
      'yukleniciAdi',
    ]);
  });

  it('geçerli girdide hata üretmez', () => {
    expect(validateHiktbInput(validInput)).toEqual({});
  });

  it('geçersiz tutar ve tarih biçimlerini reddeder', () => {
    expect(validateHiktbInput({ ...validInput, sozlesmeBedeli: 'abc' })).toHaveProperty(
      'sozlesmeBedeli',
    );
    expect(validateHiktbInput({ ...validInput, sozlesmeTarihi: '15.03.2026' })).toHaveProperty(
      'sozlesmeTarihi',
    );
    expect(validateHiktbInput({ ...validInput, isinSuresi: '12a' })).toHaveProperty('isinSuresi');
  });

  it('sheet satırı başlık sütunlarıyla eşleşir ve geri okunur', () => {
    const { record } = addHiktb([], baseInput);
    const row = toHiktbSheetRow(record);
    expect(row).toHaveLength(19);
    expect(row[0]).toBe('HIKTB-000001');
    expect(row[1]).toBe('DOS-000001');
    expect(row[2]).toBe('SOZ-000001');
    expect(row[6]).toBe('1.250,75');

    const back = fromHiktbSheetRow(row);
    expect(back).not.toBeNull();
    expect(back?.belgeId).toBe('HIKTB-000001');
    expect(back?.yukleniciAdi).toBe(baseInput.yukleniciAdi);
    expect(loadHiktb([row])).toHaveLength(1);
  });

  it('zorunlu alanları boş satırı atlar', () => {
    expect(fromHiktbSheetRow(['HIKTB-000001', 'DOS-000001'])).toBeNull();
  });

  it('güncelleme belge alanlarını değiştirir, kimliği korur', () => {
    const { records, record } = addHiktb([], baseInput);
    const updated = updateHiktb(records, record.id, {
      ...baseInput,
      gorevliBilgileri: 'Ayşe Yılmaz',
    });
    expect(updated).not.toBeNull();
    expect(updated?.record.id).toBe(record.id);
    expect(updated?.record.belgeId).toBe('HIKTB-000001');
    expect(updated?.record.gorevliBilgileri).toBe('Ayşe Yılmaz');
    expect(updated?.records).toHaveLength(1);
    expect(updateHiktb(records, 'yok', baseInput)).toBeNull();
  });

  it('silme kimliği yoksa değişiklik yapmaz', () => {
    const { records, record } = addHiktb([], baseInput);
    expect(deleteHiktb(records, 'yok')).toEqual({ records, changed: false });
    const removed = deleteHiktb(records, record.id);
    expect(removed.changed).toBe(true);
    expect(removed.records).toHaveLength(0);
  });
});
