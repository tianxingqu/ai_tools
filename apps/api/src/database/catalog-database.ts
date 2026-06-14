import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { parseToolRuntimeConfig } from '@ai-tools/shared';

import type { Category, CategoryInput } from '../categories/categories.service';
import type { Tool, ToolInput } from '../tools/tools.service';

const createCategoriesTableSql = `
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
`;

const createToolsTableSql = `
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
    executionMode TEXT NOT NULL DEFAULT 'hosted',
    pluginConfig TEXT,
    demoConfig TEXT,
    distributionConfig TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL,
    FOREIGN KEY(categoryId) REFERENCES categories(id)
  );
`;

export interface CatalogDatabaseOptions {
  seed?: boolean;
}

export class CatalogDatabase {
  private readonly database: DatabaseSync;

  constructor(path = process.env.SQLITE_PATH ?? 'data/ai-tools-lab.sqlite', options: CatalogDatabaseOptions = {}) {
    if (path !== ':memory:') {
      mkdirSync(dirname(path), { recursive: true });
    }

    this.database = new DatabaseSync(path);
    this.database.exec(`${createCategoriesTableSql}${createToolsTableSql}`);
    this.ensureToolRuntimeColumns();
    if (options.seed !== false) {
      this.seedDefaultCatalog();
    }
  }

  private ensureToolRuntimeColumns() {
    const columns = this.database.prepare('PRAGMA table_info(tools)').all() as Array<{ name: string }>;
    const columnNames = new Set(columns.map((column) => column.name));

    if (!columnNames.has('executionMode')) {
      this.database.exec("ALTER TABLE tools ADD COLUMN executionMode TEXT NOT NULL DEFAULT 'hosted'");
    }
    if (!columnNames.has('demoConfig')) {
      this.database.exec('ALTER TABLE tools ADD COLUMN demoConfig TEXT');
    }
    if (!columnNames.has('distributionConfig')) {
      this.database.exec('ALTER TABLE tools ADD COLUMN distributionConfig TEXT');
    }

    this.ensurePluginConfigCanBeNull();
  }

  private ensurePluginConfigCanBeNull() {
    const columns = this.database.prepare('PRAGMA table_info(tools)').all() as Array<{ name: string; notnull: number }>;
    const pluginConfigColumn = columns.find((column) => column.name === 'pluginConfig');

    if (!pluginConfigColumn?.notnull) {
      return;
    }

    this.database.exec(`
      ALTER TABLE tools RENAME TO tools_legacy_plugin_config;
      ${createToolsTableSql}
      INSERT INTO tools (
        id, name, slug, description, icon, categoryId, tags, featured, sortOrder, enabled,
        version, reviewStatus, publisherId, executionMode, pluginConfig, demoConfig, distributionConfig, createdAt, updatedAt
      )
      SELECT
        id, name, slug, description, icon, categoryId, tags, featured, sortOrder, enabled,
        version, reviewStatus, publisherId, executionMode, pluginConfig, demoConfig, distributionConfig, createdAt, updatedAt
      FROM tools_legacy_plugin_config;
      DROP TABLE tools_legacy_plugin_config;
    `);
  }

  private seedDefaultCatalog() {
    const videoCategory =
      this.getCategoryBySlug('video') ??
      this.insertCategory({
        name: '视频',
        slug: 'video',
        description: '视频处理、剪辑、抽帧和本地媒体工具',
        icon: 'video',
        sortOrder: 10,
        enabled: true,
      });

    if (!this.getToolBySlug('local-video-toolkit')) {
      this.insertTool({
        name: '本地视频切割与抽帧工具',
        slug: 'local-video-toolkit',
        description: '本地运行的视频切割、并发抽帧和可选合并工具，适合长直播录屏和课程录屏拆分。',
        icon: 'video',
        categoryId: videoCategory.id,
        tags: ['video', 'local', 'ffmpeg', 'screen-recording'],
        featured: true,
        sortOrder: 1,
        enabled: true,
        version: '0.1.0',
        executionMode: 'hybrid',
        demoConfig: {
          enabled: false,
          description: '当前版本优先支持本地真实视频处理；平台演示后续使用小样例视频实现。',
          limitations: ['真实视频处理在本机运行', '需要本地安装 FFmpeg/FFprobe'],
        },
        distributionConfig: {
          type: 'local-package',
          packagePath: 'tools/local-video-toolkit',
          readmePath: 'tools/local-video-toolkit/README.md',
          startCommand: 'tools/local-video-toolkit/start.bat',
          expectedLocalUrl: 'http://127.0.0.1:7860',
          requirements: ['Python 3.9+', 'FFmpeg', 'FFprobe'],
          supportedPlatforms: ['Windows'],
        },
      });
    }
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
    const runtime = parseToolRuntimeConfig({
      executionMode: input.executionMode ?? 'hosted',
      pluginConfig: input.pluginConfig,
      demoConfig: input.demoConfig,
      distributionConfig: input.distributionConfig,
    });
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
      ...runtime,
      createdAt: now,
      updatedAt: now,
    };

    this.database
      .prepare(
        `INSERT INTO tools (
          id, name, slug, description, icon, categoryId, tags, featured, sortOrder, enabled,
          version, reviewStatus, publisherId, executionMode, pluginConfig, demoConfig, distributionConfig, createdAt, updatedAt
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
        tool.executionMode,
        tool.pluginConfig ? JSON.stringify(tool.pluginConfig) : null,
        tool.demoConfig ? JSON.stringify(tool.demoConfig) : null,
        tool.distributionConfig ? JSON.stringify(tool.distributionConfig) : null,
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
  executionMode: Tool['executionMode'];
  pluginConfig: string | null;
  demoConfig: string | null;
  distributionConfig: string | null;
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
  const runtime = parseToolRuntimeConfig({
    executionMode: row.executionMode ?? 'hosted',
    ...(row.pluginConfig ? { pluginConfig: JSON.parse(row.pluginConfig) } : {}),
    ...(row.demoConfig ? { demoConfig: JSON.parse(row.demoConfig) } : {}),
    ...(row.distributionConfig ? { distributionConfig: JSON.parse(row.distributionConfig) } : {}),
  });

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
    ...runtime,
    createdAt: new Date(row.createdAt),
    updatedAt: new Date(row.updatedAt),
  };
}
