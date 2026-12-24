CREATE TABLE "translation_proposals" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"type" varchar(40) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"lang" varchar(16) NOT NULL,
	"source_lang" varchar(16) NOT NULL,
	"source_version" varchar(40) NOT NULL,
	"base_version" varchar(40) NOT NULL,
	"data" text NOT NULL,
	"changes" text NOT NULL,
	"note" varchar(300) DEFAULT '' NOT NULL,
	"created_at" timestamp (3) with time zone NOT NULL,
	"created_by" varchar(100) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "uq_translation_proposals" ON "translation_proposals" USING btree ("type","slug","lang");