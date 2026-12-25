CREATE TABLE `entries` (
	`day` text NOT NULL,
	`slot` integer NOT NULL,
	`value` integer NOT NULL,
	PRIMARY KEY(`day`, `slot`)
);
