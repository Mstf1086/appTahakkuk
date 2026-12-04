// Hizmet İşleri Kabul Tutanağı (KİK057.0/H) veri modeli.
// Tutanak bir kabul teklif belgesine (HİKTB) bağlıdır; belgedeki iş/sözleşme alanları
// teklif belgesinden öndoldurulur. Veritabanındaki "hizmet işleri kabul tutanakları"
// tablosuna yazılır.

import { formatTarih, formatTutar, parseTutar, TUTAR_PATTERN } from '../../../core/format';

export const TUTANAK_SHEET_NAME = 'hizmet işleri kabul tutanakları';

export const TUTANAK_SHEET_HEADERS = [
  'BELGE ID',
  'BELGE ID (Teklif Belgesi)',
  'DOSYA ID',
  'SÖZLEŞME ID',
  'İşin adı',
  'Yüklenicinin adı/ticari unvanı',
  'Sözleşme tarihi',
  'Sözleşme bedeli',
  'Sözleşmeye göre işin süresi (takvim günü)',
  'Sözleşmeye göre işin bitirilmesi gereken tarih',
  'Varsa süre uzatımları',
  'Süre uzatımı dahil işin bitirilmesi gereken tarih',
  'İşin bitirildiği tarih',
  'Sözleşme karşı tarafı',
  'Makam oluru tarihi',
  'Komisyon başkanı',
  'Komisyon üyesi 1',
  'Komisyon üyesi 2',
  'Komisyon üyesi 3',
  'Muayene yeri',
  'Muayene başlangıç tarihi',
  'Muayene bitiş tarihi',
  'ANCAK notu',
  'İtibari bitiş tarihi',
  'Onay makamı',
  'Nüsha sayısı',
  'Tutanak tarihi',
  'Komisyon görüşleri',
  'Kaydedilme Tarihi',
] as const;

export interface TutanakRecord {
  id: string;
  tutanakId: string;
  belgeId: string;
  recordNumber: string;
  contractId: string;
  isinAdi: string;
  yukleniciAdi: string;
  sozlesmeTarihi: string;
  sozlesmeBedeli: string;
  isinSuresi: string;
  sozlesmeBitisTarihi: string;
  sureUzatlari: string;
  uzatimliBitisTarihi: string;
  isinBitirildigiTarih: string;
  sozlesmeKarsiTarafi: string;
  makamOluruTarihi: string;
  baskan: string;
  uye1: string;
  uye2: string;
  uye3: string;
  muayeneYeri: string;
  muayeneBaslangic: string;
  muayeneBitis: string;
  ancakNotu: string;
  itibariBitisTarihi: string;
  onayMakami: string;
  nushaSayisi: string;
  tutanakTarihi: string;
  komisyonGorusleri: string;
  kaydedilmeTarihi?: string;
}

type TutanakField =
  | 'yukleniciAdi'
  | 'sozlesmeTarihi'
  | 'sozlesmeBedeli'
  | 'isinSuresi'
  | 'sozlesmeBitisTarihi'
  | 'isinBitirildigiTarih'
  | 'makamOluruTarihi'
  | 'baskan'
  | 'muayeneBaslangic'
  | 'muayeneBitis'
  | 'itibariBitisTarihi'
  | 'nushaSayisi'
  | 'tutanakTarihi';

type TutanakErrors = Partial<Record<TutanakField, string>>;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TUTANAK_ID_PREFIX = 'HİKTUT-';
const TUTANAK_ID_WIDTH = 6;

export function formatTutanakId(value: number): string {
  return `${TUTANAK_ID_PREFIX}${String(value).padStart(TUTANAK_ID_WIDTH, '0')}`;
}

export function parseTutanakId(value: string): number | null {
  const match = /^HİKTUT-(\d{1,})$/.exec(value.trim());
  return match ? Number(match[1]) : null;
}

