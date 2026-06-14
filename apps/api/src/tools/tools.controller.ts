import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';

import { AdminGuard } from '../auth/admin.guard';
import { ToolsService, type ToolInput } from './tools.service';

@Controller()
export class ToolsController {
  constructor(private readonly toolsService: ToolsService) {}

  @Get('tools')
  listPublic() {
    return this.toolsService.listPublic();
  }

  @Get('tools/:slug')
  getPublicBySlug(@Param('slug') slug: string) {
    return this.toolsService.getPublicBySlug(slug);
  }

  @Post('tools/:slug/launch')
  launch(@Param('slug') slug: string) {
    return this.toolsService.launch(slug);
  }

  @Get('admin/tools')
  @UseGuards(AdminGuard)
  listAdmin() {
    return this.toolsService.listAdmin();
  }

  @Post('admin/tools')
  @UseGuards(AdminGuard)
  create(@Body() input: ToolInput) {
    return this.toolsService.create(input);
  }
}
