CREATE TABLE `webhook_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`service` varchar(50) NOT NULL,
	`message_type` varchar(100),
	`user_id` varchar(100),
	`chat_id` varchar(100),
	`status` varchar(20) NOT NULL,
	`error_message` text,
	`response_time` int,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `webhook_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `serviceTimeIdx` ON `webhook_logs` (`service`,`created_at`);--> statement-breakpoint
CREATE INDEX `statusIdx` ON `webhook_logs` (`status`);