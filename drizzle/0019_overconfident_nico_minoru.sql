ALTER TABLE `telegram_users` ADD `effectiveInteractionCount` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `telegram_users` ADD `queryCount` int DEFAULT 0 NOT NULL;