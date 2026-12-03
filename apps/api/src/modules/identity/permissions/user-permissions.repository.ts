import { PermissionActionKey } from '@tmo/contracts';
import { Executor } from '../../../core/database/types';

export interface UserPermissionRecord {
  userId: string;
  permissionKey: PermissionActionKey;
  granted: boolean;
}

export abstract class UserPermissionsRepository {
  abstract findByUserId(userId: string, executor?: Executor): Promise<UserPermissionRecord[]>;
  abstract findAll(executor?: Executor): Promise<UserPermissionRecord[]>;
  abstract replaceForUser(
    userId: string,
    permissions: Record<PermissionActionKey, boolean>,
    executor?: Executor,
  ): Promise<void>;
}
