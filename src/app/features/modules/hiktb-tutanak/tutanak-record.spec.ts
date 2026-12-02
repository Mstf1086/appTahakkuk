import { describe, expect, it } from 'vitest';
import {
  TutanakInput,
  TutanakRecord,
  addTutanak,
  createTutanakId,
  deleteTutanak,
  formatTutanakId,
  fromTutanakSheetRow,
  listTutanakForBelge,
  loadTutanak,
  parseTutanakId,
  sortTutanak,
  toTutanakSheetRow,
  updateTutanak,
  validateTutanakInput,
} from './tutanak-record';

const baseInput: TutanakInput = {
  recordNumber: 'DOS-000001',
  contractId: 'SOZ-000001',
  belgeId: 'HIKTB-000001',
  isinAdi: 'Temizlik hizmeti',
  yukleniciAdi: 'ABC Hizmet Ltd.',
  sozlesmeTarihi: '2026-03-15',
  sozlesmeBedeli: '1.250,75',
  isinSuresi: '45',
  sozlesmeBitisTarihi: '2026-04-30',
  sureUzatlari: '',
  uzatimliBitisTarihi: '',
  isinBitirildigiTarih: '2026-04-28',
  sozlesmeKarsiTarafi: 'Belediye',
  makamOluruTarihi: '2026-05-05',
  baskan: 'Ali Veli',
  uye1: 'Veli Demir',
  uye2: '',
  uye3: '',
  muayeneYeri: 'işyerinde',
  muayeneBaslangic: '2026-05-06',
  muayeneBitis: '2026-05-07',
  ancakNotu: '',
  itibariBitisTarihi: '2026-04-28',
  onayMakami: 'Genel Sekreterlik',
  nushaSayisi: '3',
  tutanakTarihi: '2026-05-10',
  komisyonGorusleri: '',
};

const validInput = {
  yukleniciAdi: baseInput.yukleniciAdi,
  sozlesmeTarihi: baseInput.sozlesmeTarihi,
  sozlesmeBedeli: baseInput.sozlesmeBedeli,
  isinSuresi: baseInput.isinSuresi,
  sozlesmeBitisTarihi: baseInput.sozlesmeBitisTarihi,
  isinBitirildigiTarih: baseInput.isinBitirildigiTarih,
  makamOluruTarihi: baseInput.makamOluruTarihi,
  baskan: baseInput.baskan,
  muayeneBaslangic: baseInput.muayeneBaslangic,
  muayeneBitis: baseInput.muayeneBitis,
  itibariBitisTarihi: baseInput.itibariBitisTarihi,
  nushaSayisi: baseInput.nushaSayisi,
  tutanakTarihi: baseInput.tutanakTarihi,
};

