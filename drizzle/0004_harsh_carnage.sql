CREATE TABLE `agent_memory_store` (
	`id` int AUTO_INCREMENT NOT NULL,
	`agentId` int NOT NULL,
	`userId` int,
	`memoryType` enum('fact','preference','context','summary') NOT NULL,
	`key` varchar(255) NOT NULL,
	`value` text NOT NULL,
	`confidence` int DEFAULT 100,
	`source` varchar(255),
	`lastAccessedAt` timestamp NOT NULL DEFAULT (now()),
	`accessCount` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `agent_memory_store_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `conversation_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sessionId` int NOT NULL,
	`agentId` int NOT NULL,
	`userId` int NOT NULL,
	`role` enum('user','assistant','system') NOT NULL,
	`content` text NOT NULL,
	`metadata` text,
	`tokens` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `conversation_history_id` PRIMARY KEY(`id`)
);
