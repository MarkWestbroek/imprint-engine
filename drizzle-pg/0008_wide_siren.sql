CREATE TABLE "translation_log" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"at" timestamp (3) with time zone NOT NULL,
	"provider" varchar(20) NOT NULL,
	"model" varchar(80),
	"from_lang" varchar(16) NOT NULL,
	"to_lang" varchar(16) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"user_name" varchar(100) NOT NULL,
	"input_tokens" integer DEFAULT 0 NOT NULL,
	"output_tokens" integer DEFAULT 0 NOT NULL,
	"characters" integer DEFAULT 0 NOT NULL,
	"cost_micro" integer
);
--> statement-breakpoint
CREATE INDEX "idx_translation_log_at" ON "translation_log" USING btree ("at");