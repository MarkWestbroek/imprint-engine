ALTER TABLE "prikker_polls" ADD COLUMN "invite_sequence" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "prikker_polls" ADD COLUMN "invited_at" timestamp (3) with time zone;--> statement-breakpoint
ALTER TABLE "prikker_polls" ADD COLUMN "invited_option_id" bigint;--> statement-breakpoint
ALTER TABLE "prikker_polls" ADD COLUMN "reminded_at" timestamp (3) with time zone;