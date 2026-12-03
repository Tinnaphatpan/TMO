import { Inject, Injectable } from '@nestjs/common';
import * as sql from 'mssql';
import { PERMISSION_ACTION_KEYS, PermissionActionKey } from '@tmo/contracts';
import { DB_POOL } from '../../../core/database/database.tokens';
import { Executor, request } from '../../../core/database/types';
import {
  UserPermissionRecord,
  UserPermissionsRepository,
} from './user-permissions.repository';

interface UserPermissionRow {
  UserId: string;
  PermissionKey: string;
  Granted: boolean;
}

const VALID_KEYS = new Set<string>(PERMISSION_ACTION_KEYS);

function toRecord(row: UserPermissionRow): UserPermissionRecord | null {
  if (!VALID_KEYS.has(row.PermissionKey)) return null;
  return {
    userId: row.UserId,
    permissionKey: row.PermissionKey as PermissionActionKey,
    granted: Boolean(row.Granted),
  };
}

@Injectable()
export class MssqlUserPermissionsRepository extends UserPermissionsRepository {
  constructor(@Inject(DB_POOL) private readonly pool: sql.ConnectionPool) {
    super();
  }

  private exec(executor?: Executor): Executor {
    return executor ?? this.pool;
  }

  async findByUserId(userId: string, executor?: Executor): Promise<UserPermissionRecord[]> {
    const result = await request(this.exec(executor))
      .input('userId', sql.UniqueIdentifier, userId)
      .query<UserPermissionRow>(
        'SELECT UserId, PermissionKey, Granted FROM UserPermission WHERE UserId = @userId',
      );
    return result.recordset
      .map(toRecord)
      .filter((r): r is UserPermissionRecord => r !== null);
  }

  async findAll(executor?: Executor): Promise<UserPermissionRecord[]> {
    const result = await request(this.exec(executor)).query<UserPermissionRow>(
      'SELECT UserId, PermissionKey, Granted FROM UserPermission',
    );
    return result.recordset
      .map(toRecord)
      .filter((r): r is UserPermissionRecord => r !== null);
  }

  async replaceForUser(
    userId: string,
    permissions: Record<PermissionActionKey, boolean>,
    executor?: Executor,
  ): Promise<void> {
    const exec = this.exec(executor);
    await request(exec)
      .input('userId', sql.UniqueIdentifier, userId)
      .query('DELETE FROM UserPermission WHERE UserId = @userId');

    for (const key of PERMISSION_ACTION_KEYS) {
      await request(exec)
        .input('userId', sql.UniqueIdentifier, userId)
        .input('permissionKey', sql.VarChar(80), key)
        .input('granted', sql.Bit, permissions[key] ? 1 : 0)
        .query(
          'INSERT INTO UserPermission (UserId, PermissionKey, Granted) VALUES (@userId, @permissionKey, @granted)',
        );
    }
  }
}
