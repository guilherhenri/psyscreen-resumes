import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm'

@Entity('documents')
@Index('idx_document_url', ['url'])
@Index('idx_document_created_at', ['createdAt'])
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