export function createTutanakId(existing: TutanakRecord[]): string {
  const max = existing.reduce((acc, record) => {
    const parsed = parseTutanakId(record.tutanakId);
    return parsed !== null && parsed > acc ? parsed : acc;
  }, 0);
  return formatTutanakId(max + 1);
}

function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00`);
  return !Number.isNaN(date.getTime());
}

function validateDate(field: TutanakField, label: string): (value: string) => string | null {
  return (value: string) => {
    const text = value.trim();
    if (!text) {
      return `${label} zorunludur.`;
    }
    if (!DATE_PATTERN.test(text) || !isRealDate(text)) {
      return `${label} geçerli bir tarih olmalıdır (YYYY-AA-GG).`;
    }
    return null;
  };
}

export function validateTutanakInput(value: {
  yukleniciAdi: string;
  sozlesmeTarihi: string;
  sozlesmeBedeli: string;
  isinSuresi: string;
  sozlesmeBitisTarihi: string;
  isinBitirildigiTarih: string;
  makamOluruTarihi: string;
  baskan: string;
  muayeneBaslangic: string;
  muayeneBitis: string;
  itibariBitisTarihi: string;
  nushaSayisi: string;
  tutanakTarihi: string;
}): TutanakErrors {
  const errors: TutanakErrors = {};

  const yukleniciAdi = value.yukleniciAdi.trim();
  if (!yukleniciAdi) {
    errors.yukleniciAdi = 'Yüklenicinin adı/ticari unvanı zorunludur.';
  } else if (yukleniciAdi.length > 200) {
    errors.yukleniciAdi = 'Yüklenici adı en fazla 200 karakter olabilir.';
  }

  const checkDate = validateDate('sozlesmeTarihi', 'Sözleşme tarihi');
  const sozlesmeTarihi = validateDate('sozlesmeTarihi', 'Sözleşme tarihi')(value.sozlesmeTarihi);
  if (sozlesmeTarihi) {
    errors.sozlesmeTarihi = sozlesmeTarihi;
  }

  const sozlesmeBedeli = value.sozlesmeBedeli.trim();
  if (!sozlesmeBedeli) {
    errors.sozlesmeBedeli = 'Sözleşme bedeli zorunludur.';
  } else if (!TUTAR_PATTERN.test(sozlesmeBedeli)) {
    errors.sozlesmeBedeli = 'Sözleşme bedeli sayı olmalıdır (ör. 12.500,75).';
  } else if (parseTutar(sozlesmeBedeli) === null || parseTutar(sozlesmeBedeli) === 0) {
    errors.sozlesmeBedeli = 'Sözleşme bedeli sıfırdan büyük olmalıdır.';
  }

  const isinSuresi = value.isinSuresi.trim();
  if (!isinSuresi) {
    errors.isinSuresi = 'İşin süresi zorunludur.';
  } else if (!/^\d{1,4}$/.test(isinSuresi)) {
    errors.isinSuresi = 'İşin süresi takvim günü olarak sayı olmalıdır.';
  }

  const bitisGereken = validateDate('sozlesmeBitisTarihi', 'İşin bitirilmesi gereken tarih')(
    value.sozlesmeBitisTarihi,
  );
  if (bitisGereken) {
    errors.sozlesmeBitisTarihi = bitisGereken;
  }

  const bitirildigi = validateDate('isinBitirildigiTarih', 'İşin bitirildiği tarihi')(
    value.isinBitirildigiTarih,
  );
  if (bitirildigi) {
    errors.isinBitirildigiTarih = bitirildigi;
  }

  const makamOluru = checkDate(value.makamOluruTarihi.trim());
  if (makamOluru) {
    errors.makamOluruTarihi = makamOluru;
  }

  if (!value.baskan.trim()) {
    errors.baskan = 'Komisyon başkanı zorunludur.';
  }

  const muayeneBaslangic = validateDate('muayeneBaslangic', 'Muayene başlangıç tarihi')(
    value.muayeneBaslangic,
  );
  if (muayeneBaslangic) {
    errors.muayeneBaslangic = muayeneBaslangic;
  }

  const muayeneBitis = validateDate('muayeneBitis', 'Muayene bitiş tarihi')(value.muayeneBitis);
  if (muayeneBitis) {
    errors.muayeneBitis = muayeneBitis;
  }

  const itibariBitis = validateDate('itibariBitisTarihi', 'İtibari bitiş tarihi')(
    value.itibariBitisTarihi,
  );
  if (itibariBitis) {
    errors.itibariBitisTarihi = itibariBitis;
  }

  const nushaSayisi = value.nushaSayisi.trim();
  if (!nushaSayisi) {
    errors.nushaSayisi = 'Nüsha sayısı zorunludur.';
  } else if (!/^\d{1,3}$/.test(nushaSayisi) || Number(nushaSayisi) < 1) {
    errors.nushaSayisi = 'Nüsha sayısı 1 veya daha büyük bir sayı olmalıdır.';
  }

  const tutanakTarihi = checkDate(value.tutanakTarihi.trim());
  if (tutanakTarihi) {
    errors.tutanakTarihi = tutanakTarihi;
  }

  return errors;
}

export function createTutanakRecordId(): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  return uuid ?? `tutanak-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export type TutanakInput = Omit<TutanakRecord, 'id' | 'tutanakId' | 'kaydedilmeTarihi'>;

