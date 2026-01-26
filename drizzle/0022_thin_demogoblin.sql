CREATE TABLE `analysis_queue` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` varchar(255) NOT NULL,
	`chat_id` varchar(255) NOT NULL,
	`message_id` int NOT NULL,
	`contract_address` varchar(255) NOT NULL,
	`chain_type` varchar(50) NOT NULL,
	`status` enum('pending','processing','completed','failed') NOT NULL DEFAULT 'pending',
	`retry_count` int NOT NULL DEFAULT 0,
	`max_retries` int NOT NULL DEFAULT 3,
	`error_message` text,
	`result` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`started_at` timestamp,
	`completed_at` timestamp,
	CONSTRAINT `analysis_queue_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `statusTimeIdx` ON `analysis_queue` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `userIdIdx_queue` ON `analysis_queue` (`user_id`);