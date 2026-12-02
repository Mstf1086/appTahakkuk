import { Injectable, inject, signal } from '@angular/core';
import { ErrorLogger } from '../../../core/error-logger';
import { GoogleDriveService, toDriveErrorMessage } from '../../../core/google-drive.service';
import {
  HakedisRecord,
  HAKEDIS_SHEET_HEADERS,
  HAKEDIS_SHEET_NAME,
  loadHakedis,
  sortHakedis,
  toHakedisSheetRow,
} from './hakedis-record';

// Hakediş raporları tek bir yerde tutulur: hakediş modülü aynı sinyali okur,
// yazma işlemleri "hakediş raporları" tablosuna tam yeniden yazma ile aynalanır.
@Injectable({ providedIn: 'root' })
export class HakedisService {
  private readonly drive = inject(GoogleDriveService);
  private readonly logger = inject(ErrorLogger);
  private readonly hakedislerSignal = signal<HakedisRecord[]>([]);

  readonly hakedisler = this.hakedislerSignal.asReadonly();

  set(records: HakedisRecord[]): void {
    this.hakedislerSignal.set(sortHakedis(records));
  }

  get(): HakedisRecord[] {
    return this.hakedislerSignal();
  }

  // Drive'daki "hakediş raporları" tablosunu okur; hata mesajını çağırana döner.
  async loadFromDrive(): Promise<HakedisRecord[]> {
    const rows = await this.drive.loadSheetRows(HAKEDIS_SHEET_NAME, [...HAKEDIS_SHEET_HEADERS]);
    const records = sortHakedis(loadHakedis(rows));
    this.hakedislerSignal.set(records);
    return records;
  }

  async mirrorToDrive(records: HakedisRecord[]): Promise<void> {
    try {
      await this.drive.writeSheet(HAKEDIS_SHEET_NAME, [...HAKEDIS_SHEET_HEADERS], records.map(toHakedisSheetRow));
    } catch (error) {
      this.logger.error('Drive "hakediş raporları" tablosuna yazma başarısız', error);
      throw new Error(toDriveErrorMessage(error));
    }
  }
}