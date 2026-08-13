CREATE TABLE `upload_parts` (
	`upload_session_id` text NOT NULL,
	`part_number` integer NOT NULL,
	`etag` text NOT NULL,
	`bytes` integer NOT NULL,
	`checksum` text,
	`completed_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	PRIMARY KEY(`upload_session_id`, `part_number`),
	FOREIGN KEY (`upload_session_id`) REFERENCES `upload_sessions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_upload_parts_session` ON `upload_parts` (`upload_session_id`);--> statement-breakpoint
CREATE TABLE `upload_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`movie_id` text NOT NULL,
	`uploader_id` text NOT NULL,
	`asset_id` text NOT NULL,
	`provider_upload_id` text NOT NULL,
	`object_key` text NOT NULL,
	`filename` text NOT NULL,
	`declared_mime_type` text NOT NULL,
	`declared_bytes` integer NOT NULL,
	`part_size_bytes` integer NOT NULL,
	`total_parts` integer NOT NULL,
	`status` text DEFAULT 'CREATED' NOT NULL,
	`expires_at` text NOT NULL,
	`completed_at` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`movie_id`) REFERENCES `movies`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`uploader_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`asset_id`) REFERENCES `movie_assets`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_upload_sessions_provider_id` ON `upload_sessions` (`provider_upload_id`);--> statement-breakpoint
CREATE INDEX `idx_upload_sessions_owner_status` ON `upload_sessions` (`uploader_id`,`status`);--> statement-breakpoint
CREATE INDEX `idx_upload_sessions_movie_id` ON `upload_sessions` (`movie_id`);