import { Injectable, inject, signal } from '@angular/core';
import { AppsScriptDbService, toSyncErrorMessage } from '../../../core/apps-script-db.service';
import { ErrorLogger } from '../../../core/error-logger';
import { HAKEDIS_SHEET_NAME } from '../../../core/sheet-names';
import {
  HAKEDIS_SHEET_HEADERS,
  HakedisRecord,
  loadHakedis,
  sortHakedis,
  toHakedisSheetRow,
} from './hakedis-record';

// Hakediş raporları tek bir yerde tutulur: hakediş modülü aynı sinyali okur,
// yazma işlemleri "hakediş raporları" sayfasına tam yeniden yazma ile aynalanır.
@Injectable({ providedIn: 'root' })
export class HakedisService {
  readonly db = inject(AppsScriptDbService);
  private readonly logger = inject(ErrorLogger);
  private readonly hakedislerSignal = signal<HakedisRecord[]>([]);

  readonly hakedisler = this.hakedislerSignal.asReadonly();

  set(records: HakedisRecord[]): void {
    this.hakedislerSignal.set(sortHakedis(records));
  }

  get(): HakedisRecord[] {
    return this.hakedislerSignal();
  }

  // Veritabanındaki "hakediş raporları" sayfasını okur.
  async loadFromDb(): Promise<HakedisRecord[]> {
    const rows = await this.db.loadSheetRows(HAKEDIS_SHEET_NAME, [...HAKEDIS_SHEET_HEADERS]);
    const records = sortHakedis(loadHakedis(rows));
    this.hakedislerSignal.set(records);
    return records;
  }

  async mirrorToDb(records: HakedisRecord[]): Promise<void> {
    if (!this.db.kimlikHazir()) {
      return;
    }

    try {
      await this.db.writeSheet(HAKEDIS_SHEET_NAME, [...HAKEDIS_SHEET_HEADERS], records.map(toHakedisSheetRow));
    } catch (error) {
      this.logger.error('Veritabanı "hakediş raporları" sayfasına yazma başarısız', error);
      throw new Error(toSyncErrorMessage(error));
    }
  }
}