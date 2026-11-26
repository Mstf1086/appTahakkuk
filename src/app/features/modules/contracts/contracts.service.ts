import { Injectable, inject, signal } from '@angular/core';
import { ErrorLogger } from '../../../core/error-logger';
import {
  CONTRACTS_SHEET_NAME,
  GoogleDriveService,
  toDriveErrorMessage,
} from '../../../core/google-drive.service';
import {
  ContractRecord,
  loadContracts,
  sortContracts,
} from './contract-record';

// Sözleşme kayıtları Sözleşme Modülü ile HİKTB modülü arasında paylaşılır: her iki
// bileşen de aynı sinyali okur; Sözleşme Modülü yazarken bu servis Drive'a aynalar.
@Injectable({ providedIn: 'root' })
export class ContractsService {
  readonly drive = inject(GoogleDriveService);
  private readonly logger = inject(ErrorLogger);
  private readonly contractsSignal = signal<ContractRecord[]>([]);

  readonly contracts = this.contractsSignal.asReadonly();

  set(contracts: ContractRecord[]): void {
    this.contractsSignal.set(contracts);
  }

  get(): ContractRecord[] {
    return this.contractsSignal();
  }

  find(recordNumber: string, contractId: string): ContractRecord | null {
    return (
      this.contractsSignal().find(
        (contract) => contract.recordNumber === recordNumber && contract.contractId === contractId,
      ) ?? null
    );
  }

  // Drive'daki "sözleşmeler" tablosunu okur; bileşen kullanıcıya hata gösterir diye
  // hata mesajını döner, kendi içinde yutup sessiz kalmaz.
  async loadFromDrive(): Promise<ContractRecord[]> {
    const rows = await this.drive.loadSheetRows(CONTRACTS_SHEET_NAME, [
      'Sözleşme ID',
      'DOSYA ID',
      'Firma Adı',
      'Vergi No',
      'Sözleşme Tutarı',
      'Sözleşme Tarihi',
      'Kaydedilme Tarihi',
    ]);
    const contracts = sortContracts(loadContracts(rows));
    this.contractsSignal.set(contracts);
    return contracts;
  }

  async mirrorToDrive(): Promise<void> {
    const { toContractSheetRow, CONTRACT_SHEET_HEADERS } = await import('./contract-record');
    try {
      await this.drive.writeSheet(
        CONTRACTS_SHEET_NAME,
        [...CONTRACT_SHEET_HEADERS],
        this.contractsSignal().map((contract) => toContractSheetRow(contract)),
      );
    } catch (error) {
      this.logger.error('Drive "sözleşmeler" tablosuna yazma başarısız', error);
      throw new Error(toDriveErrorMessage(error));
    }
  }
}
