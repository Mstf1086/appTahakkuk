import { Injectable, inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { DocumentsService } from '../documents/documents.service';
import { ContractRecord } from './contract-record';
import { ContractsService } from './contracts.service';

// HİKTB belgesi yalnızca "türü: hizmet" dosya kayıtlarının sözleşmelerinden açılır.
// Adres geçersizse kullanıcı dosya modülüne, kayıt mal/yapım işine aitse sözleşme
// modülüne yönlendirilir; guard, bileşenin sözleşme girdisini çözümlenmiş veriyle besler.
export const hiktbContractGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const documentsService = inject(DocumentsService);
  const contractsService = inject(ContractsService);

  const recordNumber = route.paramMap.get('recordNumber') ?? '';
  const contractId = route.paramMap.get('contractId') ?? '';
  const record = documentsService
    .records()
    .find((item) => item.recordNumber === recordNumber);

  if (!record) {
    return router.createUrlTree(['/modules/dosya']);
  }

  if (record.turu !== 'hizmet') {
    return router.createUrlTree(['/modules/sozlesme', recordNumber]);
  }

  const contract: ContractRecord | null = contractsService.find(recordNumber, contractId);
  if (!contract) {
    return router.createUrlTree(['/modules/sozlesme', recordNumber]);
  }

  route.data = { ...route.data, contract };
  return true;
};
