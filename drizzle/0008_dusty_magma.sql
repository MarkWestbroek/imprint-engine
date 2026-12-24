CREATE TABLE `translation_log` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`at` datetime(3) NOT NULL,
	`provider` varchar(20) NOT NULL,
	`model` varchar(80),
	`from_lang` varchar(16) NOT NULL,
	`to_lang` varchar(16) NOT NULL,
	`slug` varchar(255) NOT NULL,
	`user_name` varchar(100) NOT NULL,
	`input_tokens` int NOT NULL DEFAULT 0,
	`output_tokens` int NOT NULL DEFAULT 0,
	`characters` int NOT NULL DEFAULT 0,
	`cost_micro` int,
	CONSTRAINT `translation_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `idx_translation_log_at` ON `translation_log` (`at`);