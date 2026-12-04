// Hizmet İşleri Kabul Teklif Belgesi (KİK056.0/H) veri modeli.
// Belge yalnızca "türü: hizmet" olan dosya kayıtlarının sözleşmelerine bağlıdır;
// Veritabanındaki "hizmet işleri kabul teklif belgeleri" sayfasına yazılır.

export interface HiktbRecord {
  id: string;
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
  onIncelemeTarihi: string;
  talepTarihi: string;
  talimatVeren: string;
  gununTarihi: string;
  gorevliBilgileri: string;
  gorevUnvanlari: string;
  kaydedilmeTarihi?: string;
}

type HiktbField =
  | 'yukleniciAdi'
  | 'sozlesmeTarihi'
  | 'sozlesmeBedeli'
  | 'isinSuresi'
  | 'sozlesmeBitisTarihi'
  | 'isinBitirildigiTarih'
  | 'onIncelemeTarihi'
  | 'gorevliBilgileri'
  | 'gorevUnvanlari';

type HiktbErrors = Partial<Record<HiktbField, string>>;

export const HIKTB_SHEET_HEADERS = [
  'BELGE ID',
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
  'Ön inceleme tarihi',
  'Dilekçe tarihi',
  'Talimat veren',
  'Tarih',
  'Görevli veya görevlilerin adı, soyadı ve imzaları',
  'Görev ünvanları',
  'Kaydedilme Tarihi',
] as const;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TUTAR_PATTERN = /^\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?$|^\d+(?:[.,]\d{1,2})?$/;

const BELGE_ID_PREFIX = 'HIKTB-';
const BELGE_ID_WIDTH = 6;

export function formatBelgeId(value: number): string {
  return `${BELGE_ID_PREFIX}${String(value).padStart(BELGE_ID_WIDTH, '0')}`;
}

export function parseBelgeId(value: string): number | null {
  const match = /^HIKTB-(\d{1,})$/.exec(value.trim());
  return match ? Number(match[1]) : null;
}

export function createBelgeId(existing: HiktbRecord[]): string {
  const max = existing.reduce((acc, record) => {
    const parsed = parseBelgeId(record.belgeId);
    return parsed !== null && parsed > acc ? parsed : acc;
  }, 0);
  return formatBelgeId(max + 1);
}

