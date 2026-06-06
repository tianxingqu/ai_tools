import { mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';

import { CategoriesService } from '../categories/categories.service';
import { ToolsService } from '../tools/tools.service';
import { CatalogDatabase } from './catalog-database';

describe('CatalogDatabase persistence', () => {
  it('persists categories and tools across service instances', () => {
    const dbPath = join(mkdtempSync(join(tmpdir(), 'ai-tools-lab-')), 'catalog.sqlite');
    const firstDatabase = new CatalogDatabase(dbPath);
    const firstCategories = new CategoriesService(firstDatabase);
    const firstTools = new ToolsService(firstCategories);
    const category = firstCategories.create({
      name: 'Writing',
      slug: 'writing',
      description: 'Writing tools',
      icon: 'pen',
      sortOrder: 10,
      enabled: true,
    });

    firstTools.create({
      name: 'Script Builder',
      slug: 'script-builder',
      description: 'Generate scripts',
      icon: 'file-text',
      categoryId: category.id,
      tags: ['script'],
      featured: true,
      sortOrder: 1,
      enabled: true,
      version: '1.0.0',
      pluginConfig: {
        inputs: [{ name: 'topic', label: 'Topic', type: 'textarea', required: true }],
        execution: { type: 'http', method: 'POST', url: 'https://example.test/generate' },
        result: { type: 'text' },
      },
    });

    const secondDatabase = new CatalogDatabase(dbPath);
    const secondCategories = new CategoriesService(secondDatabase);
    const secondTools = new ToolsService(secondCategories);

    expect(secondCategories.listPublic().map((item) => item.slug)).toEqual(['writing']);
    expect(secondTools.listPublic().map((item) => item.slug)).toEqual(['script-builder']);
  });
});