describe('tutanak-record', () => {
  it('tutanak kimliğini HİKTUT-000001 biçiminde üretir', () => {
    expect(formatTutanakId(1)).toBe('HİKTUT-000001');
    expect(parseTutanakId('HİKTUT-000001')).toBe(1);
    expect(parseTutanakId('HIKTB-000001')).toBeNull();
  });

  it('mevcut kayıtlardan sonraki sırayı atar', () => {
    const first = addTutanak([], baseInput);
    expect(first.record.tutanakId).toBe('HİKTUT-000001');

    const second = addTutanak(first.records, { ...baseInput, isinAdi: 'Başka iş' });
    expect(second.record.tutanakId).toBe('HİKTUT-000002');
    expect(createTutanakId(second.records)).toBe('HİKTUT-000003');
  });

  it('tutanak kimliğine göre artan sıralar', () => {
    const a: Pick<TutanakRecord, 'id' | 'tutanakId'> = { id: 'a', tutanakId: 'HİKTUT-000002' };
    const b: Pick<TutanakRecord, 'id' | 'tutanakId'> = { id: 'b', tutanakId: 'HİKTUT-000001' };
    const sorted = sortTutanak([
      { ...baseInput, ...a } as TutanakRecord,
      { ...baseInput, ...b } as TutanakRecord,
    ]);
    expect(sorted.map((r) => r.tutanakId)).toEqual(['HİKTUT-000001', 'HİKTUT-000002']);
  });

  it('tutanaklar yalnızca bağlı belgeye göre filtreler', () => {
    const { records } = addTutanak([], baseInput);
    expect(
      listTutanakForBelge(records, 'DOS-000001', 'SOZ-000001', 'HIKTB-000001'),
    ).toHaveLength(1);
    expect(listTutanakForBelge(records, 'DOS-000001', 'SOZ-000001', 'HIKTB-000099')).toHaveLength(0);
    expect(listTutanakForBelge(records, '', '', '')).toHaveLength(0);
  });

  it('zorunlu alanlar eksikken hata üretir', () => {
    const errors = validateTutanakInput({
      ...validInput,
      yukleniciAdi: '',
      sozlesmeTarihi: '',
      sozlesmeBedeli: '',
      isinSuresi: '',
      sozlesmeBitisTarihi: '',
      isinBitirildigiTarih: '',
      makamOluruTarihi: '',
      baskan: '',
      muayeneBaslangic: '',
      muayeneBitis: '',
      itibariBitisTarihi: '',
      nushaSayisi: '',
      tutanakTarihi: '',
    });
    expect(Object.keys(errors).sort()).toEqual([
      'baskan',
      'isinBitirildigiTarih',
      'isinSuresi',
      'itibariBitisTarihi',
      'makamOluruTarihi',
      'muayeneBaslangic',
      'muayeneBitis',
      'nushaSayisi',
      'sozlesmeBedeli',
      'sozlesmeBitisTarihi',
      'sozlesmeTarihi',
      'tutanakTarihi',
      'yukleniciAdi',
    ]);
  });

  it('geçerli girdide hata üretmez', () => {
    expect(validateTutanakInput(validInput)).toEqual({});
  });

  it('geçersiz tutar, tarih ve nüsha sayısını reddeder', () => {
    expect(validateTutanakInput({ ...validInput, sozlesmeBedeli: 'abc' })).toHaveProperty(
      'sozlesmeBedeli',
    );
    expect(validateTutanakInput({ ...validInput, tutanakTarihi: '10.05.2026' })).toHaveProperty(
      'tutanakTarihi',
    );
    expect(validateTutanakInput({ ...validInput, nushaSayisi: '0' })).toHaveProperty('nushaSayisi');
  });

  it('sheet satırı başlık sütunlarıyla eşleşir ve geri okunur', () => {
    const { record } = addTutanak([], baseInput);
    const row = toTutanakSheetRow(record);
    expect(row).toHaveLength(29);
    expect(row[0]).toBe('HİKTUT-000001');
    expect(row[1]).toBe('HIKTB-000001');
    expect(row[2]).toBe('DOS-000001');
    expect(row[3]).toBe('SOZ-000001');
    expect(row[7]).toBe('1.250,75');

    const back = fromTutanakSheetRow(row);
    expect(back).not.toBeNull();
    expect(back?.tutanakId).toBe('HİKTUT-000001');
    expect(back?.belgeId).toBe('HIKTB-000001');
    expect(back?.baskan).toBe(baseInput.baskan);
    expect(loadTutanak([row])).toHaveLength(1);
  });

  it('zorunlu alanları boş satırı atlar', () => {
    expect(fromTutanakSheetRow(['HİKTUT-000001', 'DOS-000001'])).toBeNull();
  });

  it('güncelleme tutanak alanlarını değiştirir, kimliği korur', () => {
    const { records, record } = addTutanak([], baseInput);
    const updated = updateTutanak(records, record.id, {
      ...baseInput,
      baskan: 'Ayşe Yılmaz',
    });
    expect(updated).not.toBeNull();
    expect(updated?.record.id).toBe(record.id);
    expect(updated?.record.tutanakId).toBe('HİKTUT-000001');
    expect(updated?.record.baskan).toBe('Ayşe Yılmaz');
    expect(updated?.records).toHaveLength(1);
    expect(updateTutanak(records, 'yok', baseInput)).toBeNull();
  });

  it('silme kimliği yoksa değişiklik yapmaz', () => {
    const { records, record } = addTutanak([], baseInput);
    expect(deleteTutanak(records, 'yok')).toEqual({ records, changed: false });
    const removed = deleteTutanak(records, record.id);
    expect(removed.changed).toBe(true);
    expect(removed.records).toHaveLength(0);
  });
});