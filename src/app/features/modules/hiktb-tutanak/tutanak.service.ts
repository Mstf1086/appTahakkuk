import { Injectable, inject, signal } from '@angular/core';
import { ErrorLogger } from '../../../core/error-logger';
import { GoogleDriveService, toDriveErrorMessage } from '../../../core/google-drive.service';
import {
  TutanakRecord,
  TUTANAK_SHEET_HEADERS,
  TUTANAK_SHEET_NAME,
  loadTutanak,
  sortTutanak,
  toTutanakSheetRow,
} from './tutanak-record';

// Kabul tutanakları tek bir yerde tutulur: tutanak modülü aynı sinyali okur,
// yazma işlemleri "hizmet işleri kabul tutanakları" tablosuna tam yeniden yazma ile aynalanır.
@Injectable({ providedIn: 'root' })
export class TutanakService {
  private readonly drive = inject(GoogleDriveService);
  private readonly logger = inject(ErrorLogger);
  private readonly tutanaklarSignal = signal<TutanakRecord[]>([]);

  readonly tutanaklar = this.tutanaklarSignal.asReadonly();

  set(records: TutanakRecord[]): void {
    this.tutanaklarSignal.set(sortTutanak(records));
  }

  get(): TutanakRecord[] {
    return this.tutanaklarSignal();
  }

  // Drive'daki "hizmet işleri kabul tutanakları" tablosunu okur; hata mesajını çağırana döner.
  async loadFromDrive(): Promise<TutanakRecord[]> {
    const rows = await this.drive.loadSheetRows(TUTANAK_SHEET_NAME, [...TUTANAK_SHEET_HEADERS]);
    const records = sortTutanak(loadTutanak(rows));
    this.tutanaklarSignal.set(records);
    return records;
  }

  async mirrorToDrive(records: TutanakRecord[]): Promise<void> {
    try {
      await this.drive.writeSheet(TUTANAK_SHEET_NAME, [...TUTANAK_SHEET_HEADERS], records.map(toTutanakSheetRow));
    } catch (error) {
      this.logger.error('Drive "hizmet işleri kabul tutanakları" tablosuna yazma başarısız', error);
      throw new Error(toDriveErrorMessage(error));
    }
  }
}