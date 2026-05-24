import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Chat, ChatStates } from '../chat/entities/chat.entity';
import { Message } from '../chat/entities/message.entity';
import { Socket } from 'socket.io';
import { randomUUID } from 'node:crypto';

@Injectable()
export class SessionService {
    public history: Message[] = [];
    public chat: Chat;
    public client: Socket;
    public step: number = 1;
    public stepsToSave: string[];
    public state: ChatStates = "WAITING_FOR_PROBLEM";
    public messageToSave: Message[] = [];

    constructor(
        @InjectRepository(Chat)
        private readonly chatRepository: Repository<Chat>,
        @InjectRepository(Message)
        private readonly messageRepository: Repository<Message>,
    ) {}

    async retrieveSession(chat_id: string | null | undefined, prompt: string){
        let current_chat: Chat | null = null;
        if(chat_id){
            current_chat = await this.chatRepository.findOne({
                where: { id: chat_id },
                relations: ['messages']
            });
            if (!current_chat){
                console.error("Chat does not exists.");
                throw Error("Chat does not exists.");
            }
            this.history = [...current_chat.messages];
        } else {
            current_chat = this.chatRepository.create({
                state: "WAITING_FOR_PROBLEM"
            });
            current_chat = await this.chatRepository.save(current_chat);
        }
        this.chat = current_chat;
        this.state = current_chat.state;
        if(prompt === '') return;
        // Save message in DB
        const newMessage = await this.messageRepository.save({
            role: 'user',
            chat_id: current_chat?.id || '',
            content: prompt
        });
        this.history = [...this.history, newMessage];
    }

    async changeState(state: ChatStates = "WAITING_FOR_PROBLEM"){
        this.state = state;
        await this.chatRepository.update(this.chat.id, {
            state: state    
        });
    }

    async addStep(message: string){
        const stepStr = `${this.step}: ${message}...`;
        this.step++;
        this.addMessage({
            role: 'assistant',
            content: JSON.stringify({
                type: 'step',
                step: stepStr
            })
        })
    }

    async addMessage(chat: { role: 'user' | 'assistant' | 'developer', content: string }){
        const newMessage = this.messageRepository.create({
            id: randomUUID(),
            role: chat.role,
            chat_id: this.chat.id || '',
            content: chat.content
        });
        this.messageToSave.push(newMessage);
    }


    async cleanSession(){
        // Save all messages in DB
        for (const message of this.messageToSave){
            await this.messageRepository.save(message);
        }
        this.messageToSave = [];
        this.history = [];
        this.chat = {} as Chat;
        this.state = "WAITING_FOR_PROBLEM";
        this.step = 1;
    }
}
