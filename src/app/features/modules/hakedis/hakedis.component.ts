import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth.service';
import { ErrorLogger } from '../../../core/error-logger';
import { GoogleDriveService, toDriveErrorMessage } from '../../../core/google-drive.service';
import { HIKTB_SHEET_NAME } from '../../../core/google-drive.service';
import { SeoService } from '../../../core/seo.service';
import { DocumentsService } from '../documents/documents.service';
import { DocumentRecord } from '../documents/document-record';
import { ContractRecord } from '../contracts/contract-record';
import { formatTarih, formatTutar, parseTutar } from '../../../core/format';
import { HIKTB_SHEET_HEADERS, HiktbRecord, loadHiktb, sortHiktb } from '../hiktb/hiktb-record';
import {
  TUTANAK_SHEET_HEADERS,
  TUTANAK_SHEET_NAME,
  TutanakRecord,
  loadTutanak,
  sortTutanak,
} from '../hiktb-tutanak/tutanak-record';
import { HakedisService } from './hakedis.service';
import {
  HakedisInput,
  HakedisRecord,
  addHakedis,
  computeHakedis,
  deleteHakedis,
  listHakedisForTutanak,
  updateHakedis,
  validateHakedisInput,
} from './hakedis-record';

type ModalMode = 'closed' | 'rapor' | 'form' | 'delete';

