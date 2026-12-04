import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth.service';
import { AppsScriptDbService, toSyncErrorMessage } from '../../../core/apps-script-db.service';
import { ErrorLogger } from '../../../core/error-logger';
import { DOCUMENTS_SHEET_NAME } from '../../../core/sheet-names';
import { SeoService } from '../../../core/seo.service';
import { formatTarih } from '../../../core/format';
import { DocumentsService } from './documents.service';
import { BaglantiKontrolService } from '../baglanti-kontrol.service';
import {
  DOCUMENT_SHEET_HEADERS,
  DOGRUDAN_TEMIN_USULU_OPTIONS,
  DocumentRecord,
  DogrudanTeminUsulu,
  IHALE_USULU_OPTIONS,
  IhaleUsulu,
  TURU_OPTIONS,
  Turu,
  USULU_OPTIONS,
  Usulu,
  fromSheetRow,
  turuLabel,
  usulDetayiLabel,
  usuluLabel,
} from './document-record';

type ModalMode = 'closed' | 'select' | 'form';
type SelectAction = 'edit' | 'delete';

@Component({
  selector: 'app-documents',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './documents.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './documents.component.css',
})
export class DocumentsComponent {
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly seoService = inject(SeoService);
  private readonly logger = inject(ErrorLogger);
  readonly documents = inject(DocumentsService);
  readonly db = inject(AppsScriptDbService);
  private readonly baglanti = inject(BaglantiKontrolService);

  readonly user = this.authService.user;
  readonly records = this.documents.records;
  readonly syncError = this.documents.syncError;

  readonly turuOptions = TURU_OPTIONS;
  readonly usuluOptions = USULU_OPTIONS;
  readonly ihaleUsuluOptions = IHALE_USULU_OPTIONS;
  readonly dogrudanTeminUsuluOptions = DOGRUDAN_TEMIN_USULU_OPTIONS;

  readonly modal = signal<ModalMode>('closed');
  readonly modalAction = signal<SelectAction>('edit');
  readonly selectedId = signal<string | null>(null);
  readonly editingId = signal<string | null>(null);
  readonly formErrors = signal<Record<string, string>>({});
  readonly saveMessage = signal('');
  readonly saveError = signal('');
  // Veritabanından yükleme sürerken kayıt listesinin yerine "Yükleniyor" göstergesi çıkar.
  readonly loading = signal(false);
  private dbLoading = false;
  private dbAutoLoaded = false;

  readonly form = this.formBuilder.nonNullable.group({
    isinAdi: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
    turu: ['', Validators.required],
    usulu: ['', Validators.required],
    ihaleUsulu: [''],
    dogrudanTeminUsulu: [''],
    alimTarihi: ['', Validators.required],
    aciklama: ['', Validators.maxLength(500)],
  });

  readonly modalTitle = computed(() =>
    this.modal() === 'form'
      ? this.editingId()
        ? 'Kaydı düzenle'
        : 'Yeni kayıt'
      : this.modalAction() === 'delete'
        ? 'Silinecek kaydı seçin'
        : 'Düzenlenecek kaydı seçin',
  );

  constructor() {
    this.seoService.setPage({
      title: 'Dosya Modülü | Tahakkuk',
      description:
        'İş kayıtlarını oluşturun, düzenleyin ve silin; kayıtlar veritabanındaki "dosyalar" sayfasına otomatik kaydedilir.',
      keywords: 'dosya modülü, iş kaydı, ihale, doğrudan temin',
      path: '/modules/dosya',
    });

    // Modül açılışında veritabanı yapılandırılmışsa kayıtlar kendiliğinden listeye eklenir.
    effect(() => {
      if (this.dbAutoLoaded || this.dbLoading || !this.db.kimlikHazir()) {
        return;
      }
      this.dbAutoLoaded = true;
      void this.loadFromDb();
    });
  }

  openNewRecord(): void {
    this.form.reset({
      isinAdi: '',
      turu: '',
      usulu: '',
      ihaleUsulu: '',
      dogrudanTeminUsulu: '',
      alimTarihi: '',
      aciklama: '',
    });
    this.editingId.set(null);
    this.formErrors.set({});
    this.modal.set('form');
  }

  openSelectModal(action: SelectAction): void {
    if (this.records().length === 0) {
      this.saveMessage.set('Listelenecek kayıt yok. Önce yeni kayıt ekleyin.');
      return;
    }
    this.modalAction.set(action);
    this.selectedId.set(null);
    this.modal.set('select');
  }

  confirmSelect(): void {
    const id = this.selectedId();
    if (!id) {
      return;
    }

    if (this.modalAction() === 'delete') {
      void this.kayitSil(id);
      return;
    }

    const record = this.documents.find(id);
    if (!record) {
      return;
    }

    this.form.reset({
      isinAdi: record.isinAdi,
      turu: record.turu,
      usulu: record.usulu,
      ihaleUsulu: record.ihaleUsulu ?? '',
      dogrudanTeminUsulu: record.dogrudanTeminUsulu ?? '',
      alimTarihi: record.alimTarihi,
      aciklama: record.aciklama ?? '',
    });
    this.editingId.set(record.id);
    this.formErrors.set({});
    this.modal.set('form');
  }

