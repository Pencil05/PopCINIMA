CREATE TABLE `permissions` (
	`id` text PRIMARY KEY NOT NULL,
	`key` text NOT NULL,
	`description` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `permissions_key_unique` ON `permissions` (`key`);--> statement-breakpoint
CREATE TABLE `profiles` (
	`user_id` text PRIMARY KEY NOT NULL,
	`handle` text,
	`bio` text DEFAULT '' NOT NULL,
	`avatar_asset_key` text,
	`locale` text DEFAULT 'en' NOT NULL,
	`discoverable` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_profiles_handle` ON `profiles` (`handle`);--> statement-breakpoint
CREATE TABLE `role_permissions` (
	`role_id` text NOT NULL,
	`permission_id` text NOT NULL,
	PRIMARY KEY(`role_id`, `permission_id`),
	FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`permission_id`) REFERENCES `permissions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_role_permissions_permission_id` ON `role_permissions` (`permission_id`);
--> statement-breakpoint
INSERT OR IGNORE INTO `roles` (`id`, `key`, `name`, `description`) VALUES
('role_guest', 'GUEST', 'Guest', 'Anonymous catalog visitor'),
('role_user', 'USER', 'Viewer', 'Registered viewer'),
('role_uploader', 'UPLOADER', 'Uploader', 'Licensed content uploader'),
('role_creator', 'CREATOR', 'Creator', 'Public creator profile owner'),
('role_moderator', 'MODERATOR', 'Moderator', 'Content and rights moderator'),
('role_ad_manager', 'AD_MANAGER', 'Ad manager', 'Sponsor campaign operator'),
('role_content_manager', 'CONTENT_MANAGER', 'Content manager', 'Catalog editorial operator'),
('role_admin', 'ADMIN', 'Administrator', 'Platform administrator'),
('role_super_admin', 'SUPER_ADMIN', 'Super administrator', 'Platform owner');
--> statement-breakpoint
INSERT OR IGNORE INTO `permissions` (`id`, `key`, `description`) VALUES
('perm_catalog_read', 'catalog:read', 'Browse published catalog'),
('perm_playback_watch', 'playback:watch', 'Watch available content'),
('perm_watchlist_write', 'watchlist:write', 'Manage personal watchlist'),
('perm_upload_create', 'upload:create', 'Create licensed uploads'),
('perm_catalog_manage', 'catalog:manage', 'Manage catalog metadata'),
('perm_moderation_manage', 'moderation:manage', 'Review content and reports'),
('perm_advertising_manage', 'advertising:manage', 'Manage sponsor campaigns'),
('perm_users_manage', 'users:manage', 'Manage users and role assignments'),
('perm_settings_manage', 'settings:manage', 'Manage protected settings'),
('perm_audit_read', 'audit:read', 'Read security audit history');
--> statement-breakpoint
INSERT OR IGNORE INTO `role_permissions` (`role_id`, `permission_id`) VALUES
('role_guest', 'perm_catalog_read'),
('role_user', 'perm_catalog_read'), ('role_user', 'perm_playback_watch'), ('role_user', 'perm_watchlist_write'),
('role_uploader', 'perm_catalog_read'), ('role_uploader', 'perm_playback_watch'), ('role_uploader', 'perm_watchlist_write'), ('role_uploader', 'perm_upload_create'),
('role_creator', 'perm_catalog_read'), ('role_creator', 'perm_playback_watch'), ('role_creator', 'perm_watchlist_write'), ('role_creator', 'perm_upload_create'),
('role_moderator', 'perm_catalog_read'), ('role_moderator', 'perm_playback_watch'), ('role_moderator', 'perm_moderation_manage'), ('role_moderator', 'perm_audit_read'),
('role_ad_manager', 'perm_catalog_read'), ('role_ad_manager', 'perm_playback_watch'), ('role_ad_manager', 'perm_advertising_manage'),
('role_content_manager', 'perm_catalog_read'), ('role_content_manager', 'perm_playback_watch'), ('role_content_manager', 'perm_catalog_manage'), ('role_content_manager', 'perm_moderation_manage'),
('role_admin', 'perm_catalog_read'), ('role_admin', 'perm_playback_watch'), ('role_admin', 'perm_catalog_manage'), ('role_admin', 'perm_moderation_manage'), ('role_admin', 'perm_advertising_manage'), ('role_admin', 'perm_users_manage'), ('role_admin', 'perm_audit_read'),
('role_super_admin', 'perm_catalog_read'), ('role_super_admin', 'perm_playback_watch'), ('role_super_admin', 'perm_watchlist_write'), ('role_super_admin', 'perm_upload_create'), ('role_super_admin', 'perm_catalog_manage'), ('role_super_admin', 'perm_moderation_manage'), ('role_super_admin', 'perm_advertising_manage'), ('role_super_admin', 'perm_users_manage'), ('role_super_admin', 'perm_settings_manage'), ('role_super_admin', 'perm_audit_read');
