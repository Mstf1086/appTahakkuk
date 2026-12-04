import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth.service';
import { AppsScriptDbService, toSyncErrorMessage } from '../../../core/apps-script-db.service';
import { ErrorLogger } from '../../../core/error-logger';
import { SeoService } from '../../../core/seo.service';
import { formatTarih } from '../../../core/format';
import { TUTANAK_SHEET_NAME } from '../../../core/sheet-names';
import { TUTANAK_SHEET_HEADERS, TutanakRecord, loadTutanak, sortTutanak } from './tutanak-record';
import {
  GenericListColumn,
  GenericListRow,
  ListeAramaDurumu,
  filterRows,
  listeArama,
} from '../shared/liste-bilesen-durumu';

const COLUMNS: GenericListColumn[] = [
  { key: 'tutanakId', label: 'TUTANAK ID' },
  { key: 'belgeId', label: 'BELGE ID' },
  { key: 'recordNumber', label: 'DOSYA ID' },
  { key: 'contractId', label: 'SÖZLEŞME ID' },
  { key: 'isinAdi', label: 'İşin adı' },
  { key: 'yukleniciAdi', label: 'Yüklenici' },
  { key: 'baskan', label: 'Komisyon başkanı' },
  { key: 'muayeneTarihleri', label: 'Muayene tarihleri' },
];

// Tüm kabul tutanaklarını (KİK057.0/H) listeler; "Aç" tutanak modülünü açar.
@Component({
  selector: 'app-tutanak-liste',
  imports: [RouterLink],
  templateUrl: '../shared/generic-liste.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: '../shared/generic-liste.component.css',
})
export class TutanakListeComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly seoService = inject(SeoService);
  private readonly logger = inject(ErrorLogger);
  readonly db = inject(AppsScriptDbService);

  readonly user = this.authService.user;
  readonly title = 'Hizmet İşleri Kabul Tutanakları';
  readonly columns = COLUMNS;
  readonly currentPath = '/modules/tutanak-liste';

  readonly arama: ListeAramaDurumu = listeArama();

  readonly loading = signal(false);
  readonly loadError = signal('');

  private readonly tutanaklar = signal<TutanakRecord[]>([]);

  readonly rows = computed<GenericListRow[]>(() =>
    this.tutanaklar().map((tutanak) => ({
      id: tutanak.id,
      openLabel: 'Aç',
      cells: COLUMNS.map((column) => {
        if (column.key === 'muayeneTarihleri') {
          return `${formatTarih(tutanak.muayeneBaslangic)} — ${formatTarih(tutanak.muayeneBitis)}`;
        }
        return tutanak[column.key as keyof TutanakRecord] as string;
      }),
    })),
  );

  readonly visibleRows = computed(() => filterRows(this.rows(), this.arama.applied()));

  constructor() {
    this.seoService.setPage({
      title: 'Hizmet İşleri Kabul Tutanakları | Tahakkuk',
      description:
        'Veritabanındaki tüm hizmet işleri kabul tutanaklarını (KİK057.0/H) arayın ve tutanak modülünde açın.',
      keywords: 'hizmet işleri kabul tutanağı, KİK057.0/H, listeleme, arama',
      path: '/modules/tutanak-liste',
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
    const tutanak = this.tutanaklar().find((item) => item.id === row.id);
    if (!tutanak) {
      return;
    }
    void this.router.navigate([
      '/modules/tutanak',
      tutanak.recordNumber,
      tutanak.contractId,
      tutanak.belgeId,
    ]);
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    this.loadError.set('');
    try {
      const rows = await this.db.loadSheetRows(TUTANAK_SHEET_NAME, [...TUTANAK_SHEET_HEADERS]);
      this.tutanaklar.set(sortTutanak(loadTutanak(rows)));
    } catch (error) {
      this.logger.error('Veritabanından tutanak listesi yüklenemedi', error);
      this.loadError.set(toSyncErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}
