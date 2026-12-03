import { Global, Module } from '@nestjs/common';
import { UsersRepository } from './users.repository';
import { MssqlUsersRepository } from './users.repository.mssql';
import { UserPermissionsRepository } from '../permissions/user-permissions.repository';
import { MssqlUserPermissionsRepository } from '../permissions/user-permissions.repository.mssql';

@Global()
@Module({
  providers: [
    { provide: UsersRepository, useClass: MssqlUsersRepository },
    { provide: UserPermissionsRepository, useClass: MssqlUserPermissionsRepository },
  ],
  exports: [UsersRepository, UserPermissionsRepository],
})
export class UsersModule {}
