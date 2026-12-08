-- CreateTable
CREATE TABLE `care_logs` (
    `id` CHAR(36) NOT NULL,
    `plant_id` CHAR(36) NOT NULL,
    `type` ENUM('WATERING', 'FERTILIZING', 'PRUNING', 'OTHER') NOT NULL,
    `performed_at` DATETIME(3) NOT NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `care_logs_plant_id_performed_at_idx`(`plant_id`, `performed_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `care_schedules` (
    `id` CHAR(36) NOT NULL,
    `plant_id` CHAR(36) NOT NULL,
    `type` ENUM('WATERING', 'FERTILIZING', 'PRUNING', 'OTHER') NOT NULL,
    `scheduled_at` DATETIME(3) NOT NULL,
    `recurrence_type` ENUM('NONE', 'DAILY', 'WEEKLY', 'CUSTOM_DAYS') NOT NULL DEFAULT 'NONE',
    `recurrence_interval_days` INTEGER NULL,
    `status` ENUM('PENDING', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    `notes` TEXT NULL,
    `completed_at` DATETIME(3) NULL,
    `cancelled_at` DATETIME(3) NULL,
    `generated_next_schedule_id` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `care_schedules_generated_next_schedule_id_key`(`generated_next_schedule_id`),
    INDEX `care_schedules_plant_id_status_scheduled_at_idx`(`plant_id`, `status`, `scheduled_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `care_logs` ADD CONSTRAINT `care_logs_plant_id_fkey` FOREIGN KEY (`plant_id`) REFERENCES `plants`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `care_schedules` ADD CONSTRAINT `care_schedules_plant_id_fkey` FOREIGN KEY (`plant_id`) REFERENCES `plants`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
