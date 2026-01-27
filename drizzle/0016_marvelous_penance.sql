ALTER TABLE `webhook_status` ADD `configured_url` varchar(500);--> statement-breakpoint
ALTER TABLE `webhook_status` ADD `configured_at` timestamp;--> statement-breakpoint
ALTER TABLE `webhook_status` ADD `configured_by` varchar(255);