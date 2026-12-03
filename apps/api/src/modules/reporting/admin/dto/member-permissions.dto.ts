import {
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator';
import { PermissionActionKey, Role, ROLES } from '@tmo/contracts';

export class CreateMemberUserDto {
  @IsString()
  @MinLength(1, { message: 'กรุณาระบุชื่อผู้ใช้' })
  username!: string;

  @IsOptional()
  @IsString()
  displayName?: string;

  @IsString()
  @MinLength(8, { message: 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร' })
  password!: string;

  @IsIn(ROLES, { message: 'บทบาทไม่ถูกต้อง' })
  role!: Role;

  @IsOptional()
  @IsUUID('4', { message: 'รหัสศูนย์ศึกษาไม่ถูกต้อง' })
  schoolId?: string | null;

  @IsObject({ message: 'กรุณาระบุสิทธิ์การใช้งาน' })
  permissions!: Record<PermissionActionKey, boolean>;
}

export class UpdateMemberPermissionsDto {
  @IsObject({ message: 'กรุณาระบุสิทธิ์การใช้งาน' })
  permissions!: Record<PermissionActionKey, boolean>;
}
