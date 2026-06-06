import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';

import {
  parsePluginConfig,
  toPublicPluginConfig,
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
  pluginConfig: ToolPluginConfig;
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
  pluginConfig: unknown;
}

@Injectable()
export class ToolsService {
  private tools: Tool[] = [];
  private nextId = 1;

  constructor(private readonly categoriesService: CategoriesService) {}

  listPublic() {
    return this.tools
      .filter((tool) => tool.enabled)
      .sort((left, right) => {
        if (left.featured !== right.featured) {
          return left.featured ? -1 : 1;
        }

        return left.sortOrder - right.sortOrder;
      })
      .map((tool) => ({
        ...tool,
        pluginConfig: toPublicPluginConfig(tool.pluginConfig),
      }));
  }

  listAdmin() {
    return [...this.tools].sort((left, right) => left.sortOrder - right.sortOrder);
  }

  getPublicBySlug(slug: string) {
    const tool = this.tools.find((candidate) => candidate.slug === slug && candidate.enabled);

    if (!tool) {
      return undefined;
    }

    return {
      ...tool,
      pluginConfig: toPublicPluginConfig(tool.pluginConfig),
    };
  }

  getEnabledInternalBySlug(slug: string) {
    return this.tools.find((candidate) => candidate.slug === slug && candidate.enabled);
  }

  create(input: ToolInput) {
    if (this.tools.some((tool) => tool.slug === input.slug)) {
      throw new ConflictException('Tool slug already exists');
    }

    if (!this.categoriesService.getById(input.categoryId)) {
      throw new NotFoundException('Category not found');
    }

    const now = new Date();
    const tool: Tool = {
      id: String(this.nextId++),
      name: input.name,
      slug: input.slug,
      description: input.description,
      icon: input.icon,
      categoryId: input.categoryId,
      tags: input.tags,
      featured: input.featured,
      sortOrder: input.sortOrder,
      enabled: input.enabled,
      version: input.version,
      reviewStatus: input.reviewStatus ?? 'approved',
      ...(input.publisherId ? { publisherId: input.publisherId } : {}),
      pluginConfig: parsePluginConfig(input.pluginConfig),
      createdAt: now,
      updatedAt: now,
    };

    this.tools.push(tool);
    return tool;
  }
}
