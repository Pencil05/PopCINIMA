CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`artwork_url` text,
	`display_style` text DEFAULT 'RAIL' NOT NULL,
	`visibility` text DEFAULT 'PRIVATE' NOT NULL,
	`membership_mode` text DEFAULT 'MANUAL' NOT NULL,
	`rule_json` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`starts_at` text,
	`ends_at` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_categories_slug` ON `categories` (`slug`);--> statement-breakpoint
CREATE INDEX `idx_categories_public_order` ON `categories` (`visibility`,`sort_order`);--> statement-breakpoint
CREATE TABLE `collection_movies` (
	`collection_id` text NOT NULL,
	`movie_id` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`collection_id`, `movie_id`),
	FOREIGN KEY (`collection_id`) REFERENCES `collections`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`movie_id`) REFERENCES `movies`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_collection_movies_movie` ON `collection_movies` (`movie_id`);--> statement-breakpoint
CREATE TABLE `collections` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`artwork_url` text,
	`visibility` text DEFAULT 'PRIVATE' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_collections_slug` ON `collections` (`slug`);--> statement-breakpoint
CREATE TABLE `genres` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `genres_slug_unique` ON `genres` (`slug`);--> statement-breakpoint
CREATE TABLE `movie_categories` (
	`movie_id` text NOT NULL,
	`category_id` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`movie_id`, `category_id`),
	FOREIGN KEY (`movie_id`) REFERENCES `movies`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_movie_categories_category` ON `movie_categories` (`category_id`,`sort_order`);--> statement-breakpoint
CREATE TABLE `movie_genres` (
	`movie_id` text NOT NULL,
	`genre_id` text NOT NULL,
	PRIMARY KEY(`movie_id`, `genre_id`),
	FOREIGN KEY (`movie_id`) REFERENCES `movies`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`genre_id`) REFERENCES `genres`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_movie_genres_genre` ON `movie_genres` (`genre_id`);--> statement-breakpoint
CREATE TABLE `movie_people` (
	`movie_id` text NOT NULL,
	`person_id` text NOT NULL,
	`credit_type` text NOT NULL,
	`role_name` text DEFAULT '' NOT NULL,
	`billing_order` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`movie_id`, `person_id`, `credit_type`),
	FOREIGN KEY (`movie_id`) REFERENCES `movies`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`person_id`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_movie_people_person` ON `movie_people` (`person_id`,`credit_type`);--> statement-breakpoint
CREATE TABLE `movie_studios` (
	`movie_id` text NOT NULL,
	`studio_id` text NOT NULL,
	`relationship` text NOT NULL,
	PRIMARY KEY(`movie_id`, `studio_id`, `relationship`),
	FOREIGN KEY (`movie_id`) REFERENCES `movies`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`studio_id`) REFERENCES `studios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_movie_studios_studio` ON `movie_studios` (`studio_id`);--> statement-breakpoint
CREATE TABLE `movie_tags` (
	`movie_id` text NOT NULL,
	`tag_id` text NOT NULL,
	PRIMARY KEY(`movie_id`, `tag_id`),
	FOREIGN KEY (`movie_id`) REFERENCES `movies`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tag_id`) REFERENCES `tags`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_movie_tags_tag` ON `movie_tags` (`tag_id`);--> statement-breakpoint
CREATE TABLE `people` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`biography` text DEFAULT '' NOT NULL,
	`portrait_url` text,
	`birth_date` text,
	`country_code` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_people_slug` ON `people` (`slug`);--> statement-breakpoint
CREATE INDEX `idx_people_name` ON `people` (`name`);--> statement-breakpoint
CREATE TABLE `studios` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`logo_url` text,
	`website_url` text,
	`verified` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_studios_slug` ON `studios` (`slug`);--> statement-breakpoint
CREATE TABLE `tags` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tags_slug_unique` ON `tags` (`slug`);--> statement-breakpoint
ALTER TABLE `movies` ADD `poster_url` text;--> statement-breakpoint
ALTER TABLE `movies` ADD `backdrop_url` text;--> statement-breakpoint
ALTER TABLE `movies` ADD `logo_url` text;--> statement-breakpoint
ALTER TABLE `movies` ADD `trailer_url` text;
--> statement-breakpoint
INSERT OR IGNORE INTO `genres` (`id`, `slug`, `name`, `description`) VALUES
('gen_scifi', 'science-fiction', 'Science Fiction', 'Speculative worlds and future-facing stories'),
('gen_drama', 'drama', 'Drama', 'Character-led human stories'),
('gen_mystery', 'mystery', 'Mystery', 'Stories shaped by secrets and discovery'),
('gen_documentary', 'documentary', 'Documentary', 'Non-fiction perspectives and lived experience');
--> statement-breakpoint
INSERT OR IGNORE INTO `tags` (`id`, `slug`, `name`) VALUES
('tag_atmospheric', 'atmospheric', 'Atmospheric'),
('tag_coast', 'coast', 'Coast'),
('tag_future_city', 'future-city', 'Future city');
--> statement-breakpoint
INSERT OR IGNORE INTO `people` (`id`, `slug`, `name`, `biography`, `portrait_url`, `country_code`) VALUES
('per_mira', 'mira-vale', 'Mira Vale', 'A Bangkok-based performer known for intimate science-fiction dramas.', '/images/neon-street.jpg', 'TH'),
('per_elias', 'elias-north', 'Elias North', 'A director exploring memory, coastlines, and changing cities.', '/images/twilight-cliffs.jpg', 'GB'),
('per_nara', 'nara-sen', 'Nara Sen', 'An actor and writer drawn to mysterious human stories.', '/images/golden-coast.jpg', 'SG');
--> statement-breakpoint
INSERT OR IGNORE INTO `studios` (`id`, `slug`, `name`, `description`, `logo_url`, `website_url`, `verified`) VALUES
('std_north', 'studio-north', 'Studio North', 'Independent films about people living at the edge of extraordinary landscapes.', '/images/aerial-coast.jpg', 'https://example.com/studio-north', true),
('std_meridian', 'meridian-pictures', 'Meridian Pictures', 'Original speculative cinema with bold sound and production design.', '/images/neon-avenue.jpg', 'https://example.com/meridian', true);
--> statement-breakpoint
INSERT OR IGNORE INTO `categories` (`id`, `slug`, `name`, `description`, `display_style`, `visibility`, `membership_mode`, `sort_order`) VALUES
('cat_night', 'after-dark', 'After Dark', 'Nocturnal stories and neon mysteries.', 'FEATURE', 'PUBLIC', 'MANUAL', 10),
('cat_coast', 'edge-of-the-world', 'Edge of the World', 'Landscapes in motion and the people who call them home.', 'RAIL', 'PUBLIC', 'MANUAL', 20);
--> statement-breakpoint
INSERT OR IGNORE INTO `collections` (`id`, `slug`, `name`, `description`, `visibility`, `sort_order`) VALUES
('col_summer', 'one-long-summer-night', 'One Long Summer Night', 'Six films curated from first light to the edge of the world.', 'PUBLIC', 10);
--> statement-breakpoint
PRAGMA optimize;
