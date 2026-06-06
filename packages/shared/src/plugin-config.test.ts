import { describe, expect, it } from 'vitest';

import {
  parsePluginConfig,
  toPublicPluginConfig,
  type ToolPluginConfig,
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
