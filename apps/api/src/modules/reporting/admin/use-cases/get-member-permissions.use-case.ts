import { Injectable } from '@nestjs/common';
import {
  getDefaultPermissionsForRole,
  MemberPermissionMatrixDto,
  PERMISSION_ACTION_KEYS,
  PERMISSION_ACTIONS,
  PermissionActionKey,
} from '@tmo/contracts';
import { UserPermissionsRepository } from '../../../identity/permissions/user-permissions.repository';
import { UsersRepository } from '../../../identity/users/users.repository';
import { SchoolsRepository } from '../../../roster/schools/schools.repository';

@Injectable()
export class GetMemberPermissionsUseCase {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly userPermissionsRepository: UserPermissionsRepository,
    private readonly schoolsRepository: SchoolsRepository,
  ) {}

  async execute(): Promise<MemberPermissionMatrixDto> {
    const [users, records, schools] = await Promise.all([
      this.usersRepository.findAll(),
      this.userPermissionsRepository.findAll(),
      this.schoolsRepository.findAll(),
    ]);

    const schoolNames = new Map(schools.map((s) => [s.id, s.name]));
    const byUser = new Map<string, Map<PermissionActionKey, boolean>>();
    for (const r of records) {
      let map = byUser.get(r.userId);
      if (!map) {
        map = new Map();
        byUser.set(r.userId, map);
      }
      map.set(r.permissionKey, r.granted);
    }

    return {
      actions: PERMISSION_ACTIONS,
      users: users.map((u) => {
        const stored = byUser.get(u.id);
        const defaults = getDefaultPermissionsForRole(u.role);
        const permissions = { ...defaults };
        if (stored && stored.size > 0) {
          for (const key of PERMISSION_ACTION_KEYS) {
            if (stored.has(key)) {
              permissions[key] = stored.get(key) === true;
            }
          }
        }
        return {
          id: u.id,
          username: u.username,
          displayName: u.displayName,
          role: u.role,
          schoolId: u.schoolId,
          schoolName: u.schoolId ? (schoolNames.get(u.schoolId) ?? null) : null,
          hasCustomPermissions: Boolean(stored && stored.size > 0),
          permissions,
        };
      }),
    };
  }
}
