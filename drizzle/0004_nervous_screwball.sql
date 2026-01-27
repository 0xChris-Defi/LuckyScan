CREATE TABLE `wallet_accounts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`chainType` enum('evm','solana') NOT NULL,
	`walletAddress` varchar(255) NOT NULL,
	`walletType` varchar(50),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`lastLoginAt` timestamp,
	CONSTRAINT `wallet_accounts_id` PRIMARY KEY(`id`),
	CONSTRAINT `wallet_accounts_chainType_walletAddress_unique` UNIQUE(`chainType`,`walletAddress`)
);
--> statement-breakpoint
CREATE INDEX `userIdIdx` ON `wallet_accounts` (`userId`);