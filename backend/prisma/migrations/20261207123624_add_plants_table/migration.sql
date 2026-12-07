-- CreateTable
CREATE TABLE `plants` (
    `id` CHAR(36) NOT NULL,
    `owner_account_id` CHAR(36) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `species` VARCHAR(150) NULL,
    `photo_url` VARCHAR(500) NULL,
    `location` VARCHAR(120) NULL,
    `environment` ENUM('INDOOR', 'OUTDOOR', 'BOTH') NOT NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `plants_owner_account_id_idx`(`owner_account_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `plants` ADD CONSTRAINT `plants_owner_account_id_fkey` FOREIGN KEY (`owner_account_id`) REFERENCES `accounts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
