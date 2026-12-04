import { describe, expect, it } from 'vitest';
import { emptyKurum, toKurum, validateKurumInput } from './kurum-record';

describe('kurum kaydı doğrulama', () => {
  it('kurum adı zorunludur', () => {
    const errors = validateKurumInput({ name: '  ', taxNo: '', email: '' });
    expect(errors.name).toBe('Kurum adı zorunludur.');
  });

  it('vergi no 10-11 haneli olmalıdır', () => {
    expect(validateKurumInput({ name: 'X', taxNo: '123', email: '' }).taxNo).toBe(
      'Vergi no 10-11 haneli olmalıdır.',
    );
    expect(validateKurumInput({ name: 'X', taxNo: '1234567890', email: '' }).taxNo).toBeUndefined();
  });

  it('boş vergi no hatır sayılmaz', () => {
    const errors = validateKurumInput({ name: 'X', taxNo: '   ', email: '' });
    expect(errors.taxNo).toBeUndefined();
  });

  it('e-posta biçimi kontrol edilir', () => {
    expect(validateKurumInput({ name: 'X', taxNo: '', email: 'hatali' }).email).toBe(
      'Geçerli bir e-posta adresi girin.',
    );
    expect(validateKurumInput({ name: 'X', taxNo: '', email: 'a@b.com' }).email).toBeUndefined();
  });

  it('geçerli kayıtta hata dönmez', () => {
    const errors = validateKurumInput({
      name: 'Test Belediyesi',
      taxNo: '1234567890',
      email: 'bilgi@example.com',
    });
    expect(errors).toEqual({});
  });
});

describe('kurum kaydı dönüşümü', () => {
  it('Firestore belgesinden alanları metne çevirir ve kurum kimliğini taşır', () => {
    const kurum = toKurum(
      {
        name: 'Test Belediyesi',
        taxNo: 1234567890,
        email: 'bilgi@example.com',
        city: 'Ankara',
        adminUid: 'u1',
      },
      'k1',
    );
    expect(kurum.organizationId).toBe('k1');
    expect(kurum.name).toBe('Test Belediyesi');
    expect(kurum.taxNo).toBe('');
    expect(kurum.email).toBe('bilgi@example.com');
    expect(kurum.city).toBe('Ankara');
    expect(kurum.adminUid).toBe('u1');
    expect(kurum.address).toBe('');
  });

  it('boş kurum kaydı tüm alanları boş döner', () => {
    const kurum = emptyKurum();
    expect(kurum.name).toBe('');
    expect(kurum.updatedAt).toBeNull();
  });
});