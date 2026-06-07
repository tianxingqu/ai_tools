import { ConflictException, Inject, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { CatalogDatabase } from '../database/catalog-database';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  sortOrder: number;
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CategoryInput {
  name: string;
  slug: string;
  description: string;
  icon: string;
  sortOrder: number;
  enabled: boolean;
}

@Injectable()
export class CategoriesService {
  constructor(
    @Optional()
    @Inject(CatalogDatabase)
    public readonly database = new CatalogDatabase(':memory:', { seed: false }),
  ) {}

  listPublic() {
    return this.database
      .listCategories()
      .filter((category) => category.enabled)
      .sort((left, right) => left.sortOrder - right.sortOrder);
  }

  listAdmin() {
    return this.database.listCategories().sort((left, right) => left.sortOrder - right.sortOrder);
  }

  getById(id: string) {
    return this.database.getCategoryById(id);
  }

  create(input: CategoryInput) {
    if (this.database.getCategoryBySlug(input.slug)) {
      throw new ConflictException('Category slug already exists');
    }

    return this.database.insertCategory(input);
  }

  update(id: string, input: Partial<CategoryInput>) {
    const category = this.getById(id);

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    if (
      input.slug &&
      input.slug !== category.slug &&
      this.database.getCategoryBySlug(input.slug)
    ) {
      throw new ConflictException('Category slug already exists');
    }

    return this.database.updateCategory(id, input);
  }
}
