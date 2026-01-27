CREATE TABLE `telegram_groups` (
	`id` int AUTO_INCREMENT NOT NULL,
	`telegramGroupId` varchar(50) NOT NULL,
	`title` varchar(255),
	`groupType` varchar(20),
	`username` varchar(100),
	`memberCount` int DEFAULT 0,
	`joinedAt` timestamp NOT NULL DEFAULT (now()),
	`lastActiveAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `telegram_groups_id` PRIMARY KEY(`id`),
	CONSTRAINT `telegram_groups_telegramGroupId_unique` UNIQUE(`telegramGroupId`)
);
--> statement-breakpoint
CREATE TABLE `telegram_users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`telegramId` varchar(50) NOT NULL,
	`username` varchar(100),
	`firstName` varchar(100),
	`lastName` varchar(100),
	`isBot` boolean NOT NULL DEFAULT false,
	`languageCode` varchar(10),
	`firstInteractionAt` timestamp NOT NULL DEFAULT (now()),
	`lastInteractionAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`interactionCount` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `telegram_users_id` PRIMARY KEY(`id`),
	CONSTRAINT `telegram_users_telegramId_unique` UNIQUE(`telegramId`)
);
--> statement-breakpoint
CREATE INDEX `telegramGroupIdIdx` ON `telegram_groups` (`telegramGroupId`);--> statement-breakpoint
CREATE INDEX `telegramIdIdx` ON `telegram_users` (`telegramId`);