import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPhoneNumber1796953671173 implements MigrationInterface {
    name = 'AddPhoneNumber1796953671173'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`phonenumber\` varchar(20) NULL`);
        await queryRunner.query(`ALTER TABLE \`users\` ADD UNIQUE INDEX \`IDX_3e8a76e8712c22e796f60e6351\` (\`phonenumber\`)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`users\` DROP INDEX \`IDX_3e8a76e8712c22e796f60e6351\``);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`phonenumber\``);
    }

}