export function addTutanak(
  existing: TutanakRecord[],
  input: TutanakInput,
): { records: TutanakRecord[]; record: TutanakRecord } {
  const record: TutanakRecord = {
    ...input,
    id: createTutanakRecordId(),
    tutanakId: createTutanakId(existing),
    kaydedilmeTarihi: new Date().toISOString(),
  };
  return { records: sortTutanak([...existing, record]), record };
}

export function updateTutanak(
  existing: TutanakRecord[],
  id: string,
  input: TutanakInput,
): { records: TutanakRecord[]; record: TutanakRecord } | null {
  const current = existing.find((record) => record.id === id);
  if (!current) {
    return null;
  }
  const updated: TutanakRecord = { ...current, ...input };
  return {
    records: sortTutanak(existing.map((record) => (record.id === id ? updated : record))),
    record: updated,
  };
}

export function deleteTutanak(
  existing: TutanakRecord[],
  id: string,
): { records: TutanakRecord[]; changed: boolean } {
  if (!existing.some((record) => record.id === id)) {
    return { records: existing, changed: false };
  }
  return { records: existing.filter((record) => record.id !== id), changed: true };
}

export function sortTutanak(records: TutanakRecord[]): TutanakRecord[] {
  return [...records].sort((a, b) => {
    const numberA = parseTutanakId(a.tutanakId);
    const numberB = parseTutanakId(b.tutanakId);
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

export function listTutanakForBelge(
  records: TutanakRecord[],
  recordNumber: string,
  contractId: string,
  belgeId: string,
): TutanakRecord[] {
  if (!recordNumber || !contractId || !belgeId) {
    return [];
  }
  return records.filter(
    (record) =>
      record.recordNumber === recordNumber &&
      record.contractId === contractId &&
      record.belgeId === belgeId,
  );
}

// "hizmet işleri kabul tutanakları" tablosuna yazılacak satır; tarih YYYY-AA-GG, tutar 555.555,00.
export function toTutanakSheetRow(record: TutanakRecord): string[] {
  const tutar = parseTutar(record.sozlesmeBedeli);
  return [
    record.tutanakId,
    record.belgeId,
    record.recordNumber,
    record.contractId,
    record.isinAdi,
    record.yukleniciAdi,
    record.sozlesmeTarihi,
    tutar === null ? record.sozlesmeBedeli : formatTutar(tutar),
    record.isinSuresi,
    record.sozlesmeBitisTarihi,
    record.sureUzatlari,
    record.uzatimliBitisTarihi,
    record.isinBitirildigiTarih,
    record.sozlesmeKarsiTarafi,
    record.makamOluruTarihi,
    record.baskan,
    record.uye1,
    record.uye2,
    record.uye3,
    record.muayeneYeri,
    record.muayeneBaslangic,
    record.muayeneBitis,
    record.ancakNotu,
    record.itibariBitisTarihi,
    record.onayMakami,
    record.nushaSayisi,
    record.tutanakTarihi,
    record.komisyonGorusleri,
    record.kaydedilmeTarihi ?? new Date().toISOString(),
  ];
}

// "hizmet işleri kabul tutanakları" tablosundan okunan satırı kayda çevirir;
// zorunlu alanlar boşsa null döner (satır atlanır).
export function fromTutanakSheetRow(row: string[]): TutanakRecord | null {
  const cells = (row ?? []).map((cell) => (cell ?? '').trim());
  const numbered = parseTutanakId(cells[0] ?? '') !== null;
  const [
    tutanakId,
    belgeId,
    recordNumber,
    contractId,
    isinAdi,
    yukleniciAdi,
    sozlesmeTarihi,
    sozlesmeBedeli,
    isinSuresi,
    sozlesmeBitisTarihi,
    sureUzatlari,
    uzatimliBitisTarihi,
    isinBitirildigiTarih,
    sozlesmeKarsiTarafi,
    makamOluruTarihi,
    baskan,
    uye1,
    uye2,
    uye3,
    muayeneYeri,
    muayeneBaslangic,
    muayeneBitis,
    ancakNotu,
    itibariBitisTarihi,
    onayMakami,
    nushaSayisi,
    tutanakTarihi,
    komisyonGorusleri,
    kaydedilmeTarihi,
  ] = numbered ? cells : ['', ...cells];

  if (!belgeId || !recordNumber || !contractId || !isinAdi || !yukleniciAdi || !sozlesmeTarihi) {
    return null;
  }
  if (!DATE_PATTERN.test(sozlesmeTarihi)) {
    return null;
  }

  return {
    id: `${recordNumber}|${contractId}|${belgeId}|${tutanakId || yukleniciAdi}|${sozlesmeTarihi}`,
    tutanakId,
    belgeId,
    recordNumber,
    contractId,
    isinAdi,
    yukleniciAdi,
    sozlesmeTarihi,
    sozlesmeBedeli: sozlesmeBedeli || '',
    isinSuresi: isinSuresi || '',
    sozlesmeBitisTarihi: sozlesmeBitisTarihi || '',
    sureUzatlari: sureUzatlari || '',
    uzatimliBitisTarihi: uzatimliBitisTarihi || '',
    isinBitirildigiTarih: isinBitirildigiTarih || '',
    sozlesmeKarsiTarafi: sozlesmeKarsiTarafi || '',
    makamOluruTarihi: makamOluruTarihi || '',
    baskan: baskan || '',
    uye1: uye1 || '',
    uye2: uye2 || '',
    uye3: uye3 || '',
    muayeneYeri: muayeneYeri || '',
    muayeneBaslangic: muayeneBaslangic || '',
    muayeneBitis: muayeneBitis || '',
    ancakNotu: ancakNotu || '',
    itibariBitisTarihi: itibariBitisTarihi || '',
    onayMakami: onayMakami || '',
    nushaSayisi: nushaSayisi || '',
    tutanakTarihi: tutanakTarihi || '',
    komisyonGorusleri: komisyonGorusleri || '',
    ...(kaydedilmeTarihi ? { kaydedilmeTarihi } : {}),
  };
}

export function loadTutanak(rows: string[][]): TutanakRecord[] {
  return rows
    .map((row) => fromTutanakSheetRow(row))
    .filter((record): record is TutanakRecord => record !== null);
}

// Yazdırılan KİK057.0/H belgesinde boş alanlar resmî formdaki gibi noktalı çizgiyle gösterilir.
export const TUTANAK_DOTS = '…………………………';

export function dotsOr(value: string): string {
  return value.trim() || TUTANAK_DOTS;
}

export function tutanakTarih(value: string): string {
  return value.trim() ? formatTarih(value) : TUTANAK_DOTS;
}