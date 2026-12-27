import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { CreateStaffDto, UpdateStaffDto } from './dto';
import { AdminGuard, CsrfGuard, Roles, RolesGuard, type AdminRequest } from './guards';
import { UsersService } from './users.service';

/** Gestión de cuentas del panel. Solo ADMIN. */
@Controller('admin/users')
@UseGuards(AdminGuard, RolesGuard)
@Roles('ADMIN')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  list() {
    return this.users.list();
  }

  @Post()
  @UseGuards(CsrfGuard)
  create(@Body() body: CreateStaffDto) {
    return this.users.create(body);
  }

  @Patch(':id')
  @UseGuards(CsrfGuard)
  update(@Req() req: AdminRequest, @Param('id') id: string, @Body() body: UpdateStaffDto) {
    return this.users.update(req.admin!.id, id, body);
  }
}
