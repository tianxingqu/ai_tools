import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import type { Category, CategoryInput } from '../categories/categories.service';
import type { Tool, ToolInput } from '../tools/tools.service';
import { parsePluginConfig } from '@ai-tools/shared';

export class CatalogDatabase {
  private readonly database: DatabaseSync;

  constructor(path = process.env.SQLITE_PATH ?? 'data/ai-tools-lab.sqlite') {
    if (path !== ':memory:') {
      mkdirSync(dirname(path), { recursive: true });
    }

    this.database = new DatabaseSync(path);
    this.database.exec(`
      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        description TEXT NOT NULL,
        icon TEXT NOT NULL,
        sortOrder INTEGER NOT NULL,
        enabled INTEGER NOT NULL,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS tools (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        description TEXT NOT NULL,
        icon TEXT NOT NULL,
        categoryId TEXT NOT NULL,
        tags TEXT NOT NULL,
        featured INTEGER NOT NULL,
        sortOrder INTEGER NOT NULL,
        enabled INTEGER NOT NULL,
        version TEXT NOT NULL,
        reviewStatus TEXT NOT NULL,
        publisherId TEXT,
        pluginConfig TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL,
        FOREIGN KEY(categoryId) REFERENCES categories(id)
      );
    `);
  }

  listCategories(): Category[] {
    return this.database
      .prepare('SELECT * FROM categories ORDER BY sortOrder ASC')
      .all()
      .map((row) => mapCategory(row as unknown as CategoryRow));
  }

  getCategoryById(id: string): Category | undefined {
    const row = this.database.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    return row ? mapCategory(row as unknown as CategoryRow) : undefined;
  }

  getCategoryBySlug(slug: string): Category | undefined {
    const row = this.database.prepare('SELECT * FROM categories WHERE slug = ?').get(slug);
    return row ? mapCategory(row as unknown as CategoryRow) : undefined;
  }

  insertCategory(input: CategoryInput): Category {
    const now = new Date();
    const category: Category = {
      id: crypto.randomUUID(),
      ...input,
      createdAt: now,
      updatedAt: now,
    };

    this.database
      .prepare(
        `INSERT INTO categories (id, name, slug, description, icon, sortOrder, enabled, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        category.id,
        category.name,
        category.slug,
        category.description,
        category.icon,
        category.sortOrder,
        category.enabled ? 1 : 0,
        category.createdAt.toISOString(),
        category.updatedAt.toISOString(),
      );

    return category;
  }

  updateCategory(id: string, input: Partial<CategoryInput>): Category | undefined {
    const category = this.getCategoryById(id);
    if (!category) {
      return undefined;
    }

    const next = { ...category, ...input, updatedAt: new Date() };
    this.database
      .prepare(
        `UPDATE categories
         SET name = ?, slug = ?, description = ?, icon = ?, sortOrder = ?, enabled = ?, updatedAt = ?
         WHERE id = ?`,
      )
      .run(
        next.name,
        next.slug,
        next.description,
        next.icon,
        next.sortOrder,
        next.enabled ? 1 : 0,
        next.updatedAt.toISOString(),
        next.id,
      );

    return next;
  }

  listTools(): Tool[] {
    return this.database
      .prepare('SELECT * FROM tools ORDER BY sortOrder ASC')
      .all()
      .map((row) => mapTool(row as unknown as ToolRow));
  }

  getToolBySlug(slug: string): Tool | undefined {
    const row = this.database.prepare('SELECT * FROM tools WHERE slug = ?').get(slug);
    return row ? mapTool(row as unknown as ToolRow) : undefined;
  }

  insertTool(input: ToolInput): Tool {
    const now = new Date();
    const tool: Tool = {
      id: crypto.randomUUID(),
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

    this.database
      .prepare(
        `INSERT INTO tools (
          id, name, slug, description, icon, categoryId, tags, featured, sortOrder, enabled,
          version, reviewStatus, publisherId, pluginConfig, createdAt, updatedAt
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        tool.id,
        tool.name,
        tool.slug,
        tool.description,
        tool.icon,
        tool.categoryId,
        JSON.stringify(tool.tags),
        tool.featured ? 1 : 0,
        tool.sortOrder,
        tool.enabled ? 1 : 0,
        tool.version,
        tool.reviewStatus,
        tool.publisherId ?? null,
        JSON.stringify(tool.pluginConfig),
        tool.createdAt.toISOString(),
        tool.updatedAt.toISOString(),
      );

    return tool;
  }
}

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  sortOrder: number;
  enabled: number;
  createdAt: string;
  updatedAt: string;
}

interface ToolRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  categoryId: string;
  tags: string;
  featured: number;
  sortOrder: number;
  enabled: number;
  version: string;
  reviewStatus: Tool['reviewStatus'];
  publisherId: string | null;
  pluginConfig: string;
  createdAt: string;
  updatedAt: string;
}

function mapCategory(row: CategoryRow): Category {
  return {
    ...row,
    enabled: row.enabled === 1,
    createdAt: new Date(row.createdAt),
    updatedAt: new Date(row.updatedAt),
  };
}

function mapTool(row: ToolRow): Tool {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    icon: row.icon,
    categoryId: row.categoryId,
    tags: JSON.parse(row.tags) as string[],
    sortOrder: row.sortOrder,
    version: row.version,
    reviewStatus: row.reviewStatus,
    featured: row.featured === 1,
    enabled: row.enabled === 1,
    ...(row.publisherId ? { publisherId: row.publisherId } : {}),
    pluginConfig: parsePluginConfig(JSON.parse(row.pluginConfig)),
    createdAt: new Date(row.createdAt),
    updatedAt: new Date(row.updatedAt),
  };
}
