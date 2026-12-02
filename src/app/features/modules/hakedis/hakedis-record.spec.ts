import { describe, expect, it } from 'vitest';
import {
  HakedisInput,
  HakedisRecord,
  addHakedis,
  computeHakedis,
  createRaporId,
  deleteHakedis,
  formatRaporId,
  fromHakedisSheetRow,
  listHakedisForTutanak,
  loadHakedis,
  parseRaporId,
  sortHakedis,
  toHakedisSheetRow,
  updateHakedis,
  validateHakedisInput,
} from './hakedis-record';

const baseInput: HakedisInput = {
  recordNumber: 'DOS-000001',
  contractId: 'SOZ-000001',
  belgeId: 'HIKTB-000001',
  tutanakId: 'HİKTUT-000001',
  hakedisNo: '1',
  donemBaslangic: '2026-05-01',
  donemBitis: '2026-05-31',
  buHakedisBedeli: '100.000,00',
  oncekiHakedisToplami: '',
  kdvOrani: '20',
  stopajOrani: '20',
  avansMahsubu: '',
  raporTarihi: '2026-06-05',
  aciklama: '',
};

const validInput = {
  hakedisNo: baseInput.hakedisNo,
  donemBaslangic: baseInput.donemBaslangic,
  donemBitis: baseInput.donemBitis,
  buHakedisBedeli: baseInput.buHakedisBedeli,
  oncekiHakedisToplami: baseInput.oncekiHakedisToplami,
  kdvOrani: baseInput.kdvOrani,
  stopajOrani: baseInput.stopajOrani,
  avansMahsubu: baseInput.avansMahsubu,
  raporTarihi: baseInput.raporTarihi,
};

