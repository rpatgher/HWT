import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsNumber } from 'class-validator';

export class AskDto {
    @ApiProperty({ 
        example: 'Hi, Chat!',
        description: 'User prompt to send to OpenAI API.'
    })
    @IsString()
    prompt: string;

    @ApiProperty({ 
        example: '868ccf97-edc6-469a-9c2e-72b33a6b93f9',
        description: 'ID of the chat if it has been already created.'
    })
    @IsString()
    @IsOptional()
    chat_id?: string;
}