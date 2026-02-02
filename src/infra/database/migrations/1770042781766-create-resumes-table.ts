import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateResumesTable1770042781766 implements MigrationInterface {
    name = 'CreateResumesTable1770042781766'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "resumes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "originalName" character varying(500) NOT NULL, "url" character varying NOT NULL, "extracted_text" text NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_9c8677802096d6baece48429d2e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_resume_created_at" ON "resumes" ("created_at") `);
        await queryRunner.query(`CREATE INDEX "idx_resume_url" ON "resumes" ("url") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_resume_url"`);
        await queryRunner.query(`DROP INDEX "public"."idx_resume_created_at"`);
        await queryRunner.query(`DROP TABLE "resumes"`);
    }

}
