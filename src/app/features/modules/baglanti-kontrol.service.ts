import { Injectable, inject } from '@angular/core';
import { AppsScriptDbService } from '../../core/apps-script-db.service';
import { ErrorLogger } from '../../core/error-logger';
import {
  CONTRACTS_SHEET_NAME,
  HAKEDIS_SHEET_NAME,
  HIKTB_SHEET_NAME,
  TUTANAK_SHEET_NAME,
} from '../../core/sheet-names';
import { ContractRecord, CONTRACT_SHEET_HEADERS, loadContracts } from './contracts/contract-record';
import { HIKTB_SHEET_HEADERS, HiktbRecord, loadHiktb } from './hiktb/hiktb-record';
import {
  TUTANAK_SHEET_HEADERS,
  TutanakRecord,
  loadTutanak,
} from './hiktb-tutanak/tutanak-record';
import {
  HAKEDIS_SHEET_HEADERS,
  HakedisRecord,
  loadHakedis,
} from './hakedis/hakedis-record';

// Modül zinciri: dosya → sözleşme → HİKTB → tutanak → hakediş.
// Bir üst kayıt, alt modülünde kayıt varken silinemez; düzenleme her zaman serbesttir.
@Injectable({ providedIn: 'root' })
export class BaglantiKontrolService {
  private readonly db = inject(AppsScriptDbService);
  private readonly logger = inject(ErrorLogger);

  // Silme engeli mesajı: alt kayıt varsa Türkçe açıklama döner, yoksa null.
  async silmeEngeliDosya(recordNumber: string): Promise<string | null> {
    const sozlesmeler = await this.sozlesmelerYukle();
    if (sozlesmeler.some((c) => c.recordNumber === recordNumber)) {
      return 'Bu dosya kaydı silinemez: bağlı sözleşme kaydı var. Önce sözleşme modülünden sözleşmeleri silin.';
    }
    return null;
  }

  async silmeEngeliSozlesme(
    recordNumber: string,
    contractId: string,
  ): Promise<string | null> {
    const belgeler = await this.belgelerYukle();
    if (belgeler.some((b) => b.recordNumber === recordNumber && b.contractId === contractId)) {
      return 'Bu sözleşme silinemez: bağlı Hizmet İşleri Kabul Teklif Belgesi var. Önce belgeleri silin.';
    }
    return null;
  }

  async silmeEngeliBelge(
    recordNumber: string,
    contractId: string,
    belgeId: string,
  ): Promise<string | null> {
    const tutanaklar = await this.tutanaklarYukle();
    if (
      tutanaklar.some(
        (t) =>
          t.recordNumber === recordNumber &&
          t.contractId === contractId &&
          t.belgeId === belgeId,
      )
    ) {
      return 'Bu belge silinemez: bağlı Hizmet İşleri Kabul Tutanağı var. Önce tutanak modülünden tutanakları silin.';
    }
    return null;
  }

  async silmeEngeliTutanak(
    recordNumber: string,
    contractId: string,
    belgeId: string,
    tutanakId: string,
  ): Promise<string | null> {
    const raporlar = await this.raporlarYukle();
    if (
      raporlar.some(
        (r) =>
          r.recordNumber === recordNumber &&
          r.contractId === contractId &&
          r.belgeId === belgeId &&
          r.tutanakId === tutanakId,
      )
    ) {
      return 'Bu tutanak silinemez: bağlı Hakediş Raporu var. Önce hakediş modülünden raporları silin.';
    }
    return null;
  }

  private async sozlesmelerYukle(): Promise<ContractRecord[]> {
    try {
      const rows = await this.db.loadSheetRows(CONTRACTS_SHEET_NAME, [...CONTRACT_SHEET_HEADERS]);
      return loadContracts(rows);
    } catch (error) {
      this.logger.warn('Bağlı sözleşme kontrolü okuma başarısız', error);
      return [];
    }
  }

  private async belgelerYukle(): Promise<HiktbRecord[]> {
    try {
      const rows = await this.db.loadSheetRows(HIKTB_SHEET_NAME, [...HIKTB_SHEET_HEADERS]);
      return loadHiktb(rows);
    } catch (error) {
      this.logger.warn('Bağlı belge kontrolü okuma başarısız', error);
      return [];
    }
  }

  private async tutanaklarYukle(): Promise<TutanakRecord[]> {
    try {
      const rows = await this.db.loadSheetRows(TUTANAK_SHEET_NAME, [...TUTANAK_SHEET_HEADERS]);
      return loadTutanak(rows);
    } catch (error) {
      this.logger.warn('Bağlı tutanak kontrolü okuma başarısız', error);
      return [];
    }
  }

  private async raporlarYukle(): Promise<HakedisRecord[]> {
    try {
      const rows = await this.db.loadSheetRows(HAKEDIS_SHEET_NAME, [...HAKEDIS_SHEET_HEADERS]);
      return loadHakedis(rows);
    } catch (error) {
      this.logger.warn('Bağlı rapor kontrolü okuma başarısız', error);
      return [];
    }
  }
}
