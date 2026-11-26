import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { startWith } from 'rxjs';
import { AuthService } from '../../../core/auth.service';
import { SeoService } from '../../../core/seo.service';
import { formatTutar, parseTutar } from '../../../core/format';

const STAMP_TAX_RATE = 9.48 / 1000;

type AmountField = 'amountExcludingVat' | 'vatAmount' | 'withholdingDeduction';

@Component({
  selector: 'app-stamp-tax',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './stamp-tax.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './stamp-tax.component.css',
})
export class StampTaxComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly seoService = inject(SeoService);

  readonly user = this.authService.user;
  readonly stampTaxRate = STAMP_TAX_RATE;

  constructor() {
    this.seoService.setPage({
      title: 'Damga Vergisi Hesaplama | Tahakkuk',
      description:
        'KDV hariç fatura bedeli üzerinden 9,48/1000 oranında damga vergisi kesintisi hesaplayın; KDV dahil fatura bedeli, tevkifat kesintisi ve ödenecek tutarı anında görün.',
      keywords:
        'damga vergisi hesaplama, damga vergisi kesintisi, KDV hariç fatura bedeli, tevkifat kesintisi, ödenecek tutar',
      path: '/modules/damga-vergisi-modulu',
    });
  }

  // Inputlar boş açılır; kullanıcı 555.555,00 biçiminde Türkçe tutar yazar.
  readonly form = this.formBuilder.nonNullable.group({
    amountExcludingVat: ['', [Validators.required, tutarValidator]],
    vatAmount: ['', [Validators.required, tutarValidator]],
    withholdingDeduction: ['', [Validators.required, tutarValidator]],
  });

  // Hatalı veya yarım yazımda da sonucun titrememesi için son geçerli tutarlar. Düz sınıf
  // alanı olarak tutulur: computed içinden sinyal yazmak yasaktır ve effect ile sinyal
  // okuyup yazmak sonsuz güncelleme döngüsüne girer.
  private readonly lastValid: Record<AmountField, number> = {
    amountExcludingVat: 0,
    vatAmount: 0,
    withholdingDeduction: 0,
  };

  private readonly formValue = toSignal(
    this.form.valueChanges.pipe(startWith(this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  readonly amountExcludingVat = computed(
    () => this.validAmount('amountExcludingVat'),
  );
  readonly vatAmount = computed(() => this.validAmount('vatAmount'));
  readonly withholdingDeduction = computed(() => this.validAmount('withholdingDeduction'));
  readonly amountIncludingVat = computed(() => this.amountExcludingVat() + this.vatAmount());
  readonly stampTaxDeduction = computed(() =>
    this.roundCurrency(this.amountExcludingVat() * STAMP_TAX_RATE),
  );
  readonly payableAmount = computed(() =>
    this.roundCurrency(
      this.amountIncludingVat() - this.stampTaxDeduction() - this.withholdingDeduction(),
    ),
  );

  readonly amountExcludingVatError = computed(
    () => this.tutarError('amountExcludingVat'),
  );
  readonly vatAmountError = computed(() => this.tutarError('vatAmount'));
  readonly withholdingDeductionError = computed(
    () => this.tutarError('withholdingDeduction'),
  );

  reset(): void {
    this.form.reset({ amountExcludingVat: '', vatAmount: '', withholdingDeduction: '' });
  }

  // Girdi 555.555,00 biçiminde de yazılsa 555555.00 biçiminde de yazılsa kabul edilir.
  formatCurrency(value: number): string {
    return formatTutar(value);
  }

  // Son geçerli tutar düz sınıf alanında; computed yalnızca okur (reaktif bağımlılık
  // yok, yalnızca formValue değiştiğinde yeniden hesaplanır).
  private validAmount(field: AmountField): number {
    const raw = (this.formValue()[field] ?? '').toString().trim();
    if (!raw) {
      this.lastValid[field] = 0;
      return 0;
    }
    const parsed = parseTutar(raw);
    if (parsed !== null) {
      this.lastValid[field] = parsed;
      return parsed;
    }
    return this.lastValid[field];
  }

  private tutarError(field: AmountField): string {
    const control = this.form.controls[field];
    if (!control.touched || control.valid) {
      return '';
    }
    const raw = (control.value ?? '').toString().trim();
    if (!raw) {
      return 'Sıfırdan büyük bir tutar girin (ör. 555.555,00).';
    }
    return parseTutar(raw) === null
      ? 'Tutarı 555.555,00 biçiminde girin.'
      : 'Sıfırdan büyük bir tutar girin (ör. 555.555,00).';
  }

  private roundCurrency(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }
}

// Boş veya ayrıştırılamayan tutar geçersizdir; 0 geçerlidir (KDV/tevkifat için).
function tutarValidator(control: { value: string | null }): { tutar?: string } | null {
  const raw = (control.value ?? '').toString().trim();
  if (!raw) {
    return { tutar: 'Zorunlu alan' };
  }
  return parseTutar(raw) === null ? { tutar: 'Biçim hatalı' } : null;
}
