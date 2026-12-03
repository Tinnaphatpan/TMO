import { PERMISSION_ACTION_KEYS, PermissionActionKey } from '@tmo/contracts';
import {
  UserPermissionRecord,
  UserPermissionsRepository,
} from '../../src/modules/identity/permissions/user-permissions.repository';

export class FakeUserPermissionsRepository extends UserPermissionsRepository {
  private records: UserPermissionRecord[] = [];

  async findByUserId(userId: string): Promise<UserPermissionRecord[]> {
    return this.records.filter((r) => r.userId === userId);
  }

  async findAll(): Promise<UserPermissionRecord[]> {
    return [...this.records];
  }

  async replaceForUser(
    userId: string,
    permissions: Record<PermissionActionKey, boolean>,
  ): Promise<void> {
    this.records = this.records.filter((r) => r.userId !== userId);
    for (const key of PERMISSION_ACTION_KEYS) {
      this.records.push({
        userId,
        permissionKey: key,
        granted: permissions[key] === true,
      });
    }
  }
}
