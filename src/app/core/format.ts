// Tutar ve tarih biçimlendirme yardımcıları. Tutarlar hiçbir yerde ₺ simgesiyle
// gösterilmez; biçim her zaman 555.555,00 (nokta binlik, virgül ondalık) olur.
// Tarihler kullanıcıya her zaman 31.12.2026 (gg.aa.yyyy) biçiminde gösterilir.

export const TUTAR_PATTERN = /^\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?$|^\d+(?:[.,]\d{1,2})?$/;

// Türkçe tutar girdisini (1.250,75 / 1250.75 / 1 250,75) sayıya çevirir; geçersizse null döner.
export function parseTutar(value: string): number | null {
  const text = value.replace(/\s/g, '');
  if (!text) {
    return null;
  }
  let normalized: string;
  if (text.includes(',')) {
    // Türkçe biçim: nokta binlik ayırıcı, virgül ondalık (1.250,75).
    normalized = text.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(?:\.\d{3})+$/.test(text)) {
    // Yalnız nokta ve üçlü gruplar: binlik ayırıcı (1.250.000).
    normalized = text.replace(/\./g, '');
  } else {
    // Virgülsüz nokta ondalıktır (1250.75).
    normalized = text;
  }
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null;
  }
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

// 555.555,00 biçimi: ₺ simgesi yoktur, iki ondalık basamak garanti edilir.
export function formatTutar(value: number): string {
  return new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

// Tutar girdisini tabloya yazılacak standart biçime çevirir; ayrışamıyorsa olduğu gibi döner.
export function tutarToSheetValue(value: string): string {
  const parsed = parseTutar(value);
  return parsed === null ? value : formatTutar(parsed);
}

// YYYY-AA-GG (veya tarih içeren ISO zaman damgası) girdisini 31.12.2026 biçimine çevirir;
// tanınmayan girdi olduğu gibi döner.
export function formatTarih(value: string): string {
  if (!value) {
    return value;
  }
  // YYYY-AA-GG ya da bununla başlayan ISO zaman damgası (2026-01-15T10:00:00).
  const match = /^(\d{4}-\d{2}-\d{2})(?:T|$)/.exec(value);
  if (!match) {
    return value;
  }
  const [year, month, day] = match[1].split('-');
  return `${day}.${month}.${year}`;
}
