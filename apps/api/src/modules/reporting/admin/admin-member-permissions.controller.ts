import { Body, Controller, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import {
  MemberPermissionMatrixDto,
  MemberPermissionUserDto,
  PermissionActionKey,
} from '@tmo/contracts';
import { CurrentUser } from '../../../core/security/decorators/current-user.decorator';
import { Roles } from '../../../core/security/decorators/roles.decorator';
import { AuthGuard } from '../../../core/security/guards/auth.guard';
import { RolesGuard } from '../../../core/security/guards/roles.guard';
import { User } from '../../../domain/entities';
import {
  CreateMemberUserDto,
  UpdateMemberPermissionsDto,
} from './dto/member-permissions.dto';
import { CreateMemberUserUseCase } from './use-cases/create-member-user.use-case';
import { GetMemberPermissionsUseCase } from './use-cases/get-member-permissions.use-case';
import { UpdateMemberPermissionsUseCase } from './use-cases/update-member-permissions.use-case';

@Controller('admin/member-permissions')
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminMemberPermissionsController {
  constructor(
    private readonly getMemberPermissions: GetMemberPermissionsUseCase,
    private readonly createMemberUser: CreateMemberUserUseCase,
    private readonly updateMemberPermissions: UpdateMemberPermissionsUseCase,
  ) {}

  @Get()
  list(): Promise<MemberPermissionMatrixDto> {
    return this.getMemberPermissions.execute();
  }

  @Post('users')
  create(
    @CurrentUser() actor: User,
    @Body() dto: CreateMemberUserDto,
  ): Promise<MemberPermissionUserDto> {
    return this.createMemberUser.execute({
      username: dto.username,
      displayName: dto.displayName,
      password: dto.password,
      role: dto.role,
      schoolId: dto.schoolId ?? null,
      permissions: dto.permissions,
      actorId: actor.id,
    });
  }

  @Put('users/:id')
  async update(
    @Param('id') id: string,
    @CurrentUser() actor: User,
    @Body() dto: UpdateMemberPermissionsDto,
  ): Promise<{ permissions: Record<PermissionActionKey, boolean> }> {
    const permissions = await this.updateMemberPermissions.execute({
      userId: id,
      actorId: actor.id,
      permissions: dto.permissions,
    });
    return { permissions };
  }
}
