CREATE TABLE `rate_limit_buckets` (
	`key` text PRIMARY KEY NOT NULL,
	`scope` text NOT NULL,
	`subject_hash` text NOT NULL,
	`window_started_at` text NOT NULL,
	`expires_at` text NOT NULL,
	`count` integer DEFAULT 1 NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_rate_limit_expiry` ON `rate_limit_buckets` (`expires_at`);--> statement-breakpoint
CREATE INDEX `idx_rate_limit_subject_scope` ON `rate_limit_buckets` (`subject_hash`,`scope`);