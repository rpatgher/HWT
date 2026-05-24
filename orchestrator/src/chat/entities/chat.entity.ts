import { Entity, PrimaryGeneratedColumn, Column, UpdateDateColumn, CreateDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { Message } from './message.entity';

export type ChatStates = "WAITING_FOR_PROBLEM" | "WAITING_FOR_CUSTOMER_INFO" | "READY_TO_FIND_APPOINTMENT" | "APPOINTMENT_PENDING" | "APPOINTMENT_CONFIRMED" | "REJECT_REQUEST";

@Entity({ name: 'chats' })
export class Chat {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    title?: string;

    @Column()
    state: ChatStates;

    @CreateDateColumn()
    created_at: Date;

    @UpdateDateColumn()
    updated_at: Date;

    // @ManyToOne(() => User, (user) => user.chats, {
    //     onDelete: 'RESTRICT',
    //     onUpdate: 'RESTRICT',
    // })
    // @JoinColumn({ name: 'user_id' })
    // user: User;

    @OneToMany(() => Message, (message) => message.chat, {
        onDelete: 'RESTRICT',
        onUpdate: 'RESTRICT',
    })
    messages: Message[];
}
