import { beforeEach, describe, expect, it } from 'vitest';

import { CategoriesService } from '../categories/categories.service';
import { ToolsService } from './tools.service';

const validPluginConfig = {
  inputs: [
    {
      name: 'topic',
      label: 'Topic',
      type: 'textarea',
      required: true,
    },
  ],
  execution: {
    type: 'http',
    method: 'POST',
    url: 'https://example.test/generate',
    bodyMapping: {
      topic: '{{topic}}',
    },
  },
  result: {
    type: 'markdown',
    path: '$.content',
  },
};

describe('ToolsService', () => {
  let categories: CategoriesService;
  let tools: ToolsService;
  let categoryId: string;

  beforeEach(() => {
    categories = new CategoriesService();
    tools = new ToolsService(categories);
    categoryId = categories.create({
      name: 'Writing',
      slug: 'writing',
      description: 'Writing tools',
      icon: 'pen',
      sortOrder: 10,
      enabled: true,
    }).id;
  });

  it('returns enabled public tools with featured tools first', () => {
    tools.create({
      name: 'Normal Tool',
      slug: 'normal-tool',
      description: 'Normal',
      icon: 'box',
      categoryId,
      tags: ['copy'],
      featured: false,
      sortOrder: 1,
      enabled: true,
      version: '1.0.0',
      pluginConfig: validPluginConfig,
    });
    tools.create({
      name: 'Featured Tool',
      slug: 'featured-tool',
      description: 'Featured',
      icon: 'sparkles',
      categoryId,
      tags: ['copy'],
      featured: true,
      sortOrder: 1,
      enabled: true,
      version: '1.0.0',
      pluginConfig: validPluginConfig,
    });
    tools.create({
      name: 'Hidden Tool',
      slug: 'hidden-tool',
      description: 'Hidden',
      icon: 'lock',
      categoryId,
      tags: ['hidden'],
      featured: true,
      sortOrder: 0,
      enabled: false,
      version: '1.0.0',
      pluginConfig: validPluginConfig,
    });

    expect(tools.listPublic().map((tool) => tool.slug)).toEqual(['featured-tool', 'normal-tool']);
  });

  it('returns public detail without private execution config', () => {
    tools.create({
      name: 'Script Tool',
      slug: 'script-tool',
      description: 'Script',
      icon: 'file-text',
      categoryId,
      tags: ['script'],
      featured: true,
      sortOrder: 1,
      enabled: true,
      version: '1.0.0',
      pluginConfig: validPluginConfig,
    });

    const detail = tools.getPublicBySlug('script-tool');

    expect(detail?.pluginConfig).toEqual({
      inputs: validPluginConfig.inputs,
      result: validPluginConfig.result,
      async: { enabled: false },
    });
  });

  it('rejects invalid plugin config when creating a tool', () => {
    expect(() =>
      tools.create({
        name: 'Broken Tool',
        slug: 'broken-tool',
        description: 'Broken',
        icon: 'alert',
        categoryId,
        tags: [],
        featured: false,
        sortOrder: 1,
        enabled: true,
        version: '1.0.0',
        pluginConfig: {
          inputs: [{ label: 'Topic', type: 'textarea' }],
          execution: validPluginConfig.execution,
          result: validPluginConfig.result,
        },
      }),
    ).toThrow('inputs[0].name is required');
  });

  it('hides disabled tools from public detail', () => {
    tools.create({
      name: 'Disabled Tool',
      slug: 'disabled-tool',
      description: 'Disabled',
      icon: 'lock',
      categoryId,
      tags: [],
      featured: false,
      sortOrder: 1,
      enabled: false,
      version: '1.0.0',
      pluginConfig: validPluginConfig,
    });

    expect(tools.getPublicBySlug('disabled-tool')).toBeUndefined();
  });
});
