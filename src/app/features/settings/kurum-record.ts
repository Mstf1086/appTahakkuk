export interface KurumBilgileri {
  organizationId: string;
  name: string;
  taxNo: string;
  address: string;
  city: string;
  district: string;
  phone: string;
  email: string;
  authorizedPerson: string;
  adminUid: string;
  updatedAt?: string | null;
}

export type KurumField = 'name' | 'taxNo' | 'email';
export type KurumErrors = Partial<Record<KurumField, string>>;

export const KURUM_FIELDS: Record<KurumField, string> = {
  name: 'Kurum adı',
  taxNo: 'Vergi no',
  email: 'E-posta',
};

const VERGI_NO_PATTERN = /^\d{10,11}$/;
const EPOSTA_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emptyKurum(): KurumBilgileri {
  return {
    organizationId: '',
    name: '',
    taxNo: '',
    address: '',
    city: '',
    district: '',
    phone: '',
    email: '',
    authorizedPerson: '',
    adminUid: '',
    updatedAt: null,
  };
}

export function validateKurumInput(raw: Record<KurumField, string>): KurumErrors {
  const errors: KurumErrors = {};
  if (!raw.name.trim()) {
    errors.name = 'Kurum adı zorunludur.';
  }
  const taxNo = raw.taxNo.trim();
  if (taxNo && !VERGI_NO_PATTERN.test(taxNo)) {
    errors.taxNo = 'Vergi no 10-11 haneli olmalıdır.';
  }
  const email = raw.email.trim();
  if (email && !EPOSTA_PATTERN.test(email)) {
    errors.email = 'Geçerli bir e-posta adresi girin.';
  }
  return errors;
}

function toText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function toKurum(data: Record<string, unknown>, organizationId: string): KurumBilgileri {
  return {
    organizationId,
    name: toText(data['name']),
    taxNo: toText(data['taxNo']),
    address: toText(data['address']),
    city: toText(data['city']),
    district: toText(data['district']),
    phone: toText(data['phone']),
    email: toText(data['email']),
    authorizedPerson: toText(data['authorizedPerson']),
    adminUid: toText(data['adminUid']),
    updatedAt: null,
  };
}