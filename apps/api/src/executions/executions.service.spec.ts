import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CategoriesService } from '../categories/categories.service';
import { ToolsService } from '../tools/tools.service';
import { ExecutionsService } from './executions.service';

describe('ExecutionsService', () => {
  let categories: CategoriesService;
  let tools: ToolsService;
  let service: ExecutionsService;
  let fetcher: ReturnType<typeof vi.fn>;
  let categoryId: string;

  beforeEach(() => {
    categories = new CategoriesService();
    tools = new ToolsService(categories);
    fetcher = vi.fn();
    service = new ExecutionsService(tools, fetcher);
    categoryId = categories.create({
      name: 'Writing',
      slug: 'writing',
      description: 'Writing tools',
      icon: 'pen',
      sortOrder: 10,
      enabled: true,
    }).id;
  });

  it('maps valid input into an HTTP request and returns configured result', async () => {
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
      pluginConfig: {
        inputs: [{ name: 'topic', label: 'Topic', type: 'textarea', required: true }],
        execution: {
          type: 'http',
          method: 'POST',
          url: 'https://example.test/generate',
          bodyMapping: { prompt: 'Create a script about {{topic}}' },
        },
        result: { type: 'text', path: '$.content' },
      },
    });
    fetcher.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ content: 'Generated script' }),
    });

    const result = await service.execute('script-tool', { topic: 'AI tools' });

    expect(fetcher).toHaveBeenCalledWith('https://example.test/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'Create a script about AI tools' }),
      signal: expect.any(AbortSignal),
    });
    expect(result).toEqual({ type: 'text', value: 'Generated script' });
    expect(service.listLogs()[0].status).toBe('success');
  });

  it('records a failed log when the external endpoint fails', async () => {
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
      pluginConfig: {
        inputs: [{ name: 'topic', label: 'Topic', type: 'textarea', required: true }],
        execution: {
          type: 'http',
          method: 'POST',
          url: 'https://example.test/generate',
          bodyMapping: { topic: '{{topic}}' },
        },
        result: { type: 'json' },
      },
    });
    fetcher.mockResolvedValue({
      ok: false,
      status: 500,
      text: async () => 'Server error',
    });

    await expect(service.execute('script-tool', { topic: 'AI tools' })).rejects.toThrow(
      'Tool execution failed',
    );
    expect(service.listLogs()[0].status).toBe('failed');
    expect(service.listLogs()[0].errorSummary).toContain('500');
  });

  it('rejects invalid input before sending an external request', async () => {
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
      pluginConfig: {
        inputs: [{ name: 'topic', label: 'Topic', type: 'textarea', required: true }],
        execution: {
          type: 'http',
          method: 'POST',
          url: 'https://example.test/generate',
        },
        result: { type: 'json' },
      },
    });

    await expect(service.execute('script-tool', { topic: '' })).rejects.toThrow('topic is required');
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('blocks disabled tools from execution', async () => {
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
      pluginConfig: {
        inputs: [{ name: 'topic', label: 'Topic', type: 'textarea', required: true }],
        execution: {
          type: 'http',
          method: 'POST',
          url: 'https://example.test/generate',
        },
        result: { type: 'json' },
      },
    });

    await expect(service.execute('disabled-tool', { topic: 'AI tools' })).rejects.toThrow(
      'Tool not found',
    );
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('does not execute local-only tools remotely', async () => {
    tools.create({
      name: 'Local Video Toolkit',
      slug: 'local-video-toolkit',
      description: 'Local video utility',
      icon: 'video',
      categoryId,
      tags: ['video'],
      featured: true,
      sortOrder: 1,
      enabled: true,
      version: '0.1.0',
      executionMode: 'local',
      distributionConfig: {
        type: 'local-package',
        packagePath: 'tools/local-video-toolkit',
      },
    });

    await expect(service.execute('local-video-toolkit', {})).rejects.toThrow('Tool runs locally');
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('does not execute hybrid tools when hosted demo config is unavailable', async () => {
    tools.create({
      name: 'Hybrid Video Toolkit',
      slug: 'hybrid-video-toolkit',
      description: 'Hybrid video utility',
      icon: 'video',
      categoryId,
      tags: ['video'],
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

    await expect(service.execute('hybrid-video-toolkit', {})).rejects.toThrow('Hosted demo is unavailable');
    expect(fetcher).not.toHaveBeenCalled();
  });
});
