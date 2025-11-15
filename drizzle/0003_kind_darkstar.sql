CREATE TABLE `budget_alert_triggers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`alertId` int NOT NULL,
	`agentId` int,
	`userId` int NOT NULL,
	`threshold` int NOT NULL,
	`actualCost` int NOT NULL,
	`period` enum('daily','weekly','monthly') NOT NULL,
	`periodStart` timestamp NOT NULL,
	`periodEnd` timestamp NOT NULL,
	`notificationSent` boolean NOT NULL DEFAULT false,
	`agentPaused` boolean NOT NULL DEFAULT false,
	`acknowledged` boolean NOT NULL DEFAULT false,
	`acknowledgedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `budget_alert_triggers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `budget_alerts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`agentId` int,
	`name` varchar(255) NOT NULL,
	`threshold` int NOT NULL,
	`period` enum('daily','weekly','monthly') NOT NULL,
	`enabled` boolean NOT NULL DEFAULT true,
	`notifyEmail` boolean NOT NULL DEFAULT true,
	`notifyInApp` boolean NOT NULL DEFAULT true,
	`pauseAgent` boolean NOT NULL DEFAULT false,
	`lastTriggered` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `budget_alerts_id` PRIMARY KEY(`id`)
);
