CREATE TABLE `user_favorites` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`contractAddress` varchar(255) NOT NULL,
	`tokenName` varchar(100),
	`tokenSymbol` varchar(50),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `user_favorites_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_favorites_userId_contractAddress_unique` UNIQUE(`userId`,`contractAddress`)
);
