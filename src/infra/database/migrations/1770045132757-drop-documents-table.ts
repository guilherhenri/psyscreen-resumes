import { MigrationInterface, QueryRunner } from 'typeorm'

export class DropDocumentsTable1770045132757 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "documents"`)
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_document_url"`)
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_document_created_at"`)
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "documents" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "title" character varying(500) NOT NULL, "url" character varying NOT NULL, "raw_text" text NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_ac51aa5181ee2036f5ca482857c" PRIMARY KEY ("id"))`
    )
    await queryRunner.query(
      `CREATE INDEX "idx_document_url" ON "documents" ("url")`
    )
    await queryRunner.query(
      `CREATE INDEX "idx_document_created_at" ON "documents" ("created_at")`
    )
  }
}
