import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import {
  MemberPermissionUserDto,
  PERMISSION_ACTION_KEYS,
  PermissionActionKey,
  Role,
} from '@tmo/contracts';
import { AuditLogRepository } from '../../../../core/audit/audit-log.repository';
import { AppConfig } from '../../../../core/config/configuration';
import { TransactionRunner } from '../../../../core/database/transaction-runner';
import { isUniqueViolation } from '../../../../core/http/sql-error.util';
import { UserPermissionsRepository } from '../../../identity/permissions/user-permissions.repository';
import { UsersRepository } from '../../../identity/users/users.repository';
import { SchoolsRepository } from '../../../roster/schools/schools.repository';

export interface CreateMemberUserInput {
  username: string;
  displayName?: string;
  password: string;
  role: Role;
  schoolId?: string | null;
  permissions: Partial<Record<PermissionActionKey, boolean>>;
  actorId: string;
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
export class CreateMemberUserUseCase {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly userPermissionsRepository: UserPermissionsRepository,
    private readonly schoolsRepository: SchoolsRepository,
    private readonly auditLogRepository: AuditLogRepository,
    private readonly transactionRunner: TransactionRunner,
    private readonly configService: ConfigService<AppConfig, true>,
  ) {}

  async execute(input: CreateMemberUserInput): Promise<MemberPermissionUserDto> {
    const username = input.username.trim();
    if (!username) {
      throw new BadRequestException('กรุณาระบุชื่อผู้ใช้');
    }
    const displayName = (input.displayName ?? '').trim() || username;

    let schoolId: string | null = null;
    let schoolName: string | null = null;
    if (input.role === 'TEAM_LEADER') {
      if (!input.schoolId) {
        throw new BadRequestException('กรุณาเลือกศูนย์ศึกษาสำหรับหัวหน้าทีม');
      }
      const school = await this.schoolsRepository.findById(input.schoolId);
      if (!school) {
        throw new NotFoundException('ไม่พบศูนย์ศึกษานี้');
      }
      schoolId = school.id;
      schoolName = school.name;
    }

    const rounds = this.configService.get('bcryptSaltRounds', { infer: true });
    const passwordHash = await bcrypt.hash(input.password, rounds);
    const normalizedPermissions = normalizePermissions(input.permissions);
    const grantedKeys = PERMISSION_ACTION_KEYS.filter((k) => normalizedPermissions[k]);

    try {
      const created = await this.transactionRunner.run(async (tx) => {
        const user = await this.usersRepository.create(
          {
            username,
            displayName,
            passwordHash,
            role: input.role,
            schoolId,
          },
          tx,
        );

        await this.userPermissionsRepository.replaceForUser(user.id, normalizedPermissions, tx);

        await this.auditLogRepository.create(
          {
            action: 'MEMBER_USER_CREATED',
            entityType: 'User',
            entityId: user.id,
            changes: [
              { fieldName: 'username', oldValue: null, newValue: user.username },
              { fieldName: 'role', oldValue: null, newValue: user.role },
              { fieldName: 'permissions', oldValue: null, newValue: grantedKeys.join(',') },
            ],
            performedBy: input.actorId,
          },
          tx,
        );

        return user;
      });

      return {
        id: created.id,
        username: created.username,
        displayName: created.displayName,
        role: created.role,
        schoolId: created.schoolId,
        schoolName,
        hasCustomPermissions: true,
        permissions: normalizedPermissions,
      };
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictException('ชื่อผู้ใช้นี้มีอยู่แล้ว');
      }
      throw err;
    }
  }
}
