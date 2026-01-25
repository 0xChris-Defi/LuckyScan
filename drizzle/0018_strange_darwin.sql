CREATE TABLE `bot_restart_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`service` varchar(50) NOT NULL,
	`reason` varchar(100) NOT NULL,
	`operator` varchar(255) NOT NULL,
	`success` boolean NOT NULL,
	`error_message` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `bot_restart_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `serviceTimeIdx` ON `bot_restart_history` (`service`,`created_at`);