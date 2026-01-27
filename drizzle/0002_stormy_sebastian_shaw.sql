CREATE TABLE `divination_cache` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contractAddress` varchar(255) NOT NULL,
	`tokenSymbol` varchar(50),
	`tokenName` varchar(255),
	`liuyaoData` text,
	`meihuaData` text,
	`tarotData` text,
	`diceData` text,
	`liuyaoScore` int,
	`meihuaScore` int,
	`tarotScore` int,
	`diceScore` int,
	`finalScore` int,
	`rating` varchar(20),
	`queryCount` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `divination_cache_id` PRIMARY KEY(`id`),
	CONSTRAINT `divination_cache_contractAddress_unique` UNIQUE(`contractAddress`)
);
--> statement-breakpoint
CREATE TABLE `price_cache` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contractAddress` varchar(255) NOT NULL,
	`currentPrice` varchar(50),
	`priceChange24h` varchar(20),
	`priceHistory` text,
	`volume24h` varchar(50),
	`marketCap` varchar(50),
	`liquidity` varchar(50),
	`dataSource` varchar(50),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`expiresAt` timestamp NOT NULL,
	CONSTRAINT `price_cache_id` PRIMARY KEY(`id`),
	CONSTRAINT `price_cache_contractAddress_unique` UNIQUE(`contractAddress`)
);
