import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';

import { CategoriesService, type CategoryInput } from './categories.service';

@Controller()
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get('categories')
  listPublic() {
    return this.categoriesService.listPublic();
  }

  @Get('admin/categories')
  listAdmin() {
    return this.categoriesService.listAdmin();
  }

  @Post('admin/categories')
  create(@Body() input: CategoryInput) {
    return this.categoriesService.create(input);
  }

  @Patch('admin/categories/:id')
  update(@Param('id') id: string, @Body() input: Partial<CategoryInput>) {
    return this.categoriesService.update(id, input);
  }
}
