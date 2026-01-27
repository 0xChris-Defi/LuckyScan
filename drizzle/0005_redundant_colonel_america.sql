CREATE TABLE `wallet_nonces` (
	`id` int AUTO_INCREMENT NOT NULL,
	`walletAddress` varchar(255) NOT NULL,
	`nonce` varchar(64) NOT NULL,
	`expiresAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `wallet_nonces_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `walletNonceIdx` ON `wallet_nonces` (`walletAddress`,`nonce`);--> statement-breakpoint
CREATE INDEX `expiresIdx` ON `wallet_nonces` (`expiresAt`);