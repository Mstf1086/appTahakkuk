// Hakediş raporu (KİK hakediş düzeni) veri modeli.
// Rapor bir kabul tutanağına (ve üzerinden teklif belgesi/sözleşmeye) bağlıdır;
// Veritabanındaki "hakediş raporları" sayfasına yazılır.

import { formatTarih, formatTutar, parseTutar, TUTAR_PATTERN } from '../../../core/format';

export const HAKEDIS_SHEET_NAME = 'hakediş raporları';

export const HAKEDIS_SHEET_HEADERS = [
  'HAKEDİŞ ID',
  'TUTANAK ID',
  'BELGE ID',
  'DOSYA ID',
  'SÖZLEŞME ID',
  'Hakediş no',
  'Dönem başlangıcı',
  'Dönem bitişi',
  'Bu hakediş bedeli',
  'Önceki hakedişler toplamı',
  'KDV oranı (%)',
  'Stopaj oranı (%)',
  'Avans mahsubu',
  'Rapor tarihi',
  'Açıklama',
  'Kaydedilme Tarihi',
] as const;

export interface HakedisRecord {
  id: string;
  raporId: string;
  tutanakId: string;
  belgeId: string;
  recordNumber: string;
  contractId: string;
  hakedisNo: string;
  donemBaslangic: string;
  donemBitis: string;
  buHakedisBedeli: string;
  oncekiHakedisToplami: string;
  kdvOrani: string;
  stopajOrani: string;
  avansMahsubu: string;
  raporTarihi: string;
  aciklama: string;
  kaydedilmeTarihi?: string;
}

type HakedisField =
  | 'hakedisNo'
  | 'donemBaslangic'
  | 'donemBitis'
  | 'buHakedisBedeli'
  | 'oncekiHakedisToplami'
  | 'kdvOrani'
  | 'stopajOrani'
  | 'avansMahsubu'
  | 'raporTarihi';

type HakedisErrors = Partial<Record<HakedisField, string>>;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const RAPOR_ID_PREFIX = 'HKD-';
const RAPOR_ID_WIDTH = 6;
// Bind 5 damga vergisi (KDV dahil bedel üzerinden binde 9,48).
export const DAMGA_VERGISI_ORANI = 0.948;

export function formatRaporId(value: number): string {
  return `${RAPOR_ID_PREFIX}${String(value).padStart(RAPOR_ID_WIDTH, '0')}`;
}

export function parseRaporId(value: string): number | null {
  const match = /^HKD-(\d{1,})$/.exec(value.trim());
  return match ? Number(match[1]) : null;
}

export function createRaporId(existing: HakedisRecord[]): string {
  const max = existing.reduce((acc, record) => {
    const parsed = parseRaporId(record.raporId);
    return parsed !== null && parsed > acc ? parsed : acc;
  }, 0);
  return formatRaporId(max + 1);
}

