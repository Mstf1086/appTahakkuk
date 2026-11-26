import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { DocumentsService } from '../documents/documents.service';
import { hiktbContractGuard } from './contract-guard.service';
import { ContractsService } from './contracts.service';

type GuardRoute = { paramMap: ReturnType<typeof convertToParamMap>; data: Record<string, unknown> };

function runGuard(recordNumber: string, contractId: string): unknown {
  const route: GuardRoute = {
    paramMap: convertToParamMap({ recordNumber, contractId }),
    data: {},
  };
  return TestBed.runInInjectionContext(() =>
    (hiktbContractGuard as unknown as (r: GuardRoute) => unknown)(route),
  );
}

describe('hiktbContractGuard', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: Router,
          useValue: { createUrlTree: (commands: string[]) => ({ commands }) },
        },
      ],
    });
  });

  it('bilinmeyen DOSYA ID ile dosya modülüne yönlendirir', () => {
    const result = runGuard('DOS-999999', 'SOZ-000001') as { commands: string[] };
    expect(result.commands).toEqual(['/modules/dosya']);
  });

  it('mal işi kaydı için sözleşme modülüne yönlendirir', async () => {
    const documents = TestBed.inject(DocumentsService);
    await documents.add({
      isinAdi: 'Kırtasiye alımı',
      turu: 'mal',
      usulu: 'diger',
      alimTarihi: '2026-01-15',
    });

    const result = runGuard('DOS-000001', 'SOZ-000001') as { commands: string[] };
    expect(result.commands).toEqual(['/modules/sozlesme', 'DOS-000001']);
  });

  it('hizmet kaydında sözleşmeyi route verisine ekleyerek geçer', async () => {
    const documents = TestBed.inject(DocumentsService);
    const contracts = TestBed.inject(ContractsService);
    await documents.add({
      isinAdi: 'Temizlik hizmeti',
      turu: 'hizmet',
      usulu: 'diger',
      alimTarihi: '2026-01-15',
    });
    contracts.set([
      {
        id: 'c1',
        contractId: 'SOZ-000001',
        recordNumber: 'DOS-000001',
        firmaAdi: 'ABC Hizmet Ltd.',
        vergiNo: '1234567890',
        tutar: '1.250,75',
        sozlesmeTarihi: '2026-03-15',
      },
    ]);

    const route: GuardRoute = {
      paramMap: convertToParamMap({ recordNumber: 'DOS-000001', contractId: 'SOZ-000001' }),
      data: {},
    };
    const result = TestBed.runInInjectionContext(() =>
      (hiktbContractGuard as unknown as (r: GuardRoute) => unknown)(route),
    );
    expect(result).toBe(true);
    expect(route.data['contract']).toMatchObject({ contractId: 'SOZ-000001' });
  });

  it('hizmet kaydında sözleşme yoksa sözleşme modülüne yönlendirir', async () => {
    const documents = TestBed.inject(DocumentsService);
    await documents.add({
      isinAdi: 'Temizlik hizmeti',
      turu: 'hizmet',
      usulu: 'diger',
      alimTarihi: '2026-01-15',
    });

    const result = runGuard('DOS-000001', 'SOZ-999999') as { commands: string[] };
    expect(result.commands).toEqual(['/modules/sozlesme', 'DOS-000001']);
  });
});
