CREATE TABLE `user_settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`nickname` varchar(100),
	`notifyDivination` tinyint NOT NULL DEFAULT 1,
	`notifyHotTokens` tinyint NOT NULL DEFAULT 1,
	`notifySystem` tinyint NOT NULL DEFAULT 1,
	`publicHistory` tinyint NOT NULL DEFAULT 0,
	`allowAnalytics` tinyint NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `user_settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_settings_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE INDEX `userIdIdx_settings` ON `user_settings` (`userId`);