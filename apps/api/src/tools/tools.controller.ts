import { Body, Controller, Get, Param, Post } from '@nestjs/common';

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

  @Get('admin/tools')
  listAdmin() {
    return this.toolsService.listAdmin();
  }

  @Post('admin/tools')
  create(@Body() input: ToolInput) {
    return this.toolsService.create(input);
  }
}
