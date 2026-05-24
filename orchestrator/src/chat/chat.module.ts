import { Module } from '@nestjs/common';
import { ChatService } from './chat.service';
import { ChatController } from './chat.controller';
import { ToolsService } from '../tools/tools.service';
import { LlmService } from '../llm/llm.service';
import { SessionService } from '../session/session.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Chat } from './entities/chat.entity';
import { Message } from './entities/message.entity';
import { WebsocketGateway } from './chat.gateway';

@Module({
  imports: [
      TypeOrmModule.forFeature([
          Chat,
          Message,
      ]),
  ],
  controllers: [ChatController],
  providers: [ChatService, ToolsService, LlmService, SessionService, WebsocketGateway],
})
export class ChatModule {}
