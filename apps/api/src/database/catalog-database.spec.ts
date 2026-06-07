import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { CategoriesService } from '../categories/categories.service';
import { ToolsService } from '../tools/tools.service';
import { CatalogDatabase } from './catalog-database';

describe('CatalogDatabase persistence', () => {
  it('seeds Local Video Toolkit as the first real public tool', () => {
    const database = new CatalogDatabase(':memory:');
    const categories = new CategoriesService(database);
    const tools = new ToolsService(categories);

    const videoCategory = categories.listPublic().find((category) => category.slug === 'video');
    const localVideoTool = tools.getPublicBySlug('local-video-toolkit');

    expect(videoCategory?.icon).toBe('video');
    expect(localVideoTool?.name).toBe('本地视频切割与抽帧工具');
    expect(localVideoTool?.executionMode).toBe('hybrid');
    expect(localVideoTool?.distributionConfig?.startCommand).toBe('tools/local-video-toolkit/start.bat');
    expect(localVideoTool?.pluginConfig).toBeUndefined();
  });

  it('persists categories and tools across service instances', () => {
    const dbPath = join(mkdtempSync(join(tmpdir(), 'ai-tools-lab-')), 'catalog.sqlite');
    const firstDatabase = new CatalogDatabase(dbPath, { seed: false });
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

    const secondDatabase = new CatalogDatabase(dbPath, { seed: false });
    const secondCategories = new CategoriesService(secondDatabase);
    const secondTools = new ToolsService(secondCategories);

    expect(secondCategories.listPublic().map((item) => item.slug)).toEqual(['writing']);
    expect(secondTools.listPublic().map((item) => item.slug)).toEqual(['script-builder']);
  });
});
