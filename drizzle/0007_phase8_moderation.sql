CREATE TABLE `content_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`movie_slug` text NOT NULL,
	`movie_id` text,
	`reporter_id` text NOT NULL,
	`category` text NOT NULL,
	`description` text NOT NULL,
	`status` text DEFAULT 'OPEN' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`movie_id`) REFERENCES `movies`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`reporter_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_content_reports_queue` ON `content_reports` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_content_reports_movie` ON `content_reports` (`movie_slug`,`status`);--> statement-breakpoint
CREATE INDEX `idx_content_reports_reporter` ON `content_reports` (`reporter_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `moderation_actions` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`actor_id` text NOT NULL,
	`action` text NOT NULL,
	`from_state` text,
	`to_state` text,
	`note` text DEFAULT '' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `moderation_cases`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`actor_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_moderation_actions_case_time` ON `moderation_actions` (`case_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `moderation_cases` (
	`id` text PRIMARY KEY NOT NULL,
	`report_id` text,
	`movie_slug` text NOT NULL,
	`movie_id` text,
	`assigned_to` text,
	`type` text NOT NULL,
	`priority` text DEFAULT 'MEDIUM' NOT NULL,
	`status` text DEFAULT 'OPEN' NOT NULL,
	`previous_movie_state` text,
	`decision` text DEFAULT '' NOT NULL,
	`opened_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`resolved_at` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`report_id`) REFERENCES `content_reports`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`movie_id`) REFERENCES `movies`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`assigned_to`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `idx_moderation_cases_queue` ON `moderation_cases` (`status`,`priority`,`opened_at`);--> statement-breakpoint
CREATE INDEX `idx_moderation_cases_movie` ON `moderation_cases` (`movie_slug`,`status`);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_moderation_cases_report` ON `moderation_cases` (`report_id`);--> statement-breakpoint
CREATE TABLE `rights_reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`movie_id` text NOT NULL,
	`reviewer_id` text NOT NULL,
	`status` text DEFAULT 'PENDING' NOT NULL,
	`findings` text DEFAULT '' NOT NULL,
	`reviewed_at` text,
	`next_review_at` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`movie_id`) REFERENCES `movies`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`reviewer_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_rights_reviews_queue` ON `rights_reviews` (`status`,`next_review_at`);--> statement-breakpoint
CREATE INDEX `idx_rights_reviews_movie` ON `rights_reviews` (`movie_id`,`created_at`);