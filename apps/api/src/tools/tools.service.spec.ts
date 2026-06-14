import { mkdirSync, writeFileSync } from 'node:fs';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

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

  it('creates a local tool without HTTP execution config and exposes distribution metadata', () => {
    tools.create({
      name: 'Local Video Toolkit',
      slug: 'local-video-toolkit',
      description: 'Local video splitting and frame extraction',
      icon: 'video',
      categoryId,
      tags: ['video', 'local'],
      featured: true,
      sortOrder: 1,
      enabled: true,
      version: '0.1.0',
      executionMode: 'local',
      distributionConfig: {
        type: 'local-package',
        packagePath: 'tools/local-video-toolkit',
        startCommand: 'tools/local-video-toolkit/start.bat',
        expectedLocalUrl: 'http://127.0.0.1:7860',
      },
    });

    const detail = tools.getPublicBySlug('local-video-toolkit');

    expect(detail?.executionMode).toBe('local');
    expect(detail?.pluginConfig).toBeUndefined();
    expect(detail?.distributionConfig?.packagePath).toBe('tools/local-video-toolkit');
  });

  it('creates a hybrid tool with disabled hosted demo metadata', () => {
    tools.create({
      name: 'Hybrid Video Toolkit',
      slug: 'hybrid-video-toolkit',
      description: 'Hybrid local video utility',
      icon: 'video',
      categoryId,
      tags: ['video', 'hybrid'],
      featured: true,
      sortOrder: 1,
      enabled: true,
      version: '0.1.0',
      executionMode: 'hybrid',
      demoConfig: {
        enabled: false,
        limitations: ['Run real videos locally'],
      },
      distributionConfig: {
        type: 'local-package',
        packagePath: 'tools/local-video-toolkit',
      },
    });

    const detail = tools.getPublicBySlug('hybrid-video-toolkit');

    expect(detail?.executionMode).toBe('hybrid');
    expect(detail?.demoConfig?.enabled).toBe(false);
    expect(detail?.distributionConfig?.type).toBe('local-package');
  });

  it('launches an enabled local package tool from a safe tools path', async () => {
    const workspaceRoot = mkdtempSync(join(tmpdir(), 'ai-tools-launch-'));
    const commandPath = join(workspaceRoot, 'tools', 'local-video-toolkit', 'start.bat');
    const launchProcess = vi.fn();
    mkdirSync(join(workspaceRoot, 'tools', 'local-video-toolkit'), { recursive: true });
    writeFileSync(commandPath, '@echo off\n');
    tools = new ToolsService(categories, launchProcess, workspaceRoot);
    tools.create({
      name: 'Local Video Toolkit',
      slug: 'local-video-toolkit',
      description: 'Local video splitting and frame extraction',
      icon: 'video',
      categoryId,
      tags: ['video', 'local'],
      featured: true,
      sortOrder: 1,
      enabled: true,
      version: '0.1.0',
      executionMode: 'local',
      distributionConfig: {
        type: 'local-package',
        packagePath: 'tools/local-video-toolkit',
        startCommand: 'tools/local-video-toolkit/start.bat',
        expectedLocalUrl: 'http://127.0.0.1:7860',
      },
    });

    await expect(tools.launch('local-video-toolkit')).resolves.toEqual({
      status: 'starting',
      url: 'http://127.0.0.1:7860',
      message: 'Local tool launch requested',
    });
    expect(launchProcess).toHaveBeenCalledWith(commandPath, join(workspaceRoot, 'tools', 'local-video-toolkit'));
  });

  it('rejects hosted-only tools when launching locally', async () => {
    tools.create({
      name: 'Hosted Tool',
      slug: 'hosted-tool',
      description: 'Hosted',
      icon: 'file-text',
      categoryId,
      tags: ['hosted'],
      featured: false,
      sortOrder: 1,
      enabled: true,
      version: '1.0.0',
      pluginConfig: validPluginConfig,
    });

    await expect(tools.launch('hosted-tool')).rejects.toThrow('Tool is not configured for local launch');
  });

  it('rejects local launch commands outside the tools directory', async () => {
    const workspaceRoot = mkdtempSync(join(tmpdir(), 'ai-tools-launch-unsafe-'));
    const launchProcess = vi.fn();
    tools = new ToolsService(categories, launchProcess, workspaceRoot);
    tools.create({
      name: 'Unsafe Tool',
      slug: 'unsafe-tool',
      description: 'Unsafe',
      icon: 'alert',
      categoryId,
      tags: ['unsafe'],
      featured: false,
      sortOrder: 1,
      enabled: true,
      version: '1.0.0',
      executionMode: 'local',
      distributionConfig: {
        type: 'local-package',
        packagePath: '../outside',
        startCommand: '../outside/start.bat',
        expectedLocalUrl: 'http://127.0.0.1:7999',
      },
    });

    await expect(tools.launch('unsafe-tool')).rejects.toThrow('Local launch command must stay inside tools');
    expect(launchProcess).not.toHaveBeenCalled();
  });
});
