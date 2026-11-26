import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/auth.service';
import { ErrorLogger } from '../../../core/error-logger';
import {
  GoogleDriveService,
  HIKTB_SHEET_NAME,
  toDriveErrorMessage,
} from '../../../core/google-drive.service';
import { SeoService } from '../../../core/seo.service';
import { DocumentsService } from '../documents/documents.service';
import { DocumentRecord } from '../documents/document-record';
import { ContractRecord } from '../contracts/contract-record';
import { formatTarih, formatTutar, parseTutar } from '../../../core/format';
import {
  HIKTB_SHEET_HEADERS,
  HiktbRecord,
  addHiktb,
  deleteHiktb,
  listHiktbForContract,
  loadHiktb,
  sortHiktb,
  toHiktbSheetRow,
  validateHiktbInput,
} from './hiktb-record';

type ModalMode = 'closed' | 'form' | 'delete';

@Component({
  selector: 'app-hiktb',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './hiktb.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './hiktb.component.css',
})
export class HiktbComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly seoService = inject(SeoService);
  private readonly logger = inject(ErrorLogger);
  private readonly documentsService = inject(DocumentsService);
  private readonly drive = inject(GoogleDriveService);

  readonly user = this.authService.user;
  readonly records = this.documentsService.records;

  private readonly allBelgeler = signal<HiktbRecord[]>([]);
  private readonly loading = signal(false);
  private readonly autoLoaded = signal(false);

  readonly modal = signal<ModalMode>('closed');
  readonly selectedId = signal<string | null>(null);
  readonly formErrors = signal<Record<string, string>>({});
  readonly saveMessage = signal('');
  readonly saveError = signal('');

  readonly form = this.formBuilder.nonNullable.group({
    yukleniciAdi: ['', [Validators.required, Validators.maxLength(200)]],
    sozlesmeTarihi: ['', Validators.required],
    sozlesmeBedeli: ['', Validators.required],
    isinSuresi: ['', [Validators.required, Validators.pattern(/^\d{1,4}$/)]],
    sozlesmeBitisTarihi: ['', Validators.required],
    sureUzatlari: [''],
    uzatimliBitisTarihi: [''],
    isinBitirildigiTarih: ['', Validators.required],
    onIncelemeTarihi: ['', Validators.required],
    talepTarihi: [''],
    talimatVeren: [''],
    gununTarihi: [''],
    gorevliBilgileri: ['', Validators.required],
    gorevUnvanlari: ['', Validators.required],
  });

  readonly recordNumber = computed(
    () => this.route.snapshot.paramMap.get('recordNumber') ?? '',
  );

  readonly contractId = computed(() => this.route.snapshot.paramMap.get('contractId') ?? '');

  readonly record = computed<DocumentRecord | null>(
    () =>
      this.documentsService
        .records()
        .find((record) => record.recordNumber === this.recordNumber()) ?? null,
  );

  readonly contract = computed<ContractRecord | null>(() => {
    const contract = this.route.snapshot.data['contract'] as ContractRecord | undefined;
    return contract ?? null;
  });

  readonly belgeler = computed(() =>
    listHiktbForContract(this.allBelgeler(), this.recordNumber(), this.contractId()),
  );

  constructor() {
    this.seoService.setPage({
      title: 'Hizmet İşleri Kabul Teklif Belgesi | Tahakkuk',
      description:
        'Hizmet işleri kabul teklif belgesini (KİK056.0/H) sözleşme kaydına bağlı olarak düzenleyin; belge Google Drive\'daki "hizmet işleri kabul teklif belgeleri" tablosuna kaydedilir.',
      keywords:
        'hizmet işleri kabul teklif belgesi, KİK056.0/H, kabul teklif, sözleşme, google drive',
      path: '/modules/hiktb',
    });

    // Belge listesi Drive'dan yalnızca sözleşme doğrulaması tamamlandıktan sonra okunur;
    // doğrulama hatasında (yanlış sözleşme ya da mal/yapım işi) yükleme yapılmaz.
    effect(() => {
      const contract = this.contract();
      const linked = this.drive.isLinked() && this.drive.hasSessionToken();
      if (this.autoLoaded() || this.loading() || !linked || !contract) {
        return;
      }
      this.autoLoaded.set(true);
      void this.loadFromDrive();
    });
  }

  openNewBelge(): void {
    const contract = this.contract();
    if (!contract) {
      return;
    }
    this.form.reset({
      yukleniciAdi: contract.firmaAdi,
      sozlesmeTarihi: contract.sozlesmeTarihi,
      sozlesmeBedeli: contract.tutar,
      isinSuresi: '',
      sozlesmeBitisTarihi: '',
      sureUzatlari: '',
      uzatimliBitisTarihi: '',
      isinBitirildigiTarih: '',
      onIncelemeTarihi: '',
      talepTarihi: '',
      talimatVeren: '',
      gununTarihi: '',
      gorevliBilgileri: '',
      gorevUnvanlari: '',
    });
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
    const errors = validateHiktbInput(raw);
    this.formErrors.set(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const contract = this.contract();
    if (!contract) {
      this.saveError.set('Belge açmak için geçerli bir sözleşme seçin.');
      return;
    }

    const created = addHiktb(this.allBelgeler(), {
      recordNumber: contract.recordNumber,
      contractId: contract.contractId,
      isinAdi: this.record()?.isinAdi ?? '',
      yukleniciAdi: raw.yukleniciAdi.trim(),
      sozlesmeTarihi: raw.sozlesmeTarihi,
      sozlesmeBedeli: raw.sozlesmeBedeli.trim(),
      isinSuresi: raw.isinSuresi.trim(),
      sozlesmeBitisTarihi: raw.sozlesmeBitisTarihi,
      sureUzatlari: raw.sureUzatlari.trim(),
      uzatimliBitisTarihi: raw.uzatimliBitisTarihi,
      isinBitirildigiTarih: raw.isinBitirildigiTarih,
      onIncelemeTarihi: raw.onIncelemeTarihi,
      talepTarihi: raw.talepTarihi,
      talimatVeren: raw.talimatVeren.trim(),
      gununTarihi: raw.gununTarihi,
      gorevliBilgileri: raw.gorevliBilgileri.trim(),
      gorevUnvanlari: raw.gorevUnvanlari.trim(),
    });
    this.allBelgeler.set(created.records);
    this.modal.set('closed');
    this.saveError.set('');
    this.saveMessage.set('Belge eklendi.');
    void this.mirrorToDrive();
  }

  confirmDelete(): void {
    const id = this.selectedId();
    if (!id) {
      return;
    }
    const updated = deleteHiktb(this.allBelgeler(), id);
    if (updated.changed) {
      this.allBelgeler.set(updated.records);
      this.saveMessage.set('Belge silindi.');
      void this.mirrorToDrive();
    }
    this.closeModal();
  }

  async loadFromDrive(): Promise<void> {
    this.saveMessage.set('');
    this.saveError.set('');
    this.loading.set(true);

    try {
      if (!this.drive.isLinked()) {
        await this.drive.connect();
        if (!this.drive.isLinked()) {
          return;
        }
        this.autoLoaded.set(true);
      }
      const rows = await this.drive.loadSheetRows(HIKTB_SHEET_NAME, [...HIKTB_SHEET_HEADERS]);
      this.allBelgeler.set(sortHiktb(loadHiktb(rows)));
      this.saveMessage.set('Drive\'daki "hizmet işleri kabul teklif belgeleri" tablosu yüklendi.');
    } catch (error) {
      this.logger.error('Drive\'dan belge yükleme başarısız', error);
      this.saveError.set(toDriveErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  private async mirrorToDrive(): Promise<void> {
    try {
      await this.drive.writeSheet(
        HIKTB_SHEET_NAME,
        [...HIKTB_SHEET_HEADERS],
        this.allBelgeler().map((record) => toHiktbSheetRow(record)),
      );
      this.saveError.set('');
    } catch (error) {
      this.logger.error('Drive "hizmet işleri kabul teklif belgeleri" tablosuna yazma başarısız', error);
      this.saveError.set(toDriveErrorMessage(error));
    }
  }

  formatTutarLabel(value: string): string {
    const parsed = parseTutar(value);
    return parsed === null ? value : formatTutar(parsed);
  }

  tarih = formatTarih;
}
