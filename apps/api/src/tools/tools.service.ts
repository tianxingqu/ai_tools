import { existsSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve } from 'node:path';
import { spawn } from 'node:child_process';

import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException, Optional } from '@nestjs/common';

import {
  parseToolRuntimeConfig,
  toPublicToolRuntimeConfig,
  type ExecutionMode,
  type ToolDemoConfig,
  type ToolDistributionConfig,
  type ToolPluginConfig,
} from '@ai-tools/shared';

import { CategoriesService } from '../categories/categories.service';

export type ReviewStatus = 'draft' | 'approved' | 'rejected';

export interface Tool {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  categoryId: string;
  tags: string[];
  featured: boolean;
  sortOrder: number;
  enabled: boolean;
  version: string;
  reviewStatus: ReviewStatus;
  publisherId?: string;
  executionMode: ExecutionMode;
  pluginConfig?: ToolPluginConfig;
  demoConfig?: ToolDemoConfig;
  distributionConfig?: ToolDistributionConfig;
  createdAt: Date;
  updatedAt: Date;
}

export interface ToolInput {
  name: string;
  slug: string;
  description: string;
  icon: string;
  categoryId: string;
  tags: string[];
  featured: boolean;
  sortOrder: number;
  enabled: boolean;
  version: string;
  reviewStatus?: ReviewStatus;
  publisherId?: string;
  executionMode?: ExecutionMode;
  pluginConfig?: unknown;
  demoConfig?: unknown;
  distributionConfig?: unknown;
}

export interface LocalToolLaunchResult {
  status: 'starting';
  url: string;
  message: string;
}

export type LocalToolLauncher = (commandPath: string, workingDirectory: string) => void | Promise<void>;

export const LOCAL_TOOL_LAUNCHER = 'LOCAL_TOOL_LAUNCHER';
export const WORKSPACE_ROOT = 'WORKSPACE_ROOT';

@Injectable()
export class ToolsService {
  private tools: Tool[] = [];

  constructor(
    @Inject(CategoriesService)
    private readonly categoriesService: CategoriesService,
    @Optional()
    @Inject(LOCAL_TOOL_LAUNCHER)
    private readonly launchProcess: LocalToolLauncher = defaultLocalToolLauncher,
    @Optional()
    @Inject(WORKSPACE_ROOT)
    private readonly workspaceRoot = process.cwd(),
  ) {}

  listPublic() {
    return this.categoriesService.database
      .listTools()
      .filter((tool) => tool.enabled)
      .sort((left, right) => {
        if (left.featured !== right.featured) {
          return left.featured ? -1 : 1;
        }

        return left.sortOrder - right.sortOrder;
      })
      .map((tool) => ({
        ...tool,
        ...toPublicToolRuntimeConfig(tool),
      }));
  }

  listAdmin() {
    return this.categoriesService.database.listTools().sort((left, right) => left.sortOrder - right.sortOrder);
  }

  getPublicBySlug(slug: string) {
    const tool = this.categoriesService.database.getToolBySlug(slug);

    if (!tool || !tool.enabled) {
      return undefined;
    }

    return {
      ...tool,
      ...toPublicToolRuntimeConfig(tool),
    };
  }

  getEnabledInternalBySlug(slug: string) {
    const tool = this.categoriesService.database.getToolBySlug(slug);
    return tool?.enabled ? tool : undefined;
  }

  create(input: ToolInput) {
    if (this.categoriesService.database.getToolBySlug(input.slug)) {
      throw new ConflictException('Tool slug already exists');
    }

    if (!this.categoriesService.getById(input.categoryId)) {
      throw new NotFoundException('Category not found');
    }

    const runtime = parseToolRuntimeConfig({
      executionMode: input.executionMode ?? 'hosted',
      pluginConfig: input.pluginConfig,
      demoConfig: input.demoConfig,
      distributionConfig: input.distributionConfig,
    });

    return this.categoriesService.database.insertTool({
      ...input,
      ...runtime,
    });
  }

  async launch(slug: string): Promise<LocalToolLaunchResult> {
    const tool = this.getEnabledInternalBySlug(slug);

    if (!tool) {
      throw new NotFoundException('Tool not found');
    }

    if (tool.executionMode === 'hosted') {
      throw new BadRequestException('Tool is not configured for local launch');
    }

    const distribution = tool.distributionConfig;
    if (distribution?.type !== 'local-package') {
      throw new BadRequestException('Tool is not configured for local launch');
    }

    if (!distribution.startCommand || !distribution.expectedLocalUrl) {
      throw new BadRequestException('Local launch requires startCommand and expectedLocalUrl');
    }

    const commandPath = resolve(this.workspaceRoot, distribution.startCommand);
    const toolsRoot = resolve(this.workspaceRoot, 'tools');
    const relativeCommandPath = relative(toolsRoot, commandPath);

    if (relativeCommandPath.startsWith('..') || isAbsolute(relativeCommandPath)) {
      throw new BadRequestException('Local launch command must stay inside tools');
    }

    if (!existsSync(commandPath)) {
      throw new BadRequestException('Local launch command does not exist');
    }

    await this.launchProcess(commandPath, dirname(commandPath));

    return {
      status: 'starting',
      url: distribution.expectedLocalUrl,
      message: 'Local tool launch requested',
    };
  }
}

function defaultLocalToolLauncher(commandPath: string, workingDirectory: string) {
  const child =
    process.platform === 'win32'
      ? spawn('cmd.exe', ['/c', 'start', '', commandPath], {
          cwd: workingDirectory,
          detached: true,
          stdio: 'ignore',
          windowsHide: true,
        })
      : spawn(commandPath, [], {
          cwd: workingDirectory,
          detached: true,
          stdio: 'ignore',
        });

  child.unref();
}
