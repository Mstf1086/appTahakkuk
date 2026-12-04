import { Injectable, inject, signal } from '@angular/core';
import { AppsScriptDbService, toSyncErrorMessage } from '../../../core/apps-script-db.service';
import { ErrorLogger } from '../../../core/error-logger';
import { TUTANAK_SHEET_NAME } from '../../../core/sheet-names';
import {
  TutanakRecord,
  TUTANAK_SHEET_HEADERS,
  loadTutanak,
  sortTutanak,
  toTutanakSheetRow,
} from './tutanak-record';

// Kabul tutanakları tek bir yerde tutulur: tutanak modülü aynı sinyali okur,
// yazma işlemleri "hizmet işleri kabul tutanakları" sayfasına tam yeniden yazma ile aynalanır.
@Injectable({ providedIn: 'root' })
export class TutanakService {
  readonly db = inject(AppsScriptDbService);
  private readonly logger = inject(ErrorLogger);
  private readonly tutanaklarSignal = signal<TutanakRecord[]>([]);

  readonly tutanaklar = this.tutanaklarSignal.asReadonly();

  set(records: TutanakRecord[]): void {
    this.tutanaklarSignal.set(sortTutanak(records));
  }

  get(): TutanakRecord[] {
    return this.tutanaklarSignal();
  }

  // Veritabanındaki "hizmet işleri kabul tutanakları" sayfasını okur.
  async loadFromDb(): Promise<TutanakRecord[]> {
    const rows = await this.db.loadSheetRows(TUTANAK_SHEET_NAME, [...TUTANAK_SHEET_HEADERS]);
    const records = sortTutanak(loadTutanak(rows));
    this.tutanaklarSignal.set(records);
    return records;
  }

  async mirrorToDb(records: TutanakRecord[]): Promise<void> {
    if (!this.db.kimlikHazir()) {
      return;
    }

    try {
      await this.db.writeSheet(TUTANAK_SHEET_NAME, [...TUTANAK_SHEET_HEADERS], records.map(toTutanakSheetRow));
    } catch (error) {
      this.logger.error('Veritabanı "hizmet işleri kabul tutanakları" sayfasına yazma başarısız', error);
      throw new Error(toSyncErrorMessage(error));
    }
  }
}