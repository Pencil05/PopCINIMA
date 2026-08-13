CREATE TABLE `audit_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_id` text,
	`action` text NOT NULL,
	`target_type` text NOT NULL,
	`target_id` text NOT NULL,
	`outcome` text NOT NULL,
	`metadata_json` text DEFAULT '{}' NOT NULL,
	`request_id` text,
	`ip_hash` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`actor_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `idx_audit_logs_target` ON `audit_logs` (`target_type`,`target_id`);--> statement-breakpoint
CREATE INDEX `idx_audit_logs_actor_created` ON `audit_logs` (`actor_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `movie_assets` (
	`id` text PRIMARY KEY NOT NULL,
	`movie_id` text NOT NULL,
	`kind` text NOT NULL,
	`storage_key` text NOT NULL,
	`mime_type` text NOT NULL,
	`bytes` integer NOT NULL,
	`language` text,
	`status` text DEFAULT 'PENDING' NOT NULL,
	`checksum` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`movie_id`) REFERENCES `movies`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_movie_assets_storage_key` ON `movie_assets` (`storage_key`);--> statement-breakpoint
CREATE INDEX `idx_movie_assets_movie_kind` ON `movie_assets` (`movie_id`,`kind`);--> statement-breakpoint
CREATE TABLE `movies` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`canonical_title` text NOT NULL,
	`alternative_title` text,
	`short_description` text DEFAULT '' NOT NULL,
	`synopsis` text DEFAULT '' NOT NULL,
	`release_date` text,
	`release_year` integer,
	`runtime_seconds` integer,
	`content_rating` text,
	`original_language` text,
	`uploader_id` text NOT NULL,
	`state` text DEFAULT 'DRAFT' NOT NULL,
	`visibility` text DEFAULT 'PRIVATE' NOT NULL,
	`featured` integer DEFAULT false NOT NULL,
	`published_at` text,
	`expires_at` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`uploader_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_movies_slug` ON `movies` (`slug`);--> statement-breakpoint
CREATE INDEX `idx_movies_publication` ON `movies` (`state`,`visibility`,`published_at`);--> statement-breakpoint
CREATE INDEX `idx_movies_uploader_id` ON `movies` (`uploader_id`);--> statement-breakpoint
CREATE TABLE `rights_records` (
	`id` text PRIMARY KEY NOT NULL,
	`movie_id` text NOT NULL,
	`declared_by` text NOT NULL,
	`owner_or_licensor` text NOT NULL,
	`license_type` text NOT NULL,
	`territory_mode` text NOT NULL,
	`territories_json` text DEFAULT '[]' NOT NULL,
	`starts_at` text NOT NULL,
	`expires_at` text,
	`evidence_reference` text NOT NULL,
	`declaration_accepted_at` text NOT NULL,
	`moderation_notes` text DEFAULT '' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`movie_id`) REFERENCES `movies`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`declared_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_rights_movie_id` ON `rights_records` (`movie_id`);--> statement-breakpoint
CREATE INDEX `idx_rights_expiration` ON `rights_records` (`expires_at`);--> statement-breakpoint
CREATE TABLE `roles` (
	`id` text PRIMARY KEY NOT NULL,
	`key` text NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `roles_key_unique` ON `roles` (`key`);--> statement-breakpoint
CREATE TABLE `transcode_jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`movie_id` text NOT NULL,
	`source_asset_id` text NOT NULL,
	`provider` text NOT NULL,
	`provider_job_id` text,
	`state` text DEFAULT 'QUEUED' NOT NULL,
	`attempt` integer DEFAULT 0 NOT NULL,
	`idempotency_key` text NOT NULL,
	`error_code` text,
	`error_message` text,
	`started_at` text,
	`completed_at` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`movie_id`) REFERENCES `movies`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`source_asset_id`) REFERENCES `movie_assets`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_transcode_jobs_idempotency` ON `transcode_jobs` (`idempotency_key`);--> statement-breakpoint
CREATE INDEX `idx_transcode_jobs_queue` ON `transcode_jobs` (`state`,`created_at`);--> statement-breakpoint
CREATE TABLE `user_roles` (
	`user_id` text NOT NULL,
	`role_id` text NOT NULL,
	`granted_by` text,
	`granted_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	PRIMARY KEY(`user_id`, `role_id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`granted_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `idx_user_roles_role_id` ON `user_roles` (`role_id`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`external_subject` text NOT NULL,
	`email` text NOT NULL,
	`display_name` text NOT NULL,
	`status` text DEFAULT 'ACTIVE' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_users_external_subject` ON `users` (`external_subject`);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_users_email` ON `users` (`email`);