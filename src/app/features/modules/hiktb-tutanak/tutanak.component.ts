import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth.service';
import { ErrorLogger } from '../../../core/error-logger';
import { AppsScriptDbService, toSyncErrorMessage } from '../../../core/apps-script-db.service';
import { HIKTB_SHEET_NAME } from '../../../core/sheet-names';
import { SeoService } from '../../../core/seo.service';
import { DocumentsService } from '../documents/documents.service';
import { DocumentRecord } from '../documents/document-record';
import { ContractRecord } from '../contracts/contract-record';
import { formatTarih, formatTutar, parseTutar } from '../../../core/format';
import { HIKTB_SHEET_HEADERS, HiktbRecord, loadHiktb, sortHiktb } from '../hiktb/hiktb-record';
import { TutanakService } from './tutanak.service';
import { BaglantiKontrolService } from '../baglanti-kontrol.service';
import {
  TutanakInput,
  TutanakRecord,
  addTutanak,
  deleteTutanak,
  listTutanakForBelge,
  updateTutanak,
  validateTutanakInput,
} from './tutanak-record';

type ModalMode = 'closed' | 'tutanak' | 'form' | 'delete';

@Component({
  selector: 'app-tutanak',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './tutanak.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './tutanak.component.css',
})
export class TutanakComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly seoService = inject(SeoService);
  private readonly logger = inject(ErrorLogger);
  private readonly documentsService = inject(DocumentsService);
  readonly db = inject(AppsScriptDbService);
  private readonly tutanakService = inject(TutanakService);
  private readonly baglanti = inject(BaglantiKontrolService);

  readonly user = this.authService.user;

  private readonly allTutanaklar = signal<TutanakRecord[]>([]);
  private readonly belgeler = signal<HiktbRecord[]>([]);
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
    sozlesmeKarsiTarafi: [''],
    makamOluruTarihi: ['', Validators.required],
    baskan: ['', Validators.required],
    uye1: [''],
    uye2: [''],
    uye3: [''],
    muayeneYeri: [''],
    muayeneBaslangic: ['', Validators.required],
    muayeneBitis: ['', Validators.required],
    ancakNotu: [''],
    itibariBitisTarihi: ['', Validators.required],
    onayMakami: [''],
    nushaSayisi: ['', [Validators.required, Validators.pattern(/^\d{1,3}$/)]],
    tutanakTarihi: ['', Validators.required],
    komisyonGorusleri: [''],
  });

  readonly recordNumber = computed(
    () => this.route.snapshot.paramMap.get('recordNumber') ?? '',
  );

  readonly contractId = computed(() => this.route.snapshot.paramMap.get('contractId') ?? '');

  readonly belgeId = computed(() => this.route.snapshot.paramMap.get('belgeId') ?? '');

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

  // Tutanağın bağlı olduğu kabul teklif belgesi; adres geçersizse null kalır.
  readonly belge = computed<HiktbRecord | null>(
    () =>
      this.belgeler().find(
        (belge) =>
          belge.recordNumber === this.recordNumber() &&
          belge.contractId === this.contractId() &&
          belge.belgeId === this.belgeId(),
      ) ?? null,
  );

  readonly tutanaklar = computed(() =>
    listTutanakForBelge(
      this.allTutanaklar(),
      this.recordNumber(),
      this.contractId(),
      this.belgeId(),
    ),
  );

  // "Tutanak göster" ile açılan tutanak; düzenle/sil/yazdır bu kayıt üzerinde çalışır.
  readonly shownTutanakId = signal<string | null>(null);

  readonly shownTutanak = computed<TutanakRecord | null>(() => {
    const id = this.shownTutanakId();
    if (!id) {
      return null;
    }
    return this.tutanaklar().find((tutanak) => tutanak.id === id) ?? null;
  });

  readonly modalTitle = computed(() => {
    if (this.modal() === 'delete') {
      return 'Tutanağı sil';
    }
    if (this.modal() === 'tutanak') {
      return 'Tutanağı görüntüle';
    }
    return this.selectedId() ? 'Tutanağı düzenle' : 'Yeni tutanak';
  });

  constructor() {
    this.seoService.setPage({
      title: 'Hizmet İşleri Kabul Tutanağı | Tahakkuk',
      description:
        'Hizmet işleri kabul tutanağını (KİK057.0/H) bir kabul teklif belgesine bağlı olarak düzenleyin; kayıt veritabanındaki "hizmet işleri kabul tutanakları" sayfasına işlenir.',
      keywords:
        'hizmet işleri kabul tutanağı, KİK057.0/H, muayene ve kabul komisyonu, sözleşme',
      path: '/modules/tutanak',
    });

    // Tutanak listesi ve bağlı teklif belgesi, veritabanı yapılandırılmışken okunur.
    effect(() => {
      if (this.autoLoaded() || this.loading() || !this.db.kimlikHazir()) {
        return;
      }
      this.autoLoaded.set(true);
      void this.loadFromDb();
    });
  }

  openNewTutanak(): void {
    const belge = this.belge();
    if (!belge) {
      return;
    }
    this.form.reset({
      yukleniciAdi: belge.yukleniciAdi,
      sozlesmeTarihi: belge.sozlesmeTarihi,
      sozlesmeBedeli: belge.sozlesmeBedeli,
      isinSuresi: belge.isinSuresi,
      sozlesmeBitisTarihi: belge.sozlesmeBitisTarihi,
      sureUzatlari: belge.sureUzatlari,
      uzatimliBitisTarihi: belge.uzatimliBitisTarihi,
      isinBitirildigiTarih: belge.isinBitirildigiTarih,
      sozlesmeKarsiTarafi: '',
      makamOluruTarihi: '',
      baskan: '',
      uye1: '',
      uye2: '',
      uye3: '',
      muayeneYeri: '',
      muayeneBaslangic: '',
      muayeneBitis: '',
      ancakNotu: '',
      itibariBitisTarihi: belge.isinBitirildigiTarih,
      onayMakami: '',
      nushaSayisi: '',
      tutanakTarihi: '',
      komisyonGorusleri: '',
    });
    this.selectedId.set(null);
    this.formErrors.set({});
    this.modal.set('form');
  }

  openDeleteModal(): void {
    const tutanak = this.shownTutanak();
    if (!tutanak) {
      return;
    }
    this.selectedId.set(tutanak.id);
    this.modal.set('delete');
  }

  showTutanak(id: string): void {
    this.shownTutanakId.set(id);
    this.modal.set('tutanak');
  }

  openEditTutanak(): void {
    const tutanak = this.shownTutanak();
    if (!tutanak) {
      return;
    }
    this.form.reset({
      yukleniciAdi: tutanak.yukleniciAdi,
      sozlesmeTarihi: tutanak.sozlesmeTarihi,
      sozlesmeBedeli: tutanak.sozlesmeBedeli,
      isinSuresi: tutanak.isinSuresi,
      sozlesmeBitisTarihi: tutanak.sozlesmeBitisTarihi,
      sureUzatlari: tutanak.sureUzatlari,
      uzatimliBitisTarihi: tutanak.uzatimliBitisTarihi,
      isinBitirildigiTarih: tutanak.isinBitirildigiTarih,
      sozlesmeKarsiTarafi: tutanak.sozlesmeKarsiTarafi,
      makamOluruTarihi: tutanak.makamOluruTarihi,
      baskan: tutanak.baskan,
      uye1: tutanak.uye1,
      uye2: tutanak.uye2,
      uye3: tutanak.uye3,
      muayeneYeri: tutanak.muayeneYeri,
      muayeneBaslangic: tutanak.muayeneBaslangic,
      muayeneBitis: tutanak.muayeneBitis,
      ancakNotu: tutanak.ancakNotu,
      itibariBitisTarihi: tutanak.itibariBitisTarihi,
      onayMakami: tutanak.onayMakami,
      nushaSayisi: tutanak.nushaSayisi,
      tutanakTarihi: tutanak.tutanakTarihi,
      komisyonGorusleri: tutanak.komisyonGorusleri,
    });
    this.selectedId.set(tutanak.id);
    this.formErrors.set({});
    this.modal.set('form');
  }

  printTutanak(): void {
    if (!this.shownTutanak()) {
      return;
    }
    window.print();
  }

  closeModal(): void {
    this.modal.set('closed');
    this.selectedId.set(null);
  }

  backToBelge(): void {
    void this.router.navigate([
      '/modules/hiktb',
      this.recordNumber(),
      this.contractId(),
    ]);
  }

  // Tutanağa bağlı hakediş raporunu açar; raporlar ayrı modülde yönetilir.
  openHakedis(tutanak: TutanakRecord): void {
    void this.router.navigate([
      '/modules/hakedis',
      tutanak.recordNumber,
      tutanak.contractId,
      tutanak.belgeId,
      tutanak.tutanakId,
    ]);
  }

  submitForm(): void {
    const raw = this.form.getRawValue();
    const errors = validateTutanakInput(raw);
    this.formErrors.set(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const belge = this.belge();
    if (!belge) {
      this.saveError.set('Tutanak açmak için geçerli bir kabul teklif belgesi seçin.');
      return;
    }

    const input: TutanakInput = {
      recordNumber: belge.recordNumber,
      contractId: belge.contractId,
      belgeId: belge.belgeId,
      isinAdi: belge.isinAdi,
      yukleniciAdi: raw.yukleniciAdi.trim(),
      sozlesmeTarihi: raw.sozlesmeTarihi,
      sozlesmeBedeli: raw.sozlesmeBedeli.trim(),
      isinSuresi: raw.isinSuresi.trim(),
      sozlesmeBitisTarihi: raw.sozlesmeBitisTarihi,
      sureUzatlari: raw.sureUzatlari.trim(),
      uzatimliBitisTarihi: raw.uzatimliBitisTarihi,
      isinBitirildigiTarih: raw.isinBitirildigiTarih,
      sozlesmeKarsiTarafi: raw.sozlesmeKarsiTarafi.trim(),
      makamOluruTarihi: raw.makamOluruTarihi,
      baskan: raw.baskan.trim(),
      uye1: raw.uye1.trim(),
      uye2: raw.uye2.trim(),
      uye3: raw.uye3.trim(),
      muayeneYeri: raw.muayeneYeri.trim(),
      muayeneBaslangic: raw.muayeneBaslangic,
      muayeneBitis: raw.muayeneBitis,
      ancakNotu: raw.ancakNotu.trim(),
      itibariBitisTarihi: raw.itibariBitisTarihi,
      onayMakami: raw.onayMakami.trim(),
      nushaSayisi: raw.nushaSayisi.trim(),
      tutanakTarihi: raw.tutanakTarihi,
      komisyonGorusleri: raw.komisyonGorusleri.trim(),
    };

    const editingId = this.selectedId();
    if (editingId) {
      const updated = updateTutanak(this.allTutanaklar(), editingId, input);
      if (!updated) {
        this.saveError.set('Düzenlenmek istenen tutanak bulunamadı.');
        return;
      }
      this.allTutanaklar.set(updated.records);
      this.modal.set('closed');
      this.saveError.set('');
      this.saveMessage.set('Tutanak güncellendi.');
      void this.mirrorToDb();
      return;
    }

    const created = addTutanak(this.allTutanaklar(), input);
    this.allTutanaklar.set(created.records);
    this.shownTutanakId.set(created.record.id);
    this.modal.set('closed');
    this.saveError.set('');
    this.saveMessage.set('Tutanak eklendi.');
    void this.mirrorToDb();
  }

  // Silme: alt modülde (hakediş) kayıt varsa engellenir.
  async confirmDelete(): Promise<void> {
    const id = this.selectedId();
    if (!id) {
      return;
    }
    const silinen = this.allTutanaklar().find((tutanak) => tutanak.tutanakId === id);
    if (silinen) {
      try {
        const engel = await this.baglanti.silmeEngeliTutanak(
          silinen.recordNumber,
          silinen.contractId,
          silinen.belgeId,
          silinen.tutanakId,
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
    const updated = deleteTutanak(this.allTutanaklar(), id);
    if (updated.changed) {
      this.allTutanaklar.set(updated.records);
      if (this.shownTutanakId() === id) {
        this.shownTutanakId.set(null);
      }
      this.saveMessage.set('Tutanak silindi.');
      void this.mirrorToDb();
    }
    this.closeModal();
  }

  async loadFromDb(): Promise<void> {
    this.saveMessage.set('');
    this.saveError.set('');
    this.loading.set(true);

    try {
      // Tutanak listesi ile bağlı kabul teklif belgesi birlikte yüklenir.
      const [belgeRows, tutanakRows] = await Promise.all([
        this.db.loadSheetRows(HIKTB_SHEET_NAME, [...HIKTB_SHEET_HEADERS]),
        this.tutanakService.loadFromDb(),
      ]);
      this.belgeler.set(sortHiktb(loadHiktb(belgeRows)));
      this.allTutanaklar.set(tutanakRows);
      this.saveMessage.set('Veritabanındaki "hizmet işleri kabul tutanakları" sayfası yüklendi.');
    } catch (error) {
      this.logger.error('Veritabanından tutanak yükleme başarısız', error);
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
      await this.tutanakService.mirrorToDb(this.allTutanaklar());
      this.saveError.set('');
    } catch (error) {
      this.logger.error('Veritabanı "hizmet işleri kabul tutanakları" sayfasına yazma başarısız', error);
      this.saveError.set(toSyncErrorMessage(error));
    }
  }

  formatTutarLabel(value: string): string {
    const parsed = parseTutar(value);
    return parsed === null ? value : formatTutar(parsed);
  }

  tarih = formatTarih;

  // KİK057.0/H metinlerindeki boş alanlar resmî formdaki gibi noktalı çizgiyle gösterilir.
  dotsOr(value: string): string {
    return value.trim() || '…………………………';
  }

  dateOrDots(value: string): string {
    return value.trim() ? this.tarih(value) : '…………………………';
  }

  // Komisyon üyeleri resmî formda alt alta listelenir; boş üyeler satır oluşturmaz.
  uyelerMetni(tutanak: TutanakRecord): string {
    return [tutanak.uye1, tutanak.uye2, tutanak.uye3]
      .map((uye) => uye.trim())
      .filter((uye) => uye.length > 0)
      .join('\n');
  }
}