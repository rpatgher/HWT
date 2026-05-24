import { Module } from '@nestjs/common';
import { LlmService } from './llm.service';
import { SessionService } from '../session/session.service';
import { Message } from '../chat/entities/message.entity';
import { Chat } from '../chat/entities/chat.entity';
import { ChatModule } from '../chat/chat.module';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [
      TypeOrmModule.forFeature([
          Chat,
          Message,
      ]),
      ChatModule
  ],
  providers: [LlmService, SessionService],
  exports: [LlmService]
})
export class LlmModule {}
