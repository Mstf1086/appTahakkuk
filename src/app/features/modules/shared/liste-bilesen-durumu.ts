import { InputSignal, WritableSignal, signal } from '@angular/core';

export interface GenericListRow {
  id: string;
  cells: string[];
  openLabel: string;
}

export interface GenericListColumn {
  key: string;
  label: string;
}

export interface GenericListState {
  columns: GenericListColumn[];
  rows: GenericListRow[];
}

// "Ara" düğmesine basılınca uygulanan filtre: her satırın tüm hücrelerinde
// büyük/küçük harf duyarsız metin araması yapılır.
export function filterRows(rows: GenericListRow[], term: string): GenericListRow[] {
  const needle = term.trim().toLocaleLowerCase('tr');
  if (!needle) {
    return rows;
  }
  return rows.filter((row) =>
    row.cells.some((cell) => cell.toLocaleLowerCase('tr').includes(needle)),
  );
}

// Liste bileşenlerinde butonla tetiklenen arama için ortak durum.
export interface ListeAramaDurumu {
  term: WritableSignal<string>;
  applied: WritableSignal<string>;
}

export function listeArama(): ListeAramaDurumu {
  return {
    term: signal(''),
    applied: signal(''),
  };
}
