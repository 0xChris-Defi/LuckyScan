CREATE TABLE `webhook_status` (
	`id` int AUTO_INCREMENT NOT NULL,
	`service` varchar(50) NOT NULL,
	`webhookUrl` varchar(500) NOT NULL,
	`isActive` boolean NOT NULL DEFAULT false,
	`lastCheckAt` timestamp,
	`lastSuccessAt` timestamp,
	`lastErrorAt` timestamp,
	`errorCount` int NOT NULL DEFAULT 0,
	`lastErrorMessage` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `webhook_status_id` PRIMARY KEY(`id`),
	CONSTRAINT `webhook_status_service_unique` UNIQUE(`service`)
);
--> statement-breakpoint
CREATE INDEX `serviceIdx` ON `webhook_status` (`service`);