export function parseTutar(value: string): number | null {
  const text = value.replace(/\s/g, '');
  if (!text) {
    return null;
  }
  let normalized: string;
  if (text.includes(',')) {
    normalized = text.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(?:\.\d{3})+$/.test(text)) {
    normalized = text.replace(/\./g, '');
  } else {
    normalized = text;
  }
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null;
  }
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatTutar(value: number): string {
  return new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatTarih(value: string): string {
  if (!DATE_PATTERN.test(value)) {
    return value;
  }
  const [year, month, day] = value.split('-');
  return `${day}.${month}.${year}`;
}

function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00`);
  return !Number.isNaN(date.getTime());
}

export function validateHiktbInput(value: {
  yukleniciAdi: string;
  sozlesmeTarihi: string;
  sozlesmeBedeli: string;
  isinSuresi: string;
  sozlesmeBitisTarihi: string;
  isinBitirildigiTarih: string;
  onIncelemeTarihi: string;
  gorevliBilgileri: string;
  gorevUnvanlari: string;
}): HiktbErrors {
  const errors: HiktbErrors = {};

  const yukleniciAdi = value.yukleniciAdi.trim();
  if (!yukleniciAdi) {
    errors.yukleniciAdi = 'Yüklenicinin adı/ticari unvanı zorunludur.';
  } else if (yukleniciAdi.length > 200) {
    errors.yukleniciAdi = 'Yüklenici adı en fazla 200 karakter olabilir.';
  }

  const sozlesmeTarihi = value.sozlesmeTarihi.trim();
  if (!sozlesmeTarihi) {
    errors.sozlesmeTarihi = 'Sözleşme tarihi zorunludur.';
  } else if (!DATE_PATTERN.test(sozlesmeTarihi) || !isRealDate(sozlesmeTarihi)) {
    errors.sozlesmeTarihi = 'Sözleşme tarihi geçerli bir tarih olmalıdır (YYYY-AA-GG).';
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

  const sozlesmeBitisTarihi = value.sozlesmeBitisTarihi.trim();
  if (!sozlesmeBitisTarihi) {
    errors.sozlesmeBitisTarihi = 'İşin bitirilmesi gereken tarih zorunludur.';
  } else if (!DATE_PATTERN.test(sozlesmeBitisTarihi) || !isRealDate(sozlesmeBitisTarihi)) {
    errors.sozlesmeBitisTarihi = 'Bitirilmesi gereken tarih geçerli bir tarih olmalıdır (YYYY-AA-GG).';
  }

  const isinBitirildigiTarih = value.isinBitirildigiTarih.trim();
  if (!isinBitirildigiTarih) {
    errors.isinBitirildigiTarih = 'İşin bitirildiği tarih zorunludur.';
  } else if (!DATE_PATTERN.test(isinBitirildigiTarih) || !isRealDate(isinBitirildigiTarih)) {
    errors.isinBitirildigiTarih = 'İşin bitirildiği tarih geçerli bir tarih olmalıdır (YYYY-AA-GG).';
  }

  const onIncelemeTarihi = value.onIncelemeTarihi.trim();
  if (!onIncelemeTarihi) {
    errors.onIncelemeTarihi = 'Ön inceleme tarihi zorunludur.';
  } else if (!DATE_PATTERN.test(onIncelemeTarihi) || !isRealDate(onIncelemeTarihi)) {
    errors.onIncelemeTarihi = 'Ön inceleme tarihi geçerli bir tarih olmalıdır (YYYY-AA-GG).';
  }

  if (!value.gorevliBilgileri.trim()) {
    errors.gorevliBilgileri = 'Görevli bilgileri zorunludur.';
  }

  if (!value.gorevUnvanlari.trim()) {
    errors.gorevUnvanlari = 'Görev ünvanları zorunludur.';
  }

  return errors;
}

export function createHiktbRecordId(): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  return uuid ?? `hiktb-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function addHiktb(
  existing: HiktbRecord[],
  input: Omit<HiktbRecord, 'id' | 'belgeId' | 'kaydedilmeTarihi'>,
): { records: HiktbRecord[]; record: HiktbRecord } {
  const record: HiktbRecord = {
    ...input,
    id: createHiktbRecordId(),
    belgeId: createBelgeId(existing),
    kaydedilmeTarihi: new Date().toISOString(),
  };
  return { records: sortHiktb([...existing, record]), record };
}

export function updateHiktb(
  existing: HiktbRecord[],
  id: string,
  input: Omit<HiktbRecord, 'id' | 'belgeId' | 'kaydedilmeTarihi'>,
): { records: HiktbRecord[]; record: HiktbRecord } | null {
  const current = existing.find((record) => record.id === id);
  if (!current) {
    return null;
  }
  const updated: HiktbRecord = { ...current, ...input };
  return { records: sortHiktb(existing.map((record) => (record.id === id ? updated : record))), record: updated };
}

export function deleteHiktb(
  existing: HiktbRecord[],
  id: string,
): { records: HiktbRecord[]; changed: boolean } {
  if (!existing.some((record) => record.id === id)) {
    return { records: existing, changed: false };
  }
  return { records: existing.filter((record) => record.id !== id), changed: true };
}

export function sortHiktb(records: HiktbRecord[]): HiktbRecord[] {
  return [...records].sort((a, b) => {
    const numberA = parseBelgeId(a.belgeId);
    const numberB = parseBelgeId(b.belgeId);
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

export function listHiktbForContract(
  records: HiktbRecord[],
  recordNumber: string,
  contractId: string,
): HiktbRecord[] {
  if (!recordNumber || !contractId) {
    return [];
  }
  return records.filter(
    (record) => record.recordNumber === recordNumber && record.contractId === contractId,
  );
}

export function toHiktbSheetRow(record: HiktbRecord): string[] {
  return [
    record.belgeId,
    record.recordNumber,
    record.contractId,
    record.isinAdi,
    record.yukleniciAdi,
    record.sozlesmeTarihi,
    formatTutar(parseTutar(record.sozlesmeBedeli) ?? 0),
    record.isinSuresi,
    record.sozlesmeBitisTarihi,
    record.sureUzatlari,
    record.uzatimliBitisTarihi,
    record.isinBitirildigiTarih,
    record.onIncelemeTarihi,
    record.talepTarihi,
    record.talimatVeren,
    record.gununTarihi,
    record.gorevliBilgileri,
    record.gorevUnvanlari,
    record.kaydedilmeTarihi ?? new Date().toISOString(),
  ];
}

// "hizmet işleri kabul teklif belgeleri" tablosundan okunan satırı kayda çevirir;
// zorunlu alanlar boşsa null döner (satır atlanır).
export function fromHiktbSheetRow(row: string[]): HiktbRecord | null {
  const cells = row.map((cell) => (cell ?? '').trim());
  const numbered = parseBelgeId(cells[0] ?? '') !== null;
  const [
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
    onIncelemeTarihi,
    talepTarihi,
    talimatVeren,
    gununTarihi,
    gorevliBilgileri,
    gorevUnvanlari,
    kaydedilmeTarihi,
  ] = numbered ? cells : ['', ...cells];

  if (!recordNumber || !contractId || !isinAdi || !yukleniciAdi || !sozlesmeTarihi) {
    return null;
  }
  if (!DATE_PATTERN.test(sozlesmeTarihi)) {
    return null;
  }

  return {
    id: `${recordNumber}|${contractId}|${belgeId || yukleniciAdi}|${sozlesmeTarihi}`,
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
    onIncelemeTarihi: onIncelemeTarihi || '',
    talepTarihi: talepTarihi || '',
    talimatVeren: talimatVeren || '',
    gununTarihi: gununTarihi || '',
    gorevliBilgileri: gorevliBilgileri || '',
    gorevUnvanlari: gorevUnvanlari || '',
    ...(kaydedilmeTarihi ? { kaydedilmeTarihi } : {}),
  };
}

export function loadHiktb(rows: string[][]): HiktbRecord[] {
  return rows
    .map((row) => fromHiktbSheetRow(row))
    .filter((record): record is HiktbRecord => record !== null);
}
