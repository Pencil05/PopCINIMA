ALTER TABLE `movie_categories` ADD `status` text DEFAULT 'DRAFT' NOT NULL;
--> statement-breakpoint
ALTER TABLE `movie_categories` ADD `starts_at` text;
--> statement-breakpoint
ALTER TABLE `movie_categories` ADD `ends_at` text;
--> statement-breakpoint
DROP INDEX `idx_movie_categories_category`;
--> statement-breakpoint
CREATE INDEX `idx_movie_categories_category` ON `movie_categories` (`category_id`,`status`,`sort_order`);
--> statement-breakpoint
ALTER TABLE `collection_movies` ADD `status` text DEFAULT 'DRAFT' NOT NULL;
--> statement-breakpoint
ALTER TABLE `collection_movies` ADD `starts_at` text;
--> statement-breakpoint
ALTER TABLE `collection_movies` ADD `ends_at` text;
--> statement-breakpoint
CREATE INDEX `idx_collection_movies_public` ON `collection_movies` (`collection_id`,`status`,`sort_order`);
--> statement-breakpoint
ALTER TABLE `rights_records` ADD `version` integer DEFAULT 1 NOT NULL;
--> statement-breakpoint
ALTER TABLE `transcode_jobs` ADD `max_attempts` integer DEFAULT 3 NOT NULL;
--> statement-breakpoint
ALTER TABLE `transcode_jobs` ADD `lease_owner` text;
--> statement-breakpoint
ALTER TABLE `transcode_jobs` ADD `lease_expires_at` text;
--> statement-breakpoint
ALTER TABLE `transcode_jobs` ADD `last_heartbeat_at` text;
--> statement-breakpoint
CREATE INDEX `idx_transcode_jobs_lease` ON `transcode_jobs` (`state`,`lease_expires_at`);
--> statement-breakpoint
CREATE TABLE `media_processing_logs` (`id` text PRIMARY KEY NOT NULL, `job_id` text NOT NULL REFERENCES `transcode_jobs`(`id`) ON DELETE cascade, `level` text NOT NULL, `event` text NOT NULL, `details_json` text DEFAULT '{}' NOT NULL, `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL);
--> statement-breakpoint
CREATE INDEX `idx_media_logs_job_time` ON `media_processing_logs` (`job_id`,`created_at`);
--> statement-breakpoint
CREATE TABLE `upload_quota_reservations` (`id` text PRIMARY KEY NOT NULL, `uploader_id` text NOT NULL REFERENCES `users`(`id`) ON DELETE cascade, `bytes` integer NOT NULL, `status` text DEFAULT 'RESERVED' NOT NULL, `expires_at` text NOT NULL, `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL, `updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL);
--> statement-breakpoint
CREATE INDEX `idx_upload_quota_owner_status` ON `upload_quota_reservations` (`uploader_id`,`status`);
--> statement-breakpoint
CREATE INDEX `idx_upload_quota_expiry` ON `upload_quota_reservations` (`expires_at`);