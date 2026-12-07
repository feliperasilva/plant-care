-- AlterTable
ALTER TABLE `florists` ADD COLUMN `about_text` TEXT NULL,
    ADD COLUMN `cover_image_url` VARCHAR(500) NULL,
    ADD COLUMN `delivery_pickup_info` VARCHAR(500) NULL,
    ADD COLUMN `opening_hours` VARCHAR(255) NULL,
    ADD COLUMN `short_description` VARCHAR(280) NULL;

-- CreateTable
CREATE TABLE `florist_products` (
    `id` CHAR(36) NOT NULL,
    `florist_id` CHAR(36) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `category` VARCHAR(80) NULL,
    `price_cents` INTEGER NULL,
    `image_url` VARCHAR(500) NULL,
    `is_available` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `florist_products_florist_id_name_idx`(`florist_id`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `florist_follows` (
    `id` CHAR(36) NOT NULL,
    `client_account_id` CHAR(36) NOT NULL,
    `florist_id` CHAR(36) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `florist_follows_florist_id_idx`(`florist_id`),
    UNIQUE INDEX `florist_follows_client_account_id_florist_id_key`(`client_account_id`, `florist_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `florists_registration_step_name_idx` ON `florists`(`registration_step`, `name`);

-- AddForeignKey
ALTER TABLE `florist_products` ADD CONSTRAINT `florist_products_florist_id_fkey` FOREIGN KEY (`florist_id`) REFERENCES `florists`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `florist_follows` ADD CONSTRAINT `florist_follows_client_account_id_fkey` FOREIGN KEY (`client_account_id`) REFERENCES `accounts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `florist_follows` ADD CONSTRAINT `florist_follows_florist_id_fkey` FOREIGN KEY (`florist_id`) REFERENCES `florists`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
