CREATE TABLE `og_image_cache` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contractAddress` varchar(255) NOT NULL,
	`imageBuffer` longtext NOT NULL,
	`imageSize` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`expiresAt` timestamp NOT NULL,
	CONSTRAINT `og_image_cache_id` PRIMARY KEY(`id`),
	CONSTRAINT `og_image_cache_contractAddress_unique` UNIQUE(`contractAddress`)
);
--> statement-breakpoint
CREATE INDEX `expiresAtIdx` ON `og_image_cache` (`expiresAt`);