CREATE TABLE `divination_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int,
	`contractAddress` varchar(255) NOT NULL,
	`tokenName` varchar(100),
	`tokenSymbol` varchar(50),
	`reportData` text NOT NULL,
	`totalScore` int NOT NULL,
	`level` varchar(20) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `divination_history_id` PRIMARY KEY(`id`)
);
