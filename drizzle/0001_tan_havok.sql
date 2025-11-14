CREATE TABLE `a2a_servers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`endpoint` varchar(512) NOT NULL,
	`protocol` varchar(50) NOT NULL DEFAULT 'a2a',
	`authentication` json,
	`capabilities` json,
	`status` enum('active','inactive','failed') NOT NULL DEFAULT 'active',
	`lastHealthCheck` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `a2a_servers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `agent_endpoints` (
	`id` int AUTO_INCREMENT NOT NULL,
	`agentId` int NOT NULL,
	`endpointArn` varchar(512),
	`endpointId` varchar(255),
	`endpointUrl` varchar(512),
	`status` enum('creating','active','updating','failed','deleting') NOT NULL DEFAULT 'creating',
	`version` varchar(50),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `agent_endpoints_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `agent_memory` (
	`id` int AUTO_INCREMENT NOT NULL,
	`agentId` int NOT NULL,
	`memoryId` varchar(255),
	`memoryArn` varchar(512),
	`memoryType` enum('short','long') NOT NULL,
	`strategy` varchar(100),
	`configuration` json,
	`enabled` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `agent_memory_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `agent_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`agentId` int NOT NULL,
	`sessionId` varchar(255) NOT NULL,
	`userId` int NOT NULL,
	`status` enum('active','completed','failed') NOT NULL DEFAULT 'active',
	`metadata` json,
	`startedAt` timestamp NOT NULL DEFAULT (now()),
	`endedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `agent_sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `agents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`credentialId` int NOT NULL,
	`agentRuntimeArn` varchar(512),
	`agentRuntimeId` varchar(255),
	`name` varchar(255) NOT NULL,
	`description` text,
	`modelId` varchar(255),
	`instructions` text,
	`framework` varchar(100),
	`protocol` enum('http','mcp','a2a') NOT NULL DEFAULT 'http',
	`status` enum('creating','active','failed','deleting') NOT NULL DEFAULT 'creating',
	`version` varchar(50),
	`configuration` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `agents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `aws_credentials` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`accessKeyId` varchar(255) NOT NULL,
	`secretAccessKey` text NOT NULL,
	`region` varchar(50) NOT NULL DEFAULT 'us-east-1',
	`isDefault` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `aws_credentials_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `credential_providers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`credentialId` int NOT NULL,
	`providerId` varchar(255),
	`providerArn` varchar(512),
	`name` varchar(255) NOT NULL,
	`providerType` enum('oauth2','apikey') NOT NULL,
	`configuration` json,
	`status` enum('creating','active','failed','deleting') NOT NULL DEFAULT 'creating',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `credential_providers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `data_sources` (
	`id` int AUTO_INCREMENT NOT NULL,
	`knowledgeBaseId` int NOT NULL,
	`dataSourceId` varchar(255),
	`name` varchar(255) NOT NULL,
	`sourceType` varchar(100),
	`s3BucketName` varchar(255),
	`s3Prefix` varchar(512),
	`configuration` json,
	`status` enum('creating','active','failed','deleting') NOT NULL DEFAULT 'creating',
	`lastIngestionAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `data_sources_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `execution_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`agentId` int NOT NULL,
	`sessionId` varchar(255),
	`logType` enum('info','error','trace','metric') NOT NULL,
	`message` text,
	`metadata` json,
	`timestamp` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `execution_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `gateway_targets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`gatewayId` int NOT NULL,
	`targetId` varchar(255),
	`name` varchar(255) NOT NULL,
	`targetType` enum('lambda','openapi','smithy','mcp') NOT NULL,
	`configuration` json,
	`authConfig` json,
	`status` enum('creating','active','failed','deleting') NOT NULL DEFAULT 'creating',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `gateway_targets_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `gateways` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`credentialId` int NOT NULL,
	`gatewayId` varchar(255),
	`gatewayArn` varchar(512),
	`name` varchar(255) NOT NULL,
	`description` text,
	`status` enum('creating','active','failed','deleting') NOT NULL DEFAULT 'creating',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `gateways_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `knowledge_bases` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`credentialId` int NOT NULL,
	`knowledgeBaseId` varchar(255),
	`knowledgeBaseArn` varchar(512),
	`name` varchar(255) NOT NULL,
	`description` text,
	`embeddingModelArn` varchar(512),
	`vectorStoreType` varchar(100),
	`vectorStoreConfig` json,
	`status` enum('creating','active','failed','deleting') NOT NULL DEFAULT 'creating',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `knowledge_bases_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `mcp_servers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`endpoint` varchar(512) NOT NULL,
	`protocol` varchar(50) NOT NULL DEFAULT 'mcp',
	`authentication` json,
	`status` enum('active','inactive','failed') NOT NULL DEFAULT 'active',
	`lastHealthCheck` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `mcp_servers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `workload_identities` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`credentialId` int NOT NULL,
	`identityId` varchar(255),
	`identityArn` varchar(512),
	`name` varchar(255) NOT NULL,
	`identityProvider` varchar(100),
	`configuration` json,
	`status` enum('creating','active','failed','deleting') NOT NULL DEFAULT 'creating',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `workload_identities_id` PRIMARY KEY(`id`)
);
