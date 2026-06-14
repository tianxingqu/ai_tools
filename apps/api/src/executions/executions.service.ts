import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  Optional,
} from '@nestjs/common';

import { ToolsService, type Tool } from '../tools/tools.service';

export type ExecutionStatus = 'success' | 'failed';

export interface ExecutionLog {
  id: string;
  toolId: string;
  inputSummary: string;
  status: ExecutionStatus;
  durationMs: number;
  errorSummary?: string;
  createdAt: Date;
}

export interface ExecutionResult {
  type: string;
  value: unknown;
}

type Fetcher = typeof fetch;
export const FETCH_CLIENT = 'FETCH_CLIENT';
type HostedExecutableTool = Tool & { pluginConfig: NonNullable<Tool['pluginConfig']> };

@Injectable()
export class ExecutionsService {
  private logs: ExecutionLog[] = [];
  private nextId = 1;

  constructor(
    @Inject(ToolsService)
    private readonly toolsService: ToolsService,
    @Optional()
    @Inject(FETCH_CLIENT)
    private readonly fetcher: Fetcher = fetch,
  ) {}

  listLogs() {
    return [...this.logs].sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime());
  }

  async execute(slug: string, input: Record<string, unknown>): Promise<ExecutionResult> {
    const tool = this.toolsService.getEnabledInternalBySlug(slug);

    if (!tool) {
      throw new NotFoundException('Tool not found');
    }

    if (tool.executionMode === 'local') {
      throw new BadRequestException('Tool runs locally. Open the local package instructions instead.');
    }

    if (tool.executionMode === 'hybrid' && !tool.pluginConfig) {
      throw new BadRequestException('Hosted demo is unavailable for this hybrid tool.');
    }

    if (!tool.pluginConfig) {
      throw new BadRequestException('Tool is not configured for hosted execution.');
    }

    const hostedTool = tool as HostedExecutableTool;
    validateInput(hostedTool, input);

    const startedAt = Date.now();

    try {
      const response = await this.callTool(hostedTool, input);

      if (!response.ok) {
        const errorText = await safeText(response);
        throw new Error(`External endpoint returned ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      const result = {
        type: hostedTool.pluginConfig.result.type,
        value: readPath(data, hostedTool.pluginConfig.result.path),
      };

      this.writeLog(hostedTool, input, 'success', startedAt);
      return result;
    } catch (error) {
      this.writeLog(hostedTool, input, 'failed', startedAt, error instanceof Error ? error.message : String(error));
      throw new InternalServerErrorException('Tool execution failed');
    }
  }

  private async callTool(tool: HostedExecutableTool, input: Record<string, unknown>) {
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      tool.pluginConfig.execution.timeoutMs ?? 30000,
    );

    try {
      return await this.fetcher(tool.pluginConfig.execution.url, {
        method: tool.pluginConfig.execution.method,
        headers: {
          'Content-Type': 'application/json',
          ...(tool.pluginConfig.execution.headers ?? {}),
        },
        body: JSON.stringify(mapBody(tool, input)),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  private writeLog(
    tool: Tool,
    input: Record<string, unknown>,
    status: ExecutionStatus,
    startedAt: number,
    errorSummary?: string,
  ) {
    this.logs.unshift({
      id: String(this.nextId++),
      toolId: tool.id,
      inputSummary: JSON.stringify(input).slice(0, 500),
      status,
      durationMs: Date.now() - startedAt,
      ...(errorSummary ? { errorSummary } : {}),
      createdAt: new Date(),
    });
  }
}

function validateInput(tool: HostedExecutableTool, input: Record<string, unknown>) {
  for (const field of tool.pluginConfig.inputs) {
    if (!field.required) {
      continue;
    }

    const value = input[field.name];
    if (value === undefined || value === null || (typeof value === 'string' && value.trim() === '')) {
      throw new BadRequestException(`${field.name} is required`);
    }
  }
}

function mapBody(tool: HostedExecutableTool, input: Record<string, unknown>) {
  const mapping = tool.pluginConfig.execution.bodyMapping;

  if (!mapping) {
    return input;
  }

  return Object.fromEntries(
    Object.entries(mapping).map(([targetKey, template]) => [targetKey, renderTemplate(template, input)]),
  );
}

function renderTemplate(template: string, input: Record<string, unknown>) {
  return template.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (_match, key: string) => String(input[key] ?? ''));
}

function readPath(data: unknown, path?: string) {
  if (!path) {
    return data;
  }

  if (!path.startsWith('$.')) {
    return data;
  }

  return path
    .slice(2)
    .split('.')
    .reduce<unknown>((current, key) => {
      if (typeof current === 'object' && current !== null && key in current) {
        return (current as Record<string, unknown>)[key];
      }

      return undefined;
    }, data);
}

async function safeText(response: Response) {
  try {
    return await response.text();
  } catch {
    return '';
  }
}
