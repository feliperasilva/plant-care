-- CreateTable
CREATE TABLE `evolution_entries` (
    `id` CHAR(36) NOT NULL,
    `plant_id` CHAR(36) NOT NULL,
    `description` TEXT NOT NULL,
    `entry_date` DATETIME(3) NOT NULL,
    `photo_url` VARCHAR(500) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `evolution_entries_plant_id_entry_date_idx`(`plant_id`, `entry_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `evolution_entries` ADD CONSTRAINT `evolution_entries_plant_id_fkey` FOREIGN KEY (`plant_id`) REFERENCES `plants`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
