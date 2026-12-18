import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { ContactController } from './contact.controller';
import { ContactService } from './contact.service';
import { AdminContactsController } from './admin-contacts.controller';
import { SupportController } from './support.controller';

@Module({
  imports: [AuthModule],
  controllers: [ContactController, SupportController, AdminContactsController],
  providers: [ContactService],
  exports: [ContactService],
})
export class ContactModule {}
