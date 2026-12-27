CREATE TABLE `reminders` (
	`id` text PRIMARY KEY NOT NULL,
	`userId` text NOT NULL,
	`message` text NOT NULL,
	`due` text NOT NULL,
	`readAt` integer,
	`snoozedUntil` text,
	FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `reminder_owner` ON `reminders` (`userId`);--> statement-breakpoint
CREATE TABLE `source_snapshots` (
	`id` text PRIMARY KEY NOT NULL,
	`url` text NOT NULL,
	`hash` text NOT NULL,
	`retrievedAt` integer NOT NULL,
	`status` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `source_snapshot_url` ON `source_snapshots` (`url`);