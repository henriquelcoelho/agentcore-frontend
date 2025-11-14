CREATE TABLE `agent_costs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`agentId` int NOT NULL,
	`interactionId` int,
	`userId` int NOT NULL,
	`costType` enum('inference','storage','retrieval','embedding','other') NOT NULL,
	`inputTokens` int DEFAULT 0,
	`outputTokens` int DEFAULT 0,
	`totalTokens` int DEFAULT 0,
	`inputCostUsd` int DEFAULT 0,
	`outputCostUsd` int DEFAULT 0,
	`totalCostUsd` int DEFAULT 0,
	`modelId` varchar(255),
	`pricingTier` varchar(100),
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `agent_costs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `agent_errors` (
	`id` int AUTO_INCREMENT NOT NULL,
	`agentId` int NOT NULL,
	`interactionId` int,
	`userId` int NOT NULL,
	`errorType` varchar(255),
	`errorCode` varchar(100),
	`errorMessage` text,
	`stackTrace` text,
	`requestPayload` json,
	`responsePayload` json,
	`severity` enum('low','medium','high','critical') NOT NULL DEFAULT 'medium',
	`resolved` boolean NOT NULL DEFAULT false,
	`resolutionNotes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`resolvedAt` timestamp,
	CONSTRAINT `agent_errors_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `agent_feedback` (
	`id` int AUTO_INCREMENT NOT NULL,
	`interactionId` int NOT NULL,
	`agentId` int NOT NULL,
	`userId` int NOT NULL,
	`rating` int NOT NULL,
	`feedbackType` enum('helpful','not_helpful','incorrect','offensive','other'),
	`comment` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `agent_feedback_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `agent_interactions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`agentId` int NOT NULL,
	`userId` int NOT NULL,
	`sessionId` varchar(255),
	`inputText` text,
	`outputText` text,
	`inputTokens` int DEFAULT 0,
	`outputTokens` int DEFAULT 0,
	`totalTokens` int DEFAULT 0,
	`latencyMs` int,
	`status` enum('success','error','timeout') NOT NULL DEFAULT 'success',
	`errorMessage` text,
	`modelId` varchar(255),
	`framework` varchar(100),
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `agent_interactions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `agent_metrics` (
	`id` int AUTO_INCREMENT NOT NULL,
	`agentId` int NOT NULL,
	`periodStart` timestamp NOT NULL,
	`periodEnd` timestamp NOT NULL,
	`periodType` enum('hourly','daily','weekly','monthly') NOT NULL,
	`totalInteractions` int DEFAULT 0,
	`successfulInteractions` int DEFAULT 0,
	`failedInteractions` int DEFAULT 0,
	`avgLatencyMs` int DEFAULT 0,
	`p50LatencyMs` int DEFAULT 0,
	`p95LatencyMs` int DEFAULT 0,
	`p99LatencyMs` int DEFAULT 0,
	`totalTokens` int DEFAULT 0,
	`totalCostUsd` int DEFAULT 0,
	`avgRating` int DEFAULT 0,
	`npsScore` int DEFAULT 0,
	`uniqueUsers` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `agent_metrics_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `nps_scores` (
	`id` int AUTO_INCREMENT NOT NULL,
	`agentId` int NOT NULL,
	`userId` int NOT NULL,
	`score` int NOT NULL,
	`category` enum('detractor','passive','promoter') NOT NULL,
	`comment` text,
	`context` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `nps_scores_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `token_usage` (
	`id` int AUTO_INCREMENT NOT NULL,
	`agentId` int NOT NULL,
	`interactionId` int NOT NULL,
	`userId` int NOT NULL,
	`modelId` varchar(255) NOT NULL,
	`operationType` enum('chat','embedding','retrieval','generation') NOT NULL,
	`inputTokens` int DEFAULT 0,
	`outputTokens` int DEFAULT 0,
	`totalTokens` int DEFAULT 0,
	`cachedTokens` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `token_usage_id` PRIMARY KEY(`id`)
);