describe('hakedis-record', () => {
  it('rapor kimliğini HKD-000001 biçiminde üretir', () => {
    expect(formatRaporId(1)).toBe('HKD-000001');
    expect(parseRaporId('HKD-000001')).toBe(1);
    expect(parseRaporId('HİKTUT-000001')).toBeNull();
  });

  it('mevcut kayıtlardan sonraki sırayı atar', () => {
    const first = addHakedis([], baseInput);
    expect(first.record.raporId).toBe('HKD-000001');

    const second = addHakedis(first.records, { ...baseInput, hakedisNo: '2' });
    expect(second.record.raporId).toBe('HKD-000002');
    expect(createRaporId(second.records)).toBe('HKD-000003');
  });

  it('rapor kimliğine göre artan sıralar', () => {
    const a: Pick<HakedisRecord, 'id' | 'raporId'> = { id: 'a', raporId: 'HKD-000002' };
    const b: Pick<HakedisRecord, 'id' | 'raporId'> = { id: 'b', raporId: 'HKD-000001' };
    const sorted = sortHakedis([
      { ...baseInput, ...a } as HakedisRecord,
      { ...baseInput, ...b } as HakedisRecord,
    ]);
    expect(sorted.map((r) => r.raporId)).toEqual(['HKD-000001', 'HKD-000002']);
  });

  it('raporlar yalnızca bağlı tutanağa göre filtreler', () => {
    const { records } = addHakedis([], baseInput);
    expect(
      listHakedisForTutanak(records, 'DOS-000001', 'SOZ-000001', 'HIKTB-000001', 'HİKTUT-000001'),
    ).toHaveLength(1);
    expect(
      listHakedisForTutanak(records, 'DOS-000001', 'SOZ-000001', 'HIKTB-000001', 'HİKTUT-000002'),
    ).toHaveLength(0);
    expect(listHakedisForTutanak(records, '', '', '', '')).toHaveLength(0);
  });

  it('zorunlu alanlar eksikken hata üretir', () => {
    const errors = validateHakedisInput({
      ...validInput,
      hakedisNo: '',
      donemBaslangic: '',
      donemBitis: '',
      buHakedisBedeli: '',
      oncekiHakedisToplami: '',
      kdvOrani: '',
      stopajOrani: '',
      avansMahsubu: '',
      raporTarihi: '',
    });
    expect(Object.keys(errors).sort()).toEqual([
      'buHakedisBedeli',
      'donemBaslangic',
      'donemBitis',
      'hakedisNo',
      'kdvOrani',
      'raporTarihi',
      'stopajOrani',
    ]);
  });

  it('geçerli girdide hata üretmez', () => {
    expect(validateHakedisInput(validInput)).toEqual({});
  });

  it('geçersiz tutar, tarih, hakediş no ve oranları reddeder', () => {
    expect(validateHakedisInput({ ...validInput, buHakedisBedeli: 'abc' })).toHaveProperty(
      'buHakedisBedeli',
    );
    expect(validateHakedisInput({ ...validInput, donemBaslangic: '01.05.2026' })).toHaveProperty(
      'donemBaslangic',
    );
    expect(validateHakedisInput({ ...validInput, hakedisNo: '0' })).toHaveProperty('hakedisNo');
    expect(validateHakedisInput({ ...validInput, kdvOrani: 'yirmi' })).toHaveProperty('kdvOrani');
  });

  it('hesap kalemlerini KDV, stopaj, damga ve net tutar olarak hesaplar', () => {
    const { record } = addHakedis([], baseInput);
    const hesap = computeHakedis(record);
    expect(hesap.kdvTutari).toBe(20000);
    expect(hesap.kdvDahilBedel).toBe(120000);
    expect(hesap.stopajTutari).toBe(20000);
    // Bind 5 damga vergisi: 120.000 × 0,948%
    expect(hesap.damgaVergisi).toBe(1137.6);
    expect(hesap.avansMahsubu).toBe(0);
    expect(hesap.netOdenecek).toBe(98862.4);
  });

  it('avans mahsubu ve önceki hakediş toplamını hesaba katar', () => {
    const { record } = addHakedis([], {
      ...baseInput,
      oncekiHakedisToplami: '50.000,00',
      avansMahsubu: '10.000,00',
    });
    const hesap = computeHakedis(record);
    expect(hesap.kumulatifIsBedeli).toBe(150000);
    expect(hesap.netOdenecek).toBe(88862.4);
  });

  it('sheet satırı başlık sütunlarıyla eşleşir ve geri okunur', () => {
    const { record } = addHakedis([], baseInput);
    const row = toHakedisSheetRow(record);
    expect(row).toHaveLength(16);
    expect(row[0]).toBe('HKD-000001');
    expect(row[1]).toBe('HİKTUT-000001');
    expect(row[2]).toBe('HIKTB-000001');
    expect(row[3]).toBe('DOS-000001');
    expect(row[8]).toBe('100.000,00');

    const back = fromHakedisSheetRow(row);
    expect(back).not.toBeNull();
    expect(back?.raporId).toBe('HKD-000001');
    expect(back?.tutanakId).toBe('HİKTUT-000001');
    expect(back?.hakedisNo).toBe('1');
    expect(loadHakedis([row])).toHaveLength(1);
  });

  it('zorunlu alanları boş satırı atar', () => {
    expect(fromHakedisSheetRow(['HKD-000001', 'HİKTUT-000001'])).toBeNull();
  });

  it('güncelleme rapor alanlarını değiştirir, kimliği korur', () => {
    const { records, record } = addHakedis([], baseInput);
    const updated = updateHakedis(records, record.id, { ...baseInput, hakedisNo: '5' });
    expect(updated).not.toBeNull();
    expect(updated?.record.id).toBe(record.id);
    expect(updated?.record.raporId).toBe('HKD-000001');
    expect(updated?.record.hakedisNo).toBe('5');
    expect(updated?.records).toHaveLength(1);
    expect(updateHakedis(records, 'yok', baseInput)).toBeNull();
  });

  it('silme kimliği yoksa değişiklik yapmaz', () => {
    const { records, record } = addHakedis([], baseInput);
    expect(deleteHakedis(records, 'yok')).toEqual({ records, changed: false });
    const removed = deleteHakedis(records, record.id);
    expect(removed.changed).toBe(true);
    expect(removed.records).toHaveLength(0);
  });
});