function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00`);
  return !Number.isNaN(date.getTime());
}

export function validateHakedisInput(value: {
  hakedisNo: string;
  donemBaslangic: string;
  donemBitis: string;
  buHakedisBedeli: string;
  oncekiHakedisToplami: string;
  kdvOrani: string;
  stopajOrani: string;
  avansMahsubu: string;
  raporTarihi: string;
}): HakedisErrors {
  const errors: HakedisErrors = {};

  const hakedisNo = value.hakedisNo.trim();
  if (!hakedisNo) {
    errors.hakedisNo = 'Hakediş no zorunludur.';
  } else if (!/^\d{1,3}$/.test(hakedisNo) || Number(hakedisNo) < 1) {
    errors.hakedisNo = 'Hakediş no 1 veya daha büyük bir sayı olmalıdır.';
  }

  for (const [field, label, raw] of [
    ['donemBaslangic', 'Dönem başlangıcı', value.donemBaslangic.trim()],
    ['donemBitis', 'Dönem bitişi', value.donemBitis.trim()],
    ['raporTarihi', 'Rapor tarihi', value.raporTarihi.trim()],
  ] as const) {
    if (!raw) {
      errors[field] = `${label} zorunludur.`;
    } else if (!DATE_PATTERN.test(raw) || !isRealDate(raw)) {
      errors[field] = `${label} geçerli bir tarih olmalıdır (YYYY-AA-GG).`;
    }
  }

  const buHakedisBedeli = value.buHakedisBedeli.trim();
  if (!buHakedisBedeli) {
    errors.buHakedisBedeli = 'Bu hakediş bedeli zorunludur.';
  } else if (!TUTAR_PATTERN.test(buHakedisBedeli)) {
    errors.buHakedisBedeli = 'Hakediş bedeli sayı olmalıdır (ör. 12.500,75).';
  } else if ((parseTutar(buHakedisBedeli) ?? 0) <= 0) {
    errors.buHakedisBedeli = 'Hakediş bedeli sıfırdan büyük olmalıdır.';
  }

  const onceki = value.oncekiHakedisToplami.trim();
  if (onceki && !TUTAR_PATTERN.test(onceki)) {
    errors.oncekiHakedisToplami = 'Önceki hakedişler toplamı sayı olmalıdır (ör. 12.500,75).';
  }

  for (const [field, label, raw] of [
    ['kdvOrani', 'KDV oranı', value.kdvOrani.trim()],
    ['stopajOrani', 'Stopaj oranı', value.stopajOrani.trim()],
  ] as const) {
    if (!raw) {
      errors[field] = `${label} zorunludur.`;
    } else if (!/^\d{1,3}(,\d{1,2})?$/.test(raw) || Number(raw.replace(',', '.')) < 0) {
      errors[field] = `${label} yüzde olarak 0 veya daha büyük bir sayı olmalıdır.`;
    }
  }

  const avans = value.avansMahsubu.trim();
  if (avans && !TUTAR_PATTERN.test(avans)) {
    errors.avansMahsubu = 'Avans mahsubu sayı olmalıdır (ör. 12.500,75).';
  }

  return errors;
}

export function createHakedisRecordId(): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  return uuid ?? `hakedis-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export type HakedisInput = Omit<HakedisRecord, 'id' | 'raporId' | 'kaydedilmeTarihi'>;

export function addHakedis(
  existing: HakedisRecord[],
  input: HakedisInput,
): { records: HakedisRecord[]; record: HakedisRecord } {
  const record: HakedisRecord = {
    ...input,
    id: createHakedisRecordId(),
    raporId: createRaporId(existing),
    kaydedilmeTarihi: new Date().toISOString(),
  };
  return { records: sortHakedis([...existing, record]), record };
}

export function updateHakedis(
  existing: HakedisRecord[],
  id: string,
  input: HakedisInput,
): { records: HakedisRecord[]; record: HakedisRecord } | null {
  const current = existing.find((record) => record.id === id);
  if (!current) {
    return null;
  }
  const updated: HakedisRecord = { ...current, ...input };
  return {
    records: sortHakedis(existing.map((record) => (record.id === id ? updated : record))),
    record: updated,
  };
}

export function deleteHakedis(
  existing: HakedisRecord[],
  id: string,
): { records: HakedisRecord[]; changed: boolean } {
  if (!existing.some((record) => record.id === id)) {
    return { records: existing, changed: false };
  }
  return { records: existing.filter((record) => record.id !== id), changed: true };
}

export function sortHakedis(records: HakedisRecord[]): HakedisRecord[] {
  return [...records].sort((a, b) => {
    const numberA = parseRaporId(a.raporId);
    const numberB = parseRaporId(b.raporId);
    if (numberA !== null && numberB !== null) {
      return numberA - numberB;
    }
    if (numberA !== null) {
      return -1;
    }
    if (numberB !== null) {
      return 1;
    }
    return 0;
  });
}

export function listHakedisForTutanak(
  records: HakedisRecord[],
  recordNumber: string,
  contractId: string,
  belgeId: string,
  tutanakId: string,
): HakedisRecord[] {
  if (!recordNumber || !contractId || !belgeId || !tutanakId) {
    return [];
  }
  return records.filter(
    (record) =>
      record.recordNumber === recordNumber &&
      record.contractId === contractId &&
      record.belgeId === belgeId &&
      record.tutanakId === tutanakId,
  );
}

// "hakediş raporları" tablosuna yazılacak satır; tarih YYYY-AA-GG, tutar 555.555,00.
export function toHakedisSheetRow(record: HakedisRecord): string[] {
  const tutar = (value: string): string => {
    const parsed = parseTutar(value);
    return parsed === null ? value : formatTutar(parsed);
  };
  return [
    record.raporId,
    record.tutanakId,
    record.belgeId,
    record.recordNumber,
    record.contractId,
    record.hakedisNo,
    record.donemBaslangic,
    record.donemBitis,
    tutar(record.buHakedisBedeli),
    tutar(record.oncekiHakedisToplami),
    record.kdvOrani,
    record.stopajOrani,
    tutar(record.avansMahsubu),
    record.raporTarihi,
    record.aciklama,
    record.kaydedilmeTarihi ?? new Date().toISOString(),
  ];
}