@Component({
  selector: 'app-hakedis',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './hakedis.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './hakedis.component.css',
})
export class HakedisComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly seoService = inject(SeoService);
  private readonly logger = inject(ErrorLogger);
  private readonly documentsService = inject(DocumentsService);
  private readonly drive = inject(GoogleDriveService);
  private readonly hakedisService = inject(HakedisService);

  readonly user = this.authService.user;

  private readonly allHakedisler = signal<HakedisRecord[]>([]);
  private readonly belgeler = signal<HiktbRecord[]>([]);
  private readonly tutanaklar = signal<TutanakRecord[]>([]);
  private readonly loading = signal(false);
  private readonly autoLoaded = signal(false);

  readonly modal = signal<ModalMode>('closed');
  readonly selectedId = signal<string | null>(null);
  readonly formErrors = signal<Record<string, string>>({});
  readonly saveMessage = signal('');
  readonly saveError = signal('');

  readonly form = this.formBuilder.nonNullable.group({
    hakedisNo: ['', [Validators.required, Validators.pattern(/^\d{1,3}$/)]],
    donemBaslangic: ['', Validators.required],
    donemBitis: ['', Validators.required],
    buHakedisBedeli: ['', Validators.required],
    oncekiHakedisToplami: [''],
    kdvOrani: ['20', Validators.required],
    stopajOrani: ['20', Validators.required],
    avansMahsubu: [''],
    raporTarihi: ['', Validators.required],
    aciklama: [''],
  });

  readonly recordNumber = computed(() => this.route.snapshot.paramMap.get('recordNumber') ?? '');
  readonly contractId = computed(() => this.route.snapshot.paramMap.get('contractId') ?? '');
  readonly belgeId = computed(() => this.route.snapshot.paramMap.get('belgeId') ?? '');
  readonly tutanakId = computed(() => this.route.snapshot.paramMap.get('tutanakId') ?? '');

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

  readonly belge = computed<HiktbRecord | null>(
    () =>
      this.belgeler().find(
        (belge) =>
          belge.recordNumber === this.recordNumber() &&
          belge.contractId === this.contractId() &&
          belge.belgeId === this.belgeId(),
      ) ?? null,
  );

  readonly tutanak = computed<TutanakRecord | null>(
    () =>
      this.tutanaklar().find(
        (tutanak) =>
          tutanak.recordNumber === this.recordNumber() &&
          tutanak.contractId === this.contractId() &&
          tutanak.belgeId === this.belgeId() &&
          tutanak.tutanakId === this.tutanakId(),
      ) ?? null,
  );

  readonly raporlar = computed(() =>
    listHakedisForTutanak(
      this.allHakedisler(),
      this.recordNumber(),
      this.contractId(),
      this.belgeId(),
      this.tutanakId(),
    ),
  );

  // "Rapor göster" ile açılan hakediş; düzenle/sil/yazdır bu kayıt üzerinde çalışır.
  readonly shownRaporId = signal<string | null>(null);

  readonly shownRapor = computed<HakedisRecord | null>(() => {
    const id = this.shownRaporId();
    if (!id) {
      return null;
    }
    return this.raporlar().find((rapor) => rapor.id === id) ?? null;
  });

  readonly modalTitle = computed(() => {
    if (this.modal() === 'delete') {
      return 'Raporu sil';
    }
    if (this.modal() === 'rapor') {
      return 'Raporu görüntüle';
    }
    return this.selectedId() ? 'Raporu düzenle' : 'Yeni hakediş raporu';
  });

  // Aynı tutanağa ait diğer raporların toplamı — yeni raporda önceki hakediş olarak önerilir.
  readonly oncekiHakedisToplami = computed(() =>
    this.raporlar()
      .filter((rapor) => rapor.id !== this.selectedId())
      .reduce((total, rapor) => total + (parseTutar(rapor.buHakedisBedeli) ?? 0), 0),
  );

  constructor() {
    this.seoService.setPage({
      title: 'Hakediş Raporu | Tahakkuk',
      description:
        'Hizmet işleri kabul tutanağına bağlı hakediş raporunu (KİK hakediş düzeni) düzenleyin; kayıt Google Drive\'daki "hakediş raporları" tablosuna işlenir.',
      keywords: 'hakediş raporu, kdv, stopaj, damga vergisi, sözleşme, google drive',
      path: '/modules/hakedis',
    });

    // Rapor listesi ve bağlı tutanak/belge, Drive bağlantısı tamamlandıktan sonra okunur.
    effect(() => {
      const linked = this.drive.isLinked() && this.drive.hasSessionToken();
      if (this.autoLoaded() || this.loading() || !linked) {
        return;
      }
      this.autoLoaded.set(true);
      void this.loadFromDrive();
    });
  }

  openNewRapor(): void {
    const tutanak = this.tutanak();
    if (!tutanak) {
      return;
    }
    this.form.reset({
      hakedisNo: String(this.raporlar().length + 1),
      donemBaslangic: '',
      donemBitis: '',
      buHakedisBedeli: '',
      oncekiHakedisToplami: this.oncekiHakedisToplami() ? formatTutar(this.oncekiHakedisToplami()) : '',
      kdvOrani: '20',
      stopajOrani: '20',
      avansMahsubu: '',
      raporTarihi: tutanak.tutanakTarihi,
      aciklama: '',
    });
    this.selectedId.set(null);
    this.formErrors.set({});
    this.modal.set('form');
  }

  openDeleteModal(): void {
    const rapor = this.shownRapor();
    if (!rapor) {
      return;
    }
    this.selectedId.set(rapor.id);
    this.modal.set('delete');
  }

  showRapor(id: string): void {
    this.shownRaporId.set(id);
    this.modal.set('rapor');
  }

  openEditRapor(): void {
    const rapor = this.shownRapor();
    if (!rapor) {
      return;
    }
    this.form.reset({
      hakedisNo: rapor.hakedisNo,
      donemBaslangic: rapor.donemBaslangic,
      donemBitis: rapor.donemBitis,
      buHakedisBedeli: rapor.buHakedisBedeli,
      oncekiHakedisToplami: rapor.oncekiHakedisToplami,
      kdvOrani: rapor.kdvOrani,
      stopajOrani: rapor.stopajOrani,
      avansMahsubu: rapor.avansMahsubu,
      raporTarihi: rapor.raporTarihi,
      aciklama: rapor.aciklama,
    });
    this.selectedId.set(rapor.id);
    this.formErrors.set({});
    this.modal.set('form');
  }

  printRapor(): void {
    if (!this.shownRapor()) {
      return;
    }
    window.print();
  }

  closeModal(): void {
    this.modal.set('closed');
    this.selectedId.set(null);
  }

  backToTutanak(): void {
    void this.router.navigate([
      '/modules/tutanak',
      this.recordNumber(),
      this.contractId(),
      this.belgeId(),
    ]);
  }

  submitForm(): void {
    const raw = this.form.getRawValue();
    const errors = validateHakedisInput(raw);
    this.formErrors.set(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const tutanak = this.tutanak();
    const belge = this.belge();
    if (!tutanak || !belge) {
      this.saveError.set('Rapor açmak için geçerli bir tutanak ve belge seçin.');
      return;
    }

    const input: HakedisInput = {
      recordNumber: belge.recordNumber,
      contractId: belge.contractId,
      belgeId: belge.belgeId,
      tutanakId: tutanak.tutanakId,
      hakedisNo: raw.hakedisNo.trim(),
      donemBaslangic: raw.donemBaslangic,
      donemBitis: raw.donemBitis,
      buHakedisBedeli: raw.buHakedisBedeli.trim(),
      oncekiHakedisToplami: raw.oncekiHakedisToplami.trim(),
      kdvOrani: raw.kdvOrani.trim(),
      stopajOrani: raw.stopajOrani.trim(),
      avansMahsubu: raw.avansMahsubu.trim(),
      raporTarihi: raw.raporTarihi,
      aciklama: raw.aciklama.trim(),
    };

    const editingId = this.selectedId();
    if (editingId) {
      const updated = updateHakedis(this.allHakedisler(), editingId, input);
      if (!updated) {
        this.saveError.set('Düzenlenmek istenen rapor bulunamadı.');
        return;
      }
      this.allHakedisler.set(updated.records);
      this.modal.set('closed');
      this.saveError.set('');
      this.saveMessage.set('Rapor güncellendi.');
      void this.mirrorToDrive();
      return;
    }

    const created = addHakedis(this.allHakedisler(), input);
    this.allHakedisler.set(created.records);
    this.shownRaporId.set(created.record.id);
    this.modal.set('closed');
    this.saveError.set('');
    this.saveMessage.set('Rapor eklendi.');
    void this.mirrorToDrive();
  }

  confirmDelete(): void {
    const id = this.selectedId();
    if (!id) {
      return;
    }
    const updated = deleteHakedis(this.allHakedisler(), id);
    if (updated.changed) {
      this.allHakedisler.set(updated.records);
      if (this.shownRaporId() === id) {
        this.shownRaporId.set(null);
      }
      this.saveMessage.set('Rapor silindi.');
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
      // Rapor listesi, bağlı tutanak ve teklif belgesi birlikte yüklenir.
      const [belgeRows, tutanakRows, raporRows] = await Promise.all([
        this.drive.loadSheetRows(HIKTB_SHEET_NAME, [...HIKTB_SHEET_HEADERS]).then(
          (rows) => sortHiktb(loadHiktb(rows)),
        ),
        this.drive.loadSheetRows(TUTANAK_SHEET_NAME, [...TUTANAK_SHEET_HEADERS]).then(
          (rows) => sortTutanak(loadTutanak(rows)),
        ),
        this.hakedisService.loadFromDrive(),
      ]);
      this.belgeler.set(belgeRows);
      this.tutanaklar.set(tutanakRows);
      this.allHakedisler.set(raporRows);
      this.saveMessage.set('Drive\'daki "hakediş raporları" tablosu yüklendi.');
    } catch (error) {
      this.logger.error('Drive\'dan hakediş raporu yükleme başarısız', error);
      this.saveError.set(toDriveErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  private async mirrorToDrive(): Promise<void> {
    try {
      await this.hakedisService.mirrorToDrive(this.allHakedisler());
      this.saveError.set('');
    } catch (error) {
      this.logger.error('Drive "hakediş raporları" tablosuna yazma başarısız', error);
      this.saveError.set(toDriveErrorMessage(error));
    }
  }

  formatTutarLabel(value: string): string {
    const parsed = parseTutar(value);
    return parsed === null ? value : formatTutar(parsed);
  }

  tutar = formatTutar;
  tarih = formatTarih;
  hesap(rapor: HakedisRecord) {
    return computeHakedis(rapor);
  }

  orani(value: string): string {
    const parsed = Number(value.replace(',', '.'));
    return Number.isFinite(parsed) ? `${formatTutar(parsed)}%` : value;
  }

  damgaOrani(): string {
    return '0,948%';
  }
}