import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ChatModule } from './chat/chat.module';
import { ToolsModule } from './tools/tools.module';
import { LlmModule } from './llm/llm.module';
import { SessionModule } from './session/session.module';
import { DatabaseModule } from './database/database.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ChatModule,
    DatabaseModule,
    ToolsModule,
    LlmModule,
    SessionModule,
  ],
})
export class AppModule {}
