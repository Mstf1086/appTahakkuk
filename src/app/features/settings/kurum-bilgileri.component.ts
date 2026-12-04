import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ErrorLogger } from '../../core/error-logger';
import { KimlikService } from '../../core/kimlik.service';
import { SeoService } from '../../core/seo.service';
import {
  KURUM_FIELDS,
  KurumErrors,
  KurumField,
  emptyKurum,
  validateKurumInput,
} from './kurum-record';
import { KurumService } from './kurum.service';

@Component({
  selector: 'app-kurum-bilgileri',
  imports: [ReactiveFormsModule],
  templateUrl: './kurum-bilgileri.component.html',
  styleUrl: './kurum-bilgileri.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KurumBilgileriComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly kurumService = inject(KurumService);
  private readonly kimlik = inject(KimlikService);
  private readonly logger = inject(ErrorLogger);
  private readonly seoService = inject(SeoService);

  readonly kurumId = this.kimlik.organizationId;
  readonly rol = this.kimlik.role;

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly formErrors = signal<KurumErrors>({});
  readonly saveMessage = signal('');
  readonly saveError = signal('');

  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    taxNo: ['', [Validators.maxLength(11)]],
    address: ['', [Validators.maxLength(250)]],
    city: ['', [Validators.maxLength(60)]],
    district: ['', [Validators.maxLength(60)]],
    phone: ['', [Validators.maxLength(30)]],
    email: ['', [Validators.maxLength(120)]],
    authorizedPerson: ['', [Validators.maxLength(120)]],
  });

  constructor() {
    this.seoService.setPage({
      title: 'Kurum Bilgileri | Tahakkuk',
      description:
        'Tahakkuk ayarlarında kurum bilgileri: kurum adı, vergi no, adres ve iletişim bilgilerini görüntüleyin ve güncelleyin.',
      path: '/modules/ayarlar/kurum-bilgileri',
    });
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const kurum = await this.kurumService.yukle(this.kurumId());
      this.form.patchValue({
        name: kurum.name,
        taxNo: kurum.taxNo,
        address: kurum.address,
        city: kurum.city,
        district: kurum.district,
        phone: kurum.phone,
        email: kurum.email,
        authorizedPerson: kurum.authorizedPerson,
      });
      this.saveError.set('');
    } catch (error) {
      this.logger.error('Kurum bilgileri yüklenemedi', error);
      this.saveError.set('Kurum bilgileri yüklenemedi. Lütfen daha sonra tekrar deneyin.');
    } finally {
      this.loading.set(false);
    }
  }

  // Yalnızca kurum admini veya site admini kendi kurumunu düzenler.
  get duzenlenebilir(): boolean {
    const rol = this.rol();
    return rol === 'siteAdmin' || rol === 'orgAdmin';
  }

  async save(): Promise<void> {
    if (this.saving()) {
      return;
    }
    const raw = this.form.getRawValue();
    const name = raw.name.trim();
    const taxNo = raw.taxNo.trim();
    const email = raw.email.trim();
    const errors = validateKurumInput({ name, taxNo, email });
    this.formErrors.set(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    this.saving.set(true);
    this.saveMessage.set('');
    this.saveError.set('');
    try {
      await this.kurumService.kaydet({
        ...emptyKurum(),
        organizationId: this.kimlik.organizationId(),
        ...raw,
        name,
        taxNo,
        address: raw.address.trim(),
        city: raw.city.trim(),
        district: raw.district.trim(),
        phone: raw.phone.trim(),
        email,
        authorizedPerson: raw.authorizedPerson.trim(),
      });
      this.saveMessage.set('Kurum bilgileri kaydedildi.');
    } catch (error) {
      this.logger.error('Kurum bilgileri kaydedilemedi', error);
      this.saveError.set('Kurum bilgileri kaydedilemedi. Lütfen tekrar deneyin.');
    } finally {
      this.saving.set(false);
    }
  }

  fieldLabel(field: KurumField): string {
    return KURUM_FIELDS[field];
  }
}