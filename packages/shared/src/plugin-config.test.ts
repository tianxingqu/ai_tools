import { describe, expect, it } from 'vitest';

import {
  parseToolRuntimeConfig,
  parsePluginConfig,
  toPublicToolRuntimeConfig,
  toPublicPluginConfig,
  type ToolPluginConfig,
  type ToolRuntimeConfig,
} from './plugin-config';

describe('plugin config schema', () => {
  it('accepts a valid HTTP tool plugin config', () => {
    const config: ToolPluginConfig = {
      inputs: [
        {
          name: 'topic',
          label: 'Topic',
          type: 'textarea',
          required: true,
          placeholder: 'Describe the short video topic',
        },
        {
          name: 'tone',
          label: 'Tone',
          type: 'select',
          required: false,
          options: [
            { label: 'Professional', value: 'professional' },
            { label: 'Energetic', value: 'energetic' },
          ],
        },
      ],
      execution: {
        type: 'http',
        method: 'POST',
        url: 'https://example.test/generate',
        headers: {
          Authorization: 'Bearer secret-token',
        },
        bodyMapping: {
          topic: '{{topic}}',
          tone: '{{tone}}',
        },
        timeoutMs: 15000,
      },
      result: {
        type: 'markdown',
        path: '$.data.content',
      },
      async: {
        enabled: false,
      },
    };

    expect(parsePluginConfig(config)).toEqual(config);
  });

  it('rejects an input field without a name', () => {
    const config = {
      inputs: [
        {
          label: 'Topic',
          type: 'textarea',
          required: true,
        },
      ],
      execution: {
        type: 'http',
        method: 'POST',
        url: 'https://example.test/generate',
      },
      result: {
        type: 'text',
      },
    };

    expect(() => parsePluginConfig(config)).toThrow('inputs[0].name is required');
  });

  it('removes private execution details from public plugin config', () => {
    const config: ToolPluginConfig = {
      inputs: [
        {
          name: 'topic',
          label: 'Topic',
          type: 'text',
          required: true,
        },
      ],
      execution: {
        type: 'http',
        method: 'POST',
        url: 'https://example.test/private',
        headers: {
          Authorization: 'Bearer secret-token',
          'X-Internal-Key': 'internal',
        },
        bodyMapping: {
          topic: '{{topic}}',
        },
        timeoutMs: 10000,
      },
      result: {
        type: 'json',
      },
    };

    expect(toPublicPluginConfig(config)).toEqual({
      inputs: config.inputs,
      result: config.result,
      async: {
        enabled: false,
      },
    });
  });
});

describe('tool runtime config schema', () => {
  it('accepts local distribution metadata without hosted execution config', () => {
    const config: ToolRuntimeConfig = {
      executionMode: 'local',
      distributionConfig: {
        type: 'local-package',
        packagePath: 'tools/local-video-toolkit',
        readmePath: 'tools/local-video-toolkit/README.md',
        startCommand: 'tools/local-video-toolkit/start.bat',
        expectedLocalUrl: 'http://127.0.0.1:7860',
        requirements: ['Python 3.9+', 'FFmpeg', 'FFprobe'],
        supportedPlatforms: ['Windows'],
      },
    };

    expect(parseToolRuntimeConfig(config)).toEqual(config);
  });

  it('accepts hybrid metadata with demo limitations', () => {
    const config: ToolRuntimeConfig = {
      executionMode: 'hybrid',
      demoConfig: {
        enabled: false,
        description: 'Platform demo is not enabled yet.',
        limitations: ['Use the local package for real videos.'],
      },
      distributionConfig: {
        type: 'local-package',
        packagePath: 'tools/local-video-toolkit',
        startCommand: 'tools/local-video-toolkit/start.bat',
      },
    };

    expect(parseToolRuntimeConfig(config)).toEqual(config);
  });

  it('rejects an invalid execution mode', () => {
    expect(() => parseToolRuntimeConfig({ executionMode: 'remote' })).toThrow('executionMode is invalid');
  });

  it('keeps local public metadata while removing hosted execution secrets', () => {
    const config: ToolRuntimeConfig = {
      executionMode: 'hybrid',
      pluginConfig: {
        inputs: [{ name: 'topic', label: 'Topic', type: 'text' }],
        execution: {
          type: 'http',
          method: 'POST',
          url: 'https://example.test/private',
          headers: { Authorization: 'Bearer secret-token' },
        },
        result: { type: 'text' },
      },
      distributionConfig: {
        type: 'local-package',
        packagePath: 'tools/local-video-toolkit',
        startCommand: 'tools/local-video-toolkit/start.bat',
      },
    };

    expect(toPublicToolRuntimeConfig(config)).toEqual({
      executionMode: 'hybrid',
      pluginConfig: {
        inputs: config.pluginConfig?.inputs,
        result: config.pluginConfig?.result,
        async: { enabled: false },
      },
      distributionConfig: config.distributionConfig,
    });
  });
});
