import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';

import { DocumentPackage } from './workflow.types';

interface CreatePackageInput {
  packageName: string;
  externalReference?: string;
  borrowerName?: string;
  notes?: string[];
}

@Injectable()
export class WorkflowStoreService {
  private readonly packages = new Map<string, DocumentPackage>();

  createPackage(input: CreatePackageInput): DocumentPackage {
    const now = new Date().toISOString();
    const item: DocumentPackage = {
      id: randomUUID(),
      packageName: input.packageName,
      externalReference: input.externalReference,
      borrowerName: input.borrowerName,
      notes: input.notes ?? [],
      status: 'draft',
      supportingDocuments: [],
      extractionRuns: [],
      createdAt: now,
      updatedAt: now,
    };

    this.packages.set(item.id, item);
    return structuredClone(item);
  }

  listPackages(): DocumentPackage[] {
    return [...this.packages.values()]
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
      .map((item) => structuredClone(item));
  }

  getPackageOrThrow(packageId: string): DocumentPackage {
    const item = this.packages.get(packageId);
    if (!item) {
      throw new NotFoundException(`Package ${packageId} was not found`);
    }

    return structuredClone(item);
  }

async updatePackage(
    packageId: string,
    mutator: (current: DocumentPackage) => DocumentPackage | Promise<DocumentPackage>,
  ): Promise<DocumentPackage> {
    const current = this.getPackageOrThrow(packageId);
    const updated = await mutator(current);
    updated.updatedAt = new Date().toISOString();
    this.packages.set(packageId, updated);
    return structuredClone(updated);
  }
}
