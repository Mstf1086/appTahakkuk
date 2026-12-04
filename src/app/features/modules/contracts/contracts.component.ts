import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/auth.service';
import { AppsScriptDbService, toSyncErrorMessage } from '../../../core/apps-script-db.service';
import { ErrorLogger } from '../../../core/error-logger';
import { CONTRACTS_SHEET_NAME } from '../../../core/sheet-names';
import { SeoService } from '../../../core/seo.service';
import { formatTarih, formatTutar, parseTutar } from '../../../core/format';
import { DocumentsService } from '../documents/documents.service';
import { DocumentRecord } from '../documents/document-record';
import { ContractsService } from './contracts.service';
import { BaglantiKontrolService } from '../baglanti-kontrol.service';
import {
  CONTRACT_SHEET_HEADERS,
  ContractRecord,
  addContract,
  deleteContract,
  listContractsForRecord,
  loadContracts,
  sortContracts,
  toContractSheetRow,
  validateContractInput,
} from './contract-record';

type ModalMode = 'closed' | 'form' | 'delete';

@Component({
  selector: 'app-contracts',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './contracts.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './contracts.component.css',
})
export class ContractsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly seoService = inject(SeoService);
  private readonly logger = inject(ErrorLogger);
  private readonly documentsService = inject(DocumentsService);
  readonly db = inject(AppsScriptDbService);
  private readonly contractsService = inject(ContractsService);
  private readonly baglanti = inject(BaglantiKontrolService);

  readonly user = this.authService.user;
  readonly records = this.documentsService.records;

  readonly loading = signal(false);
  private readonly autoLoaded = signal(false);

  readonly modal = signal<ModalMode>('closed');
  readonly selectedId = signal<string | null>(null);
  readonly formErrors = signal<Record<string, string>>({});
  readonly saveMessage = signal('');
  readonly saveError = signal('');

  private readonly allContracts = this.contractsService.contracts;

  readonly form = this.formBuilder.nonNullable.group({
    firmaAdi: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
    vergiNo: ['', [Validators.required, Validators.pattern(/^\d{10,11}$/)]],
    tutar: ['', [Validators.required, Validators.pattern(/^\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?$|^\d+(?:[.,]\d{1,2})?$/)]],
    sozlesmeTarihi: ['', Validators.required],
  });

  // Adresten gelen DOSYA ID parametresi; dosya kaydı listeden bulunur.
  readonly recordNumber = computed(
    () => this.route.snapshot.paramMap.get('recordNumber') ?? '',
  );

  readonly record = computed<DocumentRecord | null>(
    () =>
      this.documentsService
        .records()
        .find((record) => record.recordNumber === this.recordNumber()) ?? null,
  );

  readonly contracts = computed(() =>
    listContractsForRecord(this.allContracts(), this.recordNumber()),
  );

  constructor() {
    this.seoService.setPage({
      title: 'Sözleşme Modülü | Tahakkuk',
      description:
        'Dosya kayıtlarına bağlı sözleşmeleri yönetin; firma adı, vergi no, sözleşme tutarı ve tarihi veritabanındaki "sözleşmeler" sayfasına kaydedilir.',
      keywords: 'sözleşme modülü, dosya kaydı, sözleşme, vergi no',
      path: '/modules/sozlesme',
    });

    // Kayıt listesi gelmeden sözleşmeler yüklenemez; dosya kaydı göründüğünde ve veritabanı
    // yapılandırılmışsa tablo okunur.
    effect(() => {
      const record = this.record();
      if (this.autoLoaded() || this.loading() || !this.db.kimlikHazir() || !record) {
        return;
      }
      this.autoLoaded.set(true);
      void this.loadFromDb();
    });
  }

  openNewContract(): void {
    this.form.reset({ firmaAdi: '', vergiNo: '', tutar: '', sozlesmeTarihi: '' });
    this.selectedId.set(null);
    this.formErrors.set({});
    this.modal.set('form');
  }

  openDeleteModal(id: string): void {
    this.selectedId.set(id);
    this.modal.set('delete');
  }

  closeModal(): void {
    this.modal.set('closed');
    this.selectedId.set(null);
  }

  submitForm(): void {
    const raw = this.form.getRawValue();
    const errors = validateContractInput(raw);
    this.formErrors.set(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const number = this.recordNumber();
    if (!number) {
      this.saveError.set('Sözleşme açmak için bir dosya kaydı seçin.');
      return;
    }

    const created = addContract(this.allContracts(), {
      recordNumber: number,
      firmaAdi: raw.firmaAdi.trim(),
      vergiNo: raw.vergiNo.trim(),
      tutar: raw.tutar.trim(),
      sozlesmeTarihi: raw.sozlesmeTarihi,
    });
    this.contractsService.set(created.contracts);
    this.modal.set('closed');
    this.saveError.set('');
    this.saveMessage.set('Sözleşme eklendi.');
    void this.mirrorToDb();
  }

  // Silme: alt modülde (HİKTB) kayıt varsa engellenir.
  async confirmDelete(): Promise<void> {
    const id = this.selectedId();
    if (!id) {
      return;
    }
    const silinen = this.allContracts().find((contract) => contract.contractId === id);
    if (silinen) {
      try {
        const engel = await this.baglanti.silmeEngeliSozlesme(
          silinen.recordNumber,
          silinen.contractId,
        );
        if (engel) {
          this.saveMessage.set('');
          this.saveError.set(engel);
          this.closeModal();
          return;
        }
      } catch (error) {
        this.logger.error('Bağlı kayıt kontrolü başarısız', error);
      }
    }
    const updated = deleteContract(this.allContracts(), id);
    if (updated.changed) {
      this.contractsService.set(updated.contracts);
      this.saveMessage.set('Sözleşme silindi.');
      void this.mirrorToDb();
    }
    this.closeModal();
  }

  async loadFromDb(): Promise<void> {
    this.saveMessage.set('');
    this.saveError.set('');
    this.loading.set(true);

    try {
      const rows = await this.db.loadSheetRows(CONTRACTS_SHEET_NAME, [
        ...CONTRACT_SHEET_HEADERS,
      ]);
      this.contractsService.set(sortContracts(loadContracts(rows)));
      this.saveMessage.set('Veritabanındaki "sözleşmeler" sayfası yüklendi.');
    } catch (error) {
      this.logger.error('Veritabanından sözleşme yükleme başarısız', error);
      this.saveError.set(toSyncErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  private async mirrorToDb(): Promise<void> {
    if (!this.db.kimlikHazir()) {
      return;
    }
    try {
      await this.db.writeSheet(
        CONTRACTS_SHEET_NAME,
        [...CONTRACT_SHEET_HEADERS],
        this.allContracts().map((contract) => toContractSheetRow(contract)),
      );
      this.saveError.set('');
    } catch (error) {
      this.logger.error('Veritabanı "sözleşmeler" sayfasına yazma başarısız', error);
      this.saveError.set(toSyncErrorMessage(error));
    }
  }

  // Sözleşme için HİKTB modülünü açar; yalnızca türü "hizmet" olan dosya kayıtlarında
  // gösterilir ve guard tarafında da doğrulanır.
  openHiktb(contract: ContractRecord): void {
    void this.router.navigate([
      '/modules/hiktb',
      contract.recordNumber,
      contract.contractId,
    ]);
  }

  tutarLabel(value: string): string {
    const parsed = parseTutar(value);
    return parsed === null ? value : formatTutar(parsed);
  }

  tarih = formatTarih;
}