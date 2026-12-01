import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../../core/security/guards/auth.guard';
import { RolesGuard } from '../../../core/security/guards/roles.guard';
import { Roles } from '../../../core/security/decorators/roles.decorator';
import {
  GetPermissionMatrixUseCase,
  PermissionMatrixRow,
} from './use-cases/get-permission-matrix.use-case';

@Controller('admin/permissions')
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminPermissionsController {
  constructor(private readonly getPermissionMatrix: GetPermissionMatrixUseCase) {}

  @Get()
  list(): Promise<PermissionMatrixRow[]> {
    return this.getPermissionMatrix.execute();
  }
}
