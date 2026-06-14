import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';

import { CategoriesService } from '../categories/categories.service';
import { CatalogDatabase } from '../database/catalog-database';
import { ToolsService } from '../tools/tools.service';
import { ExecutionsModule } from './executions.module';

describe('ExecutionsModule', () => {
  it('compiles admin execution routes with the admin guard', async () => {
    const database = new CatalogDatabase(':memory:');
    const categories = new CategoriesService(database);
    const tools = new ToolsService(categories);
    const moduleRef = await Test.createTestingModule({
      imports: [ExecutionsModule],
    })
      .overrideProvider(CatalogDatabase)
      .useValue(database)
      .overrideProvider(CategoriesService)
      .useValue(categories)
      .overrideProvider(ToolsService)
      .useValue(tools)
      .compile();

    expect(moduleRef).toBeDefined();
    await moduleRef.close();
  });
});
