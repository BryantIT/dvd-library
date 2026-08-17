CREATE TABLE `genres` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `movie_credits` (
	`id` text PRIMARY KEY NOT NULL,
	`movie_id` text NOT NULL,
	`person_id` text NOT NULL,
	`role` text NOT NULL,
	`character` text
);
--> statement-breakpoint
CREATE TABLE `movie_genres` (
	`id` text PRIMARY KEY NOT NULL,
	`movie_id` text NOT NULL,
	`genre_id` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `movies` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`year` integer,
	`overview` text,
	`poster_url` text,
	`runtime_minutes` integer,
	`format` text,
	`edition` text,
	`condition` text,
	`location` text,
	`barcode` text,
	`tmdb_id` integer,
	`is_wishlist` integer DEFAULT false NOT NULL,
	`date_added` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `people` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL
);
