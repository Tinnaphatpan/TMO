import { Module } from '@nestjs/common';
import { SchoolsModule } from './schools/schools.module';
import { StudentsModule } from './students/students.module';
import { AdminSchoolsController } from './controllers/admin-schools.controller';
import { AdminStudentsController } from './controllers/admin-students.controller';
import { ManageSchoolsUseCase } from './use-cases/manage-schools.use-case';
import { StudentImportUseCase } from './student-import/student-import.use-case';

@Module({
  imports: [SchoolsModule, StudentsModule],
  controllers: [AdminSchoolsController, AdminStudentsController],
  providers: [ManageSchoolsUseCase, StudentImportUseCase],
  exports: [SchoolsModule, StudentsModule],
})
export class RosterModule {}
