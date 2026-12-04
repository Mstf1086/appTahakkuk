import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth.service';
import { AppsScriptDbService, toSyncErrorMessage } from '../../../core/apps-script-db.service';
import { ErrorLogger } from '../../../core/error-logger';
import { SeoService } from '../../../core/seo.service';
import { formatTarih, formatTutar, parseTutar } from '../../../core/format';
import { HAKEDIS_SHEET_NAME } from '../../../core/sheet-names';
import { HAKEDIS_SHEET_HEADERS, HakedisRecord, loadHakedis, sortHakedis } from './hakedis-record';
import {
  GenericListColumn,
  GenericListRow,
  ListeAramaDurumu,
  filterRows,
  listeArama,
} from '../shared/liste-bilesen-durumu';

const COLUMNS: GenericListColumn[] = [
  { key: 'raporId', label: 'HAKEDİŞ ID' },
  { key: 'tutanakId', label: 'TUTANAK ID' },
  { key: 'recordNumber', label: 'DOSYA ID' },
  { key: 'contractId', label: 'SÖZLEŞME ID' },
  { key: 'hakedisNo', label: 'Hakediş no' },
  { key: 'donem', label: 'Dönem' },
  { key: 'buHakedisBedeli', label: 'Bu hakediş bedeli' },
  { key: 'raporTarihi', label: 'Rapor tarihi' },
];

// Tüm hakediş raporlarını listeler; "Aç" hakediş modülünü açar.
@Component({
  selector: 'app-hakedis-liste',
  imports: [RouterLink],
  templateUrl: '../shared/generic-liste.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: '../shared/generic-liste.component.css',
})
export class HakedisListeComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly seoService = inject(SeoService);
  private readonly logger = inject(ErrorLogger);
  readonly db = inject(AppsScriptDbService);

  readonly user = this.authService.user;
  readonly title = 'Hakediş Raporları';
  readonly columns = COLUMNS;
  readonly currentPath = '/modules/hakedis-liste';

  readonly arama: ListeAramaDurumu = listeArama();

  readonly loading = signal(false);
  readonly loadError = signal('');

  private readonly raporlar = signal<HakedisRecord[]>([]);

  readonly rows = computed<GenericListRow[]>(() =>
    this.raporlar().map((rapor) => ({
      id: rapor.id,
      openLabel: 'Aç',
      cells: COLUMNS.map((column) => {
        switch (column.key) {
          case 'donem':
            return `${formatTarih(rapor.donemBaslangic)} — ${formatTarih(rapor.donemBitis)}`;
          case 'buHakedisBedeli':
            return this.tutarLabel(rapor.buHakedisBedeli);
          case 'raporTarihi':
            return formatTarih(rapor.raporTarihi);
          default:
            return rapor[column.key as keyof HakedisRecord] as string;
        }
      }),
    })),
  );

  readonly visibleRows = computed(() => filterRows(this.rows(), this.arama.applied()));

  constructor() {
    this.seoService.setPage({
      title: 'Hakediş Raporları | Tahakkuk',
      description:
        'Veritabanındaki tüm hakediş raporlarını arayın ve hakediş modülünde açın.',
      keywords: 'hakediş raporu, listeleme, arama, tahakkuk',
      path: '/modules/hakedis-liste',
    });

    void this.load();
  }

  ara(): void {
    this.arama.applied.set(this.arama.term());
  }

  temizle(): void {
    this.arama.term.set('');
    this.arama.applied.set('');
  }

  onAramaInput(event: Event): void {
    this.arama.term.set((event.target as HTMLInputElement).value);
  }

  open(row: GenericListRow): void {
    const rapor = this.raporlar().find((item) => item.id === row.id);
    if (!rapor) {
      return;
    }
    void this.router.navigate([
      '/modules/hakedis',
      rapor.recordNumber,
      rapor.contractId,
      rapor.belgeId,
      rapor.tutanakId,
    ]);
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    this.loadError.set('');
    try {
      const rows = await this.db.loadSheetRows(HAKEDIS_SHEET_NAME, [...HAKEDIS_SHEET_HEADERS]);
      this.raporlar.set(sortHakedis(loadHakedis(rows)));
    } catch (error) {
      this.logger.error('Veritabanından hakediş listesi yüklenemedi', error);
      this.loadError.set(toSyncErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  tutarLabel(value: string): string {
    const parsed = parseTutar(value);
    return parsed === null ? value : formatTutar(parsed);
  }
}
