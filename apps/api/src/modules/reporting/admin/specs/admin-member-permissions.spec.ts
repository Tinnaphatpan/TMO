import request from 'supertest';
import { ConfigService } from '@nestjs/config';
import { getDefaultPermissionsForRole } from '@tmo/contracts';
import { ApiTestApp, createApiTestApp } from '../../../../../test/fakes/api-test-app';
import { makeUser } from '../../../../../test/fakes/fake-users.repository';
import { FakeUserPermissionsRepository } from '../../../../../test/fakes/fake-user-permissions.repository';
import { FakeSchoolsRepository } from '../../../../../test/fakes/fake-schools.repository';
import { FakeAuditLogRepository } from '../../../../../test/fakes/fake-audit-log.repository';
import { FakeTransactionRunner } from '../../../../../test/fakes/fake-transaction-runner';
import { UserPermissionsRepository } from '../../../identity/permissions/user-permissions.repository';
import { SchoolsRepository } from '../../../roster/schools/schools.repository';
import { AuditLogRepository } from '../../../../core/audit/audit-log.repository';
import { TransactionRunner } from '../../../../core/database/transaction-runner';
import { AdminMemberPermissionsController } from '../admin-member-permissions.controller';
import { GetMemberPermissionsUseCase } from '../use-cases/get-member-permissions.use-case';
import { CreateMemberUserUseCase } from '../use-cases/create-member-user.use-case';
import { UpdateMemberPermissionsUseCase } from '../use-cases/update-member-permissions.use-case';

describe('AdminMemberPermissionsController (HTTP)', () => {
  let api: ApiTestApp;
  let permissionsRepo: FakeUserPermissionsRepository;
  let schoolsRepo: FakeSchoolsRepository;
  let auditRepo: FakeAuditLogRepository;

  beforeEach(async () => {
    permissionsRepo = new FakeUserPermissionsRepository();
    schoolsRepo = new FakeSchoolsRepository();
    auditRepo = new FakeAuditLogRepository();

    api = await createApiTestApp({
      controllers: [AdminMemberPermissionsController],
      providers: [
        { provide: UserPermissionsRepository, useValue: permissionsRepo },
        { provide: SchoolsRepository, useValue: schoolsRepo },
        { provide: AuditLogRepository, useValue: auditRepo },
        { provide: TransactionRunner, useClass: FakeTransactionRunner },
        { provide: ConfigService, useValue: { get: () => 4 } },
        GetMemberPermissionsUseCase,
        CreateMemberUserUseCase,
        UpdateMemberPermissionsUseCase,
      ],
    });
  });

  afterEach(() => api.app.close());

  const http = () => request(api.app.getHttpServer());
  const admin = () => api.login({ role: 'ADMIN' });

  describe('GET /admin/member-permissions', () => {
    it('401 anonymous, 403 for non-admin roles', async () => {
      await http().get('/admin/member-permissions').expect(401);
      for (const role of ['COMMITTEE', 'STAFF', 'TEAM_LEADER'] as const) {
        await http()
          .get('/admin/member-permissions')
          .set('Authorization', api.login({ role }))
          .expect(403);
      }
    });

    it('200: returns action catalog and users with role defaults & custom overrides', async () => {
      api.usersRepo.seed(makeUser({ id: 'u1', username: 'staff1', role: 'STAFF' }));
      const custom = { ...getDefaultPermissionsForRole('STAFF'), 'queue.manage': true };
      await permissionsRepo.replaceForUser('u1', custom);

      const res = await http()
        .get('/admin/member-permissions')
        .set('Authorization', admin())
        .expect(200);

      expect(res.body.actions.length).toBeGreaterThan(0);
      const row = res.body.users.find((u: { id: string }) => u.id === 'u1');
      expect(row).toBeDefined();
      expect(row.hasCustomPermissions).toBe(true);
      expect(row.permissions['queue.manage']).toBe(true);
    });
  });

  describe('POST /admin/member-permissions/users', () => {
    it('201: creates user with username, password, role and granular permissions + audit log', async () => {
      const perms = {
        ...getDefaultPermissionsForRole('STAFF'),
        'queue.manage': true,
        'scores.admin_edit': false,
      };

      const res = await http()
        .post('/admin/member-permissions/users')
        .set('Authorization', admin())
        .send({
          username: 'new_staff',
          password: 'password123',
          role: 'STAFF',
          permissions: perms,
        })
        .expect(201);

      expect(res.body.username).toBe('new_staff');
      expect(res.body.role).toBe('STAFF');
      expect(res.body.hasCustomPermissions).toBe(true);
      expect(res.body.permissions['queue.manage']).toBe(true);
      expect(res.body.permissions['scores.admin_edit']).toBe(false);

      const stored = await api.usersRepo.findByUsername('new_staff');
      expect(stored).not.toBeNull();
      expect(stored?.passwordHash).not.toBe('password123');

      expect(auditRepo.entries.some((e) => e.action === 'MEMBER_USER_CREATED')).toBe(true);
    });
  });

  describe('PUT /admin/member-permissions/users/:id', () => {
    it('200: updates granular permissions and records audit log', async () => {
      api.usersRepo.seed(makeUser({ id: 'u-edit', username: 'committee1', role: 'COMMITTEE' }));
      const nextPerms = {
        ...getDefaultPermissionsForRole('COMMITTEE'),
        'queue.manage': true,
      };

      const res = await http()
        .put('/admin/member-permissions/users/u-edit')
        .set('Authorization', admin())
        .send({ permissions: nextPerms })
        .expect(200);

      expect(res.body.permissions['queue.manage']).toBe(true);
      expect(auditRepo.entries.some((e) => e.action === 'MEMBER_PERMISSIONS_UPDATED')).toBe(true);
    });

    it('404: returns NotFound when user does not exist', async () => {
      await http()
        .put('/admin/member-permissions/users/missing-id')
        .set('Authorization', admin())
        .send({ permissions: getDefaultPermissionsForRole('STAFF') })
        .expect(404);
    });
  });
});