  // Silme: alt modülde (sözleşme) kayıt varsa engellenir; düzenleme her zaman serbesttir.
  private async kayitSil(id: string): Promise<void> {
    const record = this.documents.find(id);
    if (!record?.recordNumber) {
      this.documents.remove(id);
      this.modal.set('closed');
      this.saveError.set('');
      this.saveMessage.set('Kayıt silindi.');
      return;
    }
    try {
      const engel = await this.baglanti.silmeEngeliDosya(record.recordNumber);
      if (engel) {
        this.modal.set('closed');
        this.saveMessage.set('');
        this.saveError.set(engel);
        return;
      }
    } catch (error) {
      this.logger.error('Bağlı kayıt kontrolü başarısız', error);
    }
    this.documents.remove(id);
    this.modal.set('closed');
    this.saveError.set('');
    this.saveMessage.set('Kayıt silindi.');
  }

  onUsuluChange(value: string): void {
    if (value !== 'ihale') {
      this.form.controls.ihaleUsulu.setValue('');
    }
    if (value !== 'dogrudanTemin') {
      this.form.controls.dogrudanTeminUsulu.setValue('');
    }
  }

  submitForm(): void {
    const raw = this.form.getRawValue();
    const payload: Omit<DocumentRecord, 'id' | 'exportedAt'> = {
      isinAdi: raw.isinAdi.trim(),
      turu: raw.turu as Turu,
      usulu: raw.usulu as Usulu,
      ihaleUsulu: raw.usulu === 'ihale' ? (raw.ihaleUsulu as IhaleUsulu) || undefined : undefined,
      dogrudanTeminUsulu:
        raw.usulu === 'dogrudanTemin'
          ? (raw.dogrudanTeminUsulu as DogrudanTeminUsulu) || undefined
          : undefined,
      alimTarihi: raw.alimTarihi,
      aciklama: raw.aciklama.trim() || undefined,
    };

    const editingId = this.editingId();
    const errors = editingId
      ? this.documents.update({
          ...payload,
          id: editingId,
          exportedAt: this.documents.find(editingId)?.exportedAt,
        })
      : this.documents.add(payload);

    if (Object.keys(errors).length > 0) {
      this.formErrors.set(errors);
      return;
    }

    this.formErrors.set({});
    this.modal.set('closed');
    this.saveError.set('');
    this.saveMessage.set(editingId ? 'Kayıt güncellendi.' : 'Kayıt eklendi.');
  }

  async loadFromDb(): Promise<void> {
    this.saveMessage.set('');
    this.saveError.set('');
    this.loading.set(true);
    this.dbLoading = true;

    try {
      const rows = await this.db.loadSheetRows(DOCUMENTS_SHEET_NAME, [
        ...DOCUMENT_SHEET_HEADERS,
      ]);
      const loaded = rows
        .map((row) => fromSheetRow(row))
        .filter((record): record is DocumentRecord => record !== null);

      if (loaded.length === 0) {
        this.saveMessage.set('Veritabanındaki "dosyalar" sayfasında listelenecek kayıt yok.');
        this.documents.requestMirror();
        return;
      }

      const added = this.documents.mergeLoaded(loaded);
      const skipped = loaded.length - added;
      this.saveMessage.set(
        added === 0
          ? 'Kayıtlar zaten listede; yinelenen satır eklenmedi.'
          : `Veritabanından ${added} kayıt eklendi${skipped > 0 ? `, ${skipped} yinelenen satır atlandı` : ''}.`,
      );
      // Tablo başlıksız/eski biçimdeyse başlık satırı ve sıra numaraları tabloya yazılsın.
      this.documents.requestMirror();
    } catch (error) {
      this.logger.error('Veritabanından kayıt yükleme başarısız', error);
      this.saveError.set(toSyncErrorMessage(error));
    } finally {
      this.dbLoading = false;
      this.loading.set(false);
    }
  }

  // Dosya kaydı için sözleşme modülünü açar; DOSYA ID parametre olarak taşınır.
  openContracts(record: DocumentRecord): void {
    if (!record.recordNumber) {
      this.saveError.set('Bu kaydın DOSYA ID bilgisi yok; sözleşme açılamaz.');
      return;
    }
    void this.router.navigate(['/modules/sozlesme', record.recordNumber]);
  }

  closeModal(): void {
    this.modal.set('closed');
  }

  turuLabel = turuLabel;
  usuluLabel = usuluLabel;
  usulDetayiLabel = usulDetayiLabel;
  tarihLabel = formatTarih;
}
