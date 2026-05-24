import { 
  WebSocketGateway, 
  WebSocketServer, 
  SubscribeMessage, 
  MessageBody, 
  ConnectedSocket, 
  OnGatewayConnection, 
  OnGatewayDisconnect 
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import {ChatService} from '../chat/chat.service';
import { AskDto } from './dto/ask.dto';
import { SessionService } from '../session/session.service';

@WebSocketGateway({
    namespace: '/chat',
    cors: {
        origin: 'http://localhost:5173', 
        methods: ['GET', 'POST'],
        credentials: true,
    },
})

export class WebsocketGateway implements OnGatewayConnection, OnGatewayDisconnect {
  constructor(
    private readonly chatService: ChatService,
    private readonly session: SessionService,
  ) {}
  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client Disconnected: ${client.id}`);
  }

  @SubscribeMessage('user_message')
  async handleMessage(
    @MessageBody() data: AskDto,
    @ConnectedSocket() client: Socket,
  ) {
      try {
        this.session.client = client;
        await this.chatService.handleMessage(data);
      } catch (error) {
        console.log(error);
        this.session.cleanSession();
        client.emit('agent_error', { error: error.message });
      }
    }
}