// "hakediş raporları" tablosundan okunan satırı kayda çevirir;
// zorunlu alanlar boşsa null döner (satır atlanır).
export function fromHakedisSheetRow(row: string[]): HakedisRecord | null {
  const cells = (row ?? []).map((cell) => (cell ?? '').trim());
  const numbered = parseRaporId(cells[0] ?? '') !== null;
  const [
    raporId,
    tutanakId,
    belgeId,
    recordNumber,
    contractId,
    hakedisNo,
    donemBaslangic,
    donemBitis,
    buHakedisBedeli,
    oncekiHakedisToplami,
    kdvOrani,
    stopajOrani,
    avansMahsubu,
    raporTarihi,
    aciklama,
    kaydedilmeTarihi,
  ] = numbered ? cells : ['', ...cells];

  if (!tutanakId || !belgeId || !recordNumber || !contractId || !raporTarihi) {
    return null;
  }
  if (!DATE_PATTERN.test(raporTarihi)) {
    return null;
  }

  return {
    id: `${tutanakId}|${raporId}|${hakedisNo}|${raporTarihi}`,
    raporId,
    tutanakId,
    belgeId,
    recordNumber,
    contractId,
    hakedisNo: hakedisNo || '',
    donemBaslangic: donemBaslangic || '',
    donemBitis: donemBitis || '',
    buHakedisBedeli: buHakedisBedeli || '',
    oncekiHakedisToplami: oncekiHakedisToplami || '',
    kdvOrani: kdvOrani || '',
    stopajOrani: stopajOrani || '',
    avansMahsubu: avansMahsubu || '',
    raporTarihi,
    aciklama: aciklama || '',
    ...(kaydedilmeTarihi ? { kaydedilmeTarihi } : {}),
  };
}

export function loadHakedis(rows: string[][]): HakedisRecord[] {
  return rows
    .map((row) => fromHakedisSheetRow(row))
    .filter((record): record is HakedisRecord => record !== null);
}

// Hakediş hesap kalemleri: tutarlar iki ondalık basamakla yuvarlanır.
export interface HakedisHesap {
  buHakedisBedeli: number;
  oncekiHakedisToplami: number;
  kumulatifIsBedeli: number;
  kdvOrani: number;
  kdvTutari: number;
  kdvDahilBedel: number;
  stopajOrani: number;
  stopajTutari: number;
  damgaVergisi: number;
  avansMahsubu: number;
  netOdenecek: number;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function computeHakedis(record: HakedisRecord): HakedisHesap {
  const buHakedisBedeli = parseTutar(record.buHakedisBedeli) ?? 0;
  const oncekiHakedisToplami = parseTutar(record.oncekiHakedisToplami) ?? 0;
  const kdvOrani = Number(record.kdvOrani.replace(',', '.')) || 0;
  const stopajOrani = Number(record.stopajOrani.replace(',', '.')) || 0;
  const avansMahsubu = parseTutar(record.avansMahsubu) ?? 0;

  const kdvTutari = round2((buHakedisBedeli * kdvOrani) / 100);
  const kdvDahilBedel = round2(buHakedisBedeli + kdvTutari);
  const stopajTutari = round2((buHakedisBedeli * stopajOrani) / 100);
  const damgaVergisi = round2((kdvDahilBedel * DAMGA_VERGISI_ORANI) / 100);
  const netOdenecek = round2(kdvDahilBedel - stopajTutari - damgaVergisi - avansMahsubu);

  return {
    buHakedisBedeli,
    oncekiHakedisToplami,
    kumulatifIsBedeli: round2(buHakedisBedeli + oncekiHakedisToplami),
    kdvOrani,
    kdvTutari,
    kdvDahilBedel,
    stopajOrani,
    stopajTutari,
    damgaVergisi,
    avansMahsubu,
    netOdenecek,
  };
}

export function hakedisTarih(value: string): string {
  return value.trim() ? formatTarih(value) : '…………………………';
}

export function hakedisTutar(value: number): string {
  return formatTutar(value);
}