import { Injectable, NotFoundException } from '@nestjs/common';
import {
  getDefaultPermissionsForRole,
  PERMISSION_ACTION_KEYS,
  PermissionActionKey,
} from '@tmo/contracts';
import { AuditLogRepository } from '../../../../core/audit/audit-log.repository';
import { TransactionRunner } from '../../../../core/database/transaction-runner';
import { UserPermissionsRepository } from '../../../identity/permissions/user-permissions.repository';
import { UsersRepository } from '../../../identity/users/users.repository';

export interface UpdateMemberPermissionsInput {
  userId: string;
  actorId: string;
  permissions: Partial<Record<PermissionActionKey, boolean>>;
}

function normalizePermissions(
  input: Partial<Record<PermissionActionKey, boolean>>,
): Record<PermissionActionKey, boolean> {
  const result = {} as Record<PermissionActionKey, boolean>;
  for (const key of PERMISSION_ACTION_KEYS) {
    result[key] = input[key] === true;
  }
  return result;
}

@Injectable()
export class UpdateMemberPermissionsUseCase {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly userPermissionsRepository: UserPermissionsRepository,
    private readonly auditLogRepository: AuditLogRepository,
    private readonly transactionRunner: TransactionRunner,
  ) {}

  async execute(input: UpdateMemberPermissionsInput): Promise<Record<PermissionActionKey, boolean>> {
    const user = await this.usersRepository.findById(input.userId);
    if (!user) {
      throw new NotFoundException('ไม่พบผู้ใช้นี้');
    }

    const existing = await this.userPermissionsRepository.findByUserId(user.id);
    const before: Record<PermissionActionKey, boolean> =
      existing.length > 0
        ? existing.reduce(
            (acc, r) => ({ ...acc, [r.permissionKey]: r.granted }),
            { ...getDefaultPermissionsForRole(user.role) },
          )
        : getDefaultPermissionsForRole(user.role);

    const after = normalizePermissions(input.permissions);
    const changes = PERMISSION_ACTION_KEYS.filter((k) => before[k] !== after[k]).map((k) => ({
      fieldName: k,
      oldValue: String(before[k]),
      newValue: String(after[k]),
    }));

    await this.transactionRunner.run(async (tx) => {
      await this.userPermissionsRepository.replaceForUser(user.id, after, tx);
      if (changes.length > 0) {
        await this.auditLogRepository.create(
          {
            action: 'MEMBER_PERMISSIONS_UPDATED',
            entityType: 'User',
            entityId: user.id,
            changes,
            performedBy: input.actorId,
          },
          tx,
        );
      }
    });

    return after;
  }
}
