import { Body, Controller, Post } from '@nestjs/common';

import { AuthService, type LoginInput } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  login(@Body() input: LoginInput) {
    return this.authService.login(input);
  }
}
