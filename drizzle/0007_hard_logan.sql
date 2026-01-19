CREATE TABLE `oauth_accounts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`provider` enum('google','twitter') NOT NULL,
	`providerId` varchar(255) NOT NULL,
	`email` varchar(320),
	`name` varchar(255),
	`avatarUrl` text,
	`accessToken` text,
	`refreshToken` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `oauth_accounts_id` PRIMARY KEY(`id`),
	CONSTRAINT `oauth_accounts_provider_providerId_unique` UNIQUE(`provider`,`providerId`)
);
--> statement-breakpoint
CREATE INDEX `userIdIdx_oauth` ON `oauth_accounts` (`userId`);