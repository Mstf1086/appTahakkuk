import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth.service';
import { AppsScriptDbService, toSyncErrorMessage } from '../../../core/apps-script-db.service';
import { ErrorLogger } from '../../../core/error-logger';
import { SeoService } from '../../../core/seo.service';
import { formatTarih, formatTutar, parseTutar } from '../../../core/format';
import { HIKTB_SHEET_NAME } from '../../../core/sheet-names';
import { HIKTB_SHEET_HEADERS, HiktbRecord, loadHiktb, sortHiktb } from './hiktb-record';
import {
  GenericListColumn,
  GenericListRow,
  ListeAramaDurumu,
  filterRows,
  listeArama,
} from '../shared/liste-bilesen-durumu';

const COLUMNS: GenericListColumn[] = [
  { key: 'belgeId', label: 'BELGE ID' },
  { key: 'recordNumber', label: 'DOSYA ID' },
  { key: 'contractId', label: 'SÖZLEŞME ID' },
  { key: 'isinAdi', label: 'İşin adı' },
  { key: 'yukleniciAdi', label: 'Yüklenici' },
  { key: 'sozlesmeBedeli', label: 'Sözleşme bedeli' },
  { key: 'sozlesmeTarihi', label: 'Sözleşme tarihi' },
  { key: 'onIncelemeTarihi', label: 'Ön inceleme tarihi' },
];

// Tüm kabul teklif belgelerini (KİK056.0/H) listeler; "Aç" belge modülünü açar.
@Component({
  selector: 'app-hiktb-liste',
  imports: [RouterLink],
  templateUrl: '../shared/generic-liste.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: '../shared/generic-liste.component.css',
})
export class HiktbListeComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly seoService = inject(SeoService);
  private readonly logger = inject(ErrorLogger);
  readonly db = inject(AppsScriptDbService);

  readonly user = this.authService.user;
  readonly title = 'Hizmet İşleri Kabul Teklif Belgeleri';
  readonly columns = COLUMNS;
  readonly currentPath = '/modules/hiktb-liste';

  readonly arama: ListeAramaDurumu = listeArama();

  readonly loading = signal(false);
  readonly loadError = signal('');

  private readonly belgeler = signal<HiktbRecord[]>([]);

  readonly rows = computed<GenericListRow[]>(() =>
    this.belgeler().map((belge) => ({
      id: belge.id,
      openLabel: 'Aç',
      cells: COLUMNS.map((column) => {
        switch (column.key) {
          case 'sozlesmeBedeli':
            return this.tutarLabel(belge.sozlesmeBedeli);
          case 'sozlesmeTarihi':
          case 'onIncelemeTarihi':
            return formatTarih(belge[column.key]);
          default:
            return belge[column.key as keyof HiktbRecord] as string;
        }
      }),
    })),
  );

  readonly visibleRows = computed(() => filterRows(this.rows(), this.arama.applied()));

  constructor() {
    this.seoService.setPage({
      title: 'Hizmet İşleri Kabul Teklif Belgeleri | Tahakkuk',
      description:
        'Veritabanındaki tüm hizmet işleri kabul teklif belgelerini (KİK056.0/H) arayın ve belge modülünde açın.',
      keywords: 'hizmet işleri kabul teklif belgesi, KİK056.0/H, listeleme, arama',
      path: '/modules/hiktb-liste',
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
    const belge = this.belgeler().find((item) => item.id === row.id);
    if (!belge) {
      return;
    }
    void this.router.navigate(['/modules/hiktb', belge.recordNumber, belge.contractId]);
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    this.loadError.set('');
    try {
      const rows = await this.db.loadSheetRows(HIKTB_SHEET_NAME, [...HIKTB_SHEET_HEADERS]);
      this.belgeler.set(sortHiktb(loadHiktb(rows)));
    } catch (error) {
      this.logger.error('Veritabanından belge listesi yüklenemedi', error);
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
