ALTER TABLE `webhook_status` ADD `auto_restart_enabled` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `webhook_status` ADD `last_auto_restart_at` timestamp;--> statement-breakpoint
ALTER TABLE `webhook_status` ADD `auto_restart_count` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `webhook_status` ADD `consecutive_failures` int DEFAULT 0 NOT NULL;