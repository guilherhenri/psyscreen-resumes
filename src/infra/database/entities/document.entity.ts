import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm'

@Entity('documents')
export class Document {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({ type: 'varchar', length: 500 })
  title: string

  @Column({ type: 'varchar' })
  url: string

  @Column({ name: 'raw_text', type: 'text' })
  rawText: string

  @CreateDateColumn({
    name: 'created_at',
  })
  createdAt: Date
}
