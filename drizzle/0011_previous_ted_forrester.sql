CREATE TABLE `site_config` (
	`id` int AUTO_INCREMENT NOT NULL,
	`configKey` varchar(100) NOT NULL,
	`configValue` text,
	`configType` enum('string','number','json','boolean','url') NOT NULL DEFAULT 'string',
	`description` varchar(255),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`updatedBy` varchar(100),
	CONSTRAINT `site_config_id` PRIMARY KEY(`id`),
	CONSTRAINT `site_config_configKey_unique` UNIQUE(`configKey`)
);
--> statement-breakpoint
CREATE TABLE `statistics_cache` (
	`id` int AUTO_INCREMENT NOT NULL,
	`statType` varchar(50) NOT NULL,
	`statDate` varchar(10),
	`statValue` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `statistics_cache_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `statTypeIdx` ON `statistics_cache` (`statType`,`statDate`);