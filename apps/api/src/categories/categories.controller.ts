import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';

import { AdminGuard } from '../auth/admin.guard';
import { CategoriesService, type CategoryInput } from './categories.service';

@Controller()
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get('categories')
  listPublic() {
    return this.categoriesService.listPublic();
  }

  @Get('admin/categories')
  @UseGuards(AdminGuard)
  listAdmin() {
    return this.categoriesService.listAdmin();
  }

  @Post('admin/categories')
  @UseGuards(AdminGuard)
  create(@Body() input: CategoryInput) {
    return this.categoriesService.create(input);
  }

  @Patch('admin/categories/:id')
  @UseGuards(AdminGuard)
  update(@Param('id') id: string, @Body() input: Partial<CategoryInput>) {
    return this.categoriesService.update(id, input);
  }
}
