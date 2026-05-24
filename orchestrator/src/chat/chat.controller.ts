import { Controller, Post, Body, Get, Param } from '@nestjs/common';
import { ApiParam } from '@nestjs/swagger';
import { ChatService } from './chat.service';
import { AskDto } from './dto/ask.dto'

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('')
  handleMessage(
    @Body() body: AskDto
  ) {
    return this.chatService.handleMessage(body);
  }

  @Get(':id')
  @ApiParam({
      name: 'id',
      description: 'Unique ID of the chat',
      example: '123e4567-e89b-12d3-a456-426614174000',
      required: true,
      type: String,
  })
  getChat(
    @Param('id') id: string,
  ) {
    return this.chatService.getChat(id);
  }

  @Get('')
  getChats() {
    return this.chatService.getChats();
  }
}
