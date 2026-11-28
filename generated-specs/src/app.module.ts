import { Module } from '@nestjs/common';
import { RuntimeModule } from './runtime/runtime.module';
import { AccountModule } from './account/account.module';
import { TransferModule } from './transfer/transfer.module';

@Module({
  imports: [RuntimeModule, AccountModule, TransferModule]
})
export class AppModule {}
