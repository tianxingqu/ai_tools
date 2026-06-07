import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';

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

@Injectable()
export class ToolsService {
  private tools: Tool[] = [];

  constructor(private readonly categoriesService: CategoriesService) {}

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
}
