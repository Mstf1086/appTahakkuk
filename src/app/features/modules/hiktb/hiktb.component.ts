import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/auth.service';
import { ErrorLogger } from '../../../core/error-logger';
import { AppsScriptDbService, toSyncErrorMessage } from '../../../core/apps-script-db.service';
import { HIKTB_SHEET_NAME } from '../../../core/sheet-names';
import { SeoService } from '../../../core/seo.service';
import { DocumentsService } from '../documents/documents.service';
import { DocumentRecord } from '../documents/document-record';
import { ContractRecord } from '../contracts/contract-record';
import { BaglantiKontrolService } from '../baglanti-kontrol.service';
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
  updateHiktb,
  validateHiktbInput,
} from './hiktb-record';

type ModalMode = 'closed' | 'belge' | 'form' | 'delete';

@Component({
  selector: 'app-hiktb',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './hiktb.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './hiktb.component.css',
})
export class HiktbComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly seoService = inject(SeoService);
  private readonly logger = inject(ErrorLogger);
  private readonly documentsService = inject(DocumentsService);
  private readonly baglanti = inject(BaglantiKontrolService);
  readonly db = inject(AppsScriptDbService);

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

  // "Belge göster" ile açılan belge; düzenle/sil/yazdır bu belge üzerinde çalışır.
  readonly shownBelgeId = signal<string | null>(null);

  readonly shownBelge = computed<HiktbRecord | null>(() => {
    const id = this.shownBelgeId();
    if (!id) {
      return null;
    }
    return this.belgeler().find((belge) => belge.id === id) ?? null;
  });

  readonly modalTitle = computed(() => {
    if (this.modal() === 'delete') {
      return 'Belgeyi sil';
    }
    if (this.modal() === 'belge') {
      return 'Belgeyi görüntüle';
    }
    return this.selectedId() ? 'Belgeyi düzenle' : 'Yeni belge';
  });

  constructor() {
    this.seoService.setPage({
      title: 'Hizmet İşleri Kabul Teklif Belgesi | Tahakkuk',
      description:
        'Hizmet işleri kabul teklif belgesini (KİK056.0/H) sözleşme kaydına bağlı olarak düzenleyin; belge veritabanındaki "hizmet işleri kabul teklif belgeleri" sayfasına kaydedilir.',
      keywords:
        'hizmet işleri kabul teklif belgesi, KİK056.0/H, kabul teklif, sözleşme',
      path: '/modules/hiktb',
    });

    // Belge listesi veritabanından yalnızca sözleşme doğrulaması tamamlandıktan sonra okunur;
    // doğrulama hatasında (yanlış sözleşme ya da mal/yapım işi) yükleme yapılmaz.
    effect(() => {
      const contract = this.contract();
      if (this.autoLoaded() || this.loading() || !this.db.kimlikHazir() || !contract) {
        return;
      }
      this.autoLoaded.set(true);
      void this.loadFromDb();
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

  openDeleteModal(): void {
    const belge = this.shownBelge();
    if (!belge) {
      return;
    }
    this.selectedId.set(belge.id);
    this.modal.set('delete');
  }

  showBelge(id: string): void {
    this.shownBelgeId.set(id);
    this.modal.set('belge');
  }

  // Belgeye bağlı kabul tutanağını açar; tutanaklar ayrı modülde yönetilir.
  openTutanak(belge: HiktbRecord): void {
    void this.router.navigate([
      '/modules/tutanak',
      belge.recordNumber,
      belge.contractId,
      belge.belgeId,
    ]);
  }

  openEditBelge(): void {
    const belge = this.shownBelge();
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
      onIncelemeTarihi: belge.onIncelemeTarihi,
      talepTarihi: belge.talepTarihi,
      talimatVeren: belge.talimatVeren,
      gununTarihi: belge.gununTarihi,
      gorevliBilgileri: belge.gorevliBilgileri,
      gorevUnvanlari: belge.gorevUnvanlari,
    });
    this.selectedId.set(belge.id);
    this.formErrors.set({});
    this.modal.set('form');
  }

  printBelge(): void {
    if (!this.shownBelge()) {
      return;
    }
    window.print();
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

    const input = {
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
    };

    const editingId = this.selectedId();
    if (editingId) {
      const updated = updateHiktb(this.allBelgeler(), editingId, input);
      if (!updated) {
        this.saveError.set('Düzenlenmek istenen belge bulunamadı.');
        return;
      }
      this.allBelgeler.set(updated.records);
      this.modal.set('closed');
      this.saveError.set('');
      this.saveMessage.set('Belge güncellendi.');
      void this.mirrorToDb();
      return;
    }

    const created = addHiktb(this.allBelgeler(), input);
    this.allBelgeler.set(created.records);
    this.shownBelgeId.set(created.record.id);
    this.modal.set('closed');
    this.saveError.set('');
    this.saveMessage.set('Belge eklendi.');
    void this.mirrorToDb();
  }

  // Silme: alt modülde (tutanak) kayıt varsa engellenir.
  async confirmDelete(): Promise<void> {
    const id = this.selectedId();
    if (!id) {
      return;
    }
    const silinen = this.allBelgeler().find((belge) => belge.belgeId === id);
    if (silinen) {
      try {
        const engel = await this.baglanti.silmeEngeliBelge(
          silinen.recordNumber,
          silinen.contractId,
          silinen.belgeId,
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
    const updated = deleteHiktb(this.allBelgeler(), id);
    if (updated.changed) {
      this.allBelgeler.set(updated.records);
      if (this.shownBelgeId() === id) {
        this.shownBelgeId.set(null);
      }
      this.saveMessage.set('Belge silindi.');
      void this.mirrorToDb();
    }
    this.closeModal();
  }

  async loadFromDb(): Promise<void> {
    this.saveMessage.set('');
    this.saveError.set('');
    this.loading.set(true);

    try {
      const rows = await this.db.loadSheetRows(HIKTB_SHEET_NAME, [...HIKTB_SHEET_HEADERS]);
      this.allBelgeler.set(sortHiktb(loadHiktb(rows)));
      this.saveMessage.set('Veritabanındaki "hizmet işleri kabul teklif belgeleri" sayfası yüklendi.');
    } catch (error) {
      this.logger.error('Veritabanından belge yükleme başarısız', error);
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
        HIKTB_SHEET_NAME,
        [...HIKTB_SHEET_HEADERS],
        this.allBelgeler().map((record) => toHiktbSheetRow(record)),
      );
      this.saveError.set('');
    } catch (error) {
      this.logger.error('Veritabanı "hizmet işleri kabul teklif belgeleri" sayfasına yazma başarısız', error);
      this.saveError.set(toSyncErrorMessage(error));
    }
  }

  formatTutarLabel(value: string): string {
    const parsed = parseTutar(value);
    return parsed === null ? value : formatTutar(parsed);
  }

  tarih = formatTarih;

  // Resmî formun bildirim cümlesindeki boşlukları andıran noktalı çizgi.
  private readonly dots = '…………………………';

  tarihOrDots(value: string): string {
    return value ? this.tarih(value) : this.dots;
  }

  // KİK056.0/H formundaki bildirim cümlesi; boş alanlar noktalı çizgiyle gösterilir.
  belgeMetni(belge: HiktbRecord): string {
    return `${belge.isinAdi} işinin bitirildiğine ilişkin yüklenici ${this.isimEki(
      belge.yukleniciAdi,
    )} verdiği ${this.tarihOrDots(belge.talepTarihi)} tarihli dilekçe üzerine ${this.isimEki(
      belge.talimatVeren,
    )} talimatı ile, yukarıda yazılı işin ön incelemesi ${this.tarihOrDots(
      belge.onIncelemeTarihi,
    )} tarihinde tarafımızdan/tarafımdan yapılmış, işin sözleşmesine uygun olarak tamamlandığı/tamamlanmadığı ve kabule hazır olduğu/olmadığı tespit edilmiştir.`;
  }

  // Cümle içinde adın sonuna Türkçe eki (-ın/-in, sesliyle bitiyorsa -n ekli) uygular.
  private isimEki(value: string): string {
    const text = value.trim();
    if (!text) {
      return this.dots;
    }
    const vowelFinal = /[aeıioöuü]$/i.test(text);
    return `${text}${vowelFinal ? 'n' : ''}${this.backOrFront(text)}`;
  }

  private backOrFront(value: string): string {
    const vowels = value.match(/[aeıioöuü]/gi) ?? [];
    const last = vowels.at(-1)?.toLocaleLowerCase('tr') ?? '';
    return last === 'a' || last === 'ı' || last === 'o' || last === 'u' ? 'ın' : 'in';
  }
}
