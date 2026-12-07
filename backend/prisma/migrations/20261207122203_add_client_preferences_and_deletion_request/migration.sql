-- AlterTable
ALTER TABLE `accounts` ADD COLUMN `deletion_requested_at` DATETIME(3) NULL;

-- CreateTable
CREATE TABLE `client_preferences` (
    `id` CHAR(36) NOT NULL,
    `account_id` CHAR(36) NOT NULL,
    `notifications_enabled` BOOLEAN NOT NULL DEFAULT true,
    `location_enabled` BOOLEAN NOT NULL DEFAULT false,
    `temperature_unit` ENUM('CELSIUS', 'FAHRENHEIT') NOT NULL DEFAULT 'CELSIUS',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `client_preferences_account_id_key`(`account_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `client_preferences` ADD CONSTRAINT `client_preferences_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
