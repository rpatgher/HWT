import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigService, ConfigModule } from '@nestjs/config';
import { Chat } from '../chat/entities/chat.entity';
import { Message } from '../chat/entities/message.entity';


@Module({
    imports: [
        TypeOrmModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: (config: ConfigService) => ({
                type: 'postgres',
                host: process.env.DATABASE_HOST,
                port: process.env.DATABASE_PORT ? parseInt(process.env.DATABASE_PORT, 10) : 5433,
                username: process.env.DATABASE_USER,
                password: process.env.DATABASE_PASSWORD,
                database: process.env.DATABASE_NAME,
                autoLoadEntities: true,
                synchronize: false,
                timezone: 'Z',
            }),
            inject: [ConfigService],
        }),
        TypeOrmModule.forFeature([
            Chat,
            Message
        ]), 
    ],
})
export class DatabaseModule {}
