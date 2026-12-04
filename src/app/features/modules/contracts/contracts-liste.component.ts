import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth.service';
import { AppsScriptDbService, toSyncErrorMessage } from '../../../core/apps-script-db.service';
import { ErrorLogger } from '../../../core/error-logger';
import { SeoService } from '../../../core/seo.service';
import { formatTarih, formatTutar, parseTutar } from '../../../core/format';
import { DocumentsService } from '../documents/documents.service';
import { ContractsService } from './contracts.service';
import { ContractRecord } from './contract-record';
import {
  GenericListColumn,
  GenericListRow,
  ListeAramaDurumu,
  filterRows,
  listeArama,
} from '../shared/liste-bilesen-durumu';

const COLUMNS: GenericListColumn[] = [
  { key: 'contractId', label: 'Sözleşme ID' },
  { key: 'recordNumber', label: 'DOSYA ID' },
  { key: 'isinAdi', label: 'İşin adı' },
  { key: 'firmaAdi', label: 'Firma adı' },
  { key: 'vergiNo', label: 'Vergi no' },
  { key: 'tutar', label: 'Sözleşme tutarı' },
  { key: 'sozlesmeTarihi', label: 'Sözleşme tarihi' },
];

// Tüm sözleşmeleri listeler; "Aç" sözleşme modülünü, türü hizmet olan dosya
// kayıtlarının sözleşmelerinde "Belge Aç" HİKTB modülünü açar.
@Component({
  selector: 'app-contracts-liste',
  imports: [RouterLink],
  templateUrl: '../shared/generic-liste.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: '../shared/generic-liste.component.css',
})
export class ContractsListeComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly seoService = inject(SeoService);
  private readonly logger = inject(ErrorLogger);
  private readonly documentsService = inject(DocumentsService);
  readonly db = inject(AppsScriptDbService);
  private readonly contractsService = inject(ContractsService);

  readonly user = this.authService.user;
  readonly title = 'Sözleşmeler';
  readonly columns = COLUMNS;
  readonly currentPath = '/modules/sozlesmeler';

  readonly arama: ListeAramaDurumu = listeArama();

  readonly loading = signal(false);
  readonly loadError = signal('');

  private readonly contracts = signal<ContractRecord[]>([]);
  private readonly isinAdlari = signal<Record<string, string>>({});
  private readonly hizmetKayitlari = signal<Record<string, boolean>>({});

  readonly rows = computed<GenericListRow[]>(() => {
    const titles = this.isinAdlari();
    return this.contracts().map((contract) => ({
      id: contract.id,
      openLabel: hizmetKaydi(this.hizmetKayitlari(), contract.recordNumber) ? 'Belge Aç' : 'Aç',
      cells: COLUMNS.map((column) => {
        switch (column.key) {
          case 'tutar':
            return this.tutarLabel(contract.tutar);
          case 'sozlesmeTarihi':
            return formatTarih(contract.sozlesmeTarihi);
          case 'isinAdi':
            return titles[contract.recordNumber] ?? '';
          default:
            return String(
              (contract as unknown as Record<string, string | undefined>)[column.key] ?? '',
            );
        }
      }),
    }));
  });

  readonly visibleRows = computed(() => filterRows(this.rows(), this.arama.applied()));

  constructor() {
    this.seoService.setPage({
      title: 'Sözleşmeler | Tahakkuk',
      description:
        'Veritabanındaki "sözleşmeler" sayfasındaki tüm sözleşme kayıtlarını arayın ve ilgili modülde açın.',
      keywords: 'sözleşme, listeleme, arama, tahakkuk',
      path: '/modules/sozlesmeler',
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
    const contract = this.contracts().find((item) => item.id === row.id);
    if (!contract) {
      return;
    }
    if (hizmetKaydi(this.hizmetKayitlari(), contract.recordNumber)) {
      void this.router.navigate(['/modules/hiktb', contract.recordNumber, contract.contractId]);
      return;
    }
    void this.router.navigate(['/modules/sozlesme', contract.recordNumber]);
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    this.loadError.set('');
    try {
      const [documents, contracts] = await Promise.all([
        this.documentsService.readAllFromDb(),
        this.contractsService.loadFromDb(),
      ]);

      const titles: Record<string, string> = {};
      const hizmet: Record<string, boolean> = {};
      for (const record of documents) {
        titles[record.recordNumber ?? ''] = record.isinAdi;
        hizmet[record.recordNumber ?? ''] = record.turu === 'hizmet';
      }
      this.isinAdlari.set(titles);
      this.hizmetKayitlari.set(hizmet);
      this.contracts.set(contracts);
    } catch (error) {
      this.logger.error('Sözleşme listesi yüklenemedi', error);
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

function hizmetKaydi(hizmet: Record<string, boolean>, recordNumber: string): boolean {
  return hizmet[recordNumber] === true;
}
