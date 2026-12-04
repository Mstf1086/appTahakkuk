import { Injectable, inject, signal } from '@angular/core';
import { AppsScriptDbService, toSyncErrorMessage } from '../../../core/apps-script-db.service';
import { ErrorLogger } from '../../../core/error-logger';
import { CONTRACTS_SHEET_NAME } from '../../../core/sheet-names';
import {
  CONTRACT_SHEET_HEADERS,
  ContractRecord,
  loadContracts,
  sortContracts,
  toContractSheetRow,
} from './contract-record';

// Sözleşme kayıtları Sözleşme Modülü ile HİKTB modülü arasında paylaşılır: her iki
// bileşen de aynı sinyali okur; Sözleşme Modülü yazarken bu servis veritabanına aynalar.
@Injectable({ providedIn: 'root' })
export class ContractsService {
  readonly db = inject(AppsScriptDbService);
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

  // Veritabanındaki "sözleşmeler" sayfasını okur.
  async loadFromDb(): Promise<ContractRecord[]> {
    const rows = await this.db.loadSheetRows(CONTRACTS_SHEET_NAME, [...CONTRACT_SHEET_HEADERS]);
    const contracts = sortContracts(loadContracts(rows));
    this.contractsSignal.set(contracts);
    return contracts;
  }

  async mirrorToDb(): Promise<void> {
    // Kullanıcı kaydı yoksa (misafir veya kurum kimliği yüklenmedi) yazma atlanır.
    if (!this.db.kimlikHazir()) {
      return;
    }

    try {
      await this.db.writeSheet(
        CONTRACTS_SHEET_NAME,
        [...CONTRACT_SHEET_HEADERS],
        this.contractsSignal().map((contract) => toContractSheetRow(contract)),
      );
    } catch (error) {
      this.logger.error('Veritabanı "sözleşmeler" sayfasına yazma başarısız', error);
      throw new Error(toSyncErrorMessage(error));
    }
  }
}