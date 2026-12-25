CREATE TABLE `attempts` (
	`bucket` integer PRIMARY KEY NOT NULL,
	`tries` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`digest` text PRIMARY KEY NOT NULL,
	`expires` integer NOT NULL
);
