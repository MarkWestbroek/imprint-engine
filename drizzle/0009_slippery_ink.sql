CREATE TABLE `translation_proposals` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`type` varchar(40) NOT NULL,
	`slug` varchar(255) NOT NULL,
	`lang` varchar(16) NOT NULL,
	`source_lang` varchar(16) NOT NULL,
	`source_version` varchar(40) NOT NULL,
	`base_version` varchar(40) NOT NULL,
	`data` longtext NOT NULL,
	`changes` longtext NOT NULL,
	`note` varchar(300) NOT NULL DEFAULT '',
	`created_at` datetime(3) NOT NULL,
	`created_by` varchar(100) NOT NULL,
	CONSTRAINT `translation_proposals_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_translation_proposals` UNIQUE(`type`,`slug`,`lang`)
);
