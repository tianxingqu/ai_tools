import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';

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
  private categories: Category[] = [];
  private nextId = 1;

  listPublic() {
    return this.categories
      .filter((category) => category.enabled)
      .sort((left, right) => left.sortOrder - right.sortOrder);
  }

  listAdmin() {
    return [...this.categories].sort((left, right) => left.sortOrder - right.sortOrder);
  }

  getById(id: string) {
    return this.categories.find((category) => category.id === id);
  }

  create(input: CategoryInput) {
    if (this.categories.some((category) => category.slug === input.slug)) {
      throw new ConflictException('Category slug already exists');
    }

    const now = new Date();
    const category: Category = {
      id: String(this.nextId++),
      ...input,
      createdAt: now,
      updatedAt: now,
    };

    this.categories.push(category);
    return category;
  }

  update(id: string, input: Partial<CategoryInput>) {
    const category = this.getById(id);

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    if (
      input.slug &&
      input.slug !== category.slug &&
      this.categories.some((candidate) => candidate.slug === input.slug)
    ) {
      throw new ConflictException('Category slug already exists');
    }

    Object.assign(category, input, { updatedAt: new Date() });
    return category;
  }
}
