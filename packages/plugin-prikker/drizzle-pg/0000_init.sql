CREATE TABLE "prikker_answers" (
	"participant_id" bigint NOT NULL,
	"option_id" bigint NOT NULL,
	"answer" varchar(8) NOT NULL,
	CONSTRAINT "prikker_answers_participant_id_option_id_pk" PRIMARY KEY("participant_id","option_id")
);
--> statement-breakpoint
CREATE TABLE "prikker_options" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"poll_id" bigint NOT NULL,
	"position" integer NOT NULL,
	"starts_at" timestamp (3) with time zone,
	"ends_at" timestamp (3) with time zone,
	"day" varchar(10),
	"max_participants" integer
);
--> statement-breakpoint
CREATE TABLE "prikker_participants" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"poll_id" bigint NOT NULL,
	"name" varchar(80) NOT NULL,
	"email" varchar(254),
	"note" varchar(500) DEFAULT '' NOT NULL,
	"edit_hash" varchar(64) NOT NULL,
	"user_name" varchar(64),
	"created_at" timestamp (3) with time zone NOT NULL,
	"updated_at" timestamp (3) with time zone NOT NULL,
	CONSTRAINT "prikker_participants_edit_hash_unique" UNIQUE("edit_hash")
);
--> statement-breakpoint
CREATE TABLE "prikker_polls" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"public_hash" varchar(64) NOT NULL,
	"admin_hash" varchar(64) NOT NULL,
	"status" varchar(16) NOT NULL,
	"title" varchar(160) NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"location" varchar(200) DEFAULT '' NOT NULL,
	"online" boolean DEFAULT false NOT NULL,
	"duration_minutes" integer,
	"time_zone" varchar(64) NOT NULL,
	"answer_kind" varchar(16) NOT NULL,
	"show_answers" boolean DEFAULT true NOT NULL,
	"require_email" boolean DEFAULT false NOT NULL,
	"closes_at" timestamp (3) with time zone,
	"chosen_option_id" bigint,
	"organizer_name" varchar(80) NOT NULL,
	"organizer_email" varchar(254) NOT NULL,
	"organizer_user" varchar(64),
	"created_at" timestamp (3) with time zone NOT NULL,
	"confirmed_at" timestamp (3) with time zone,
	"updated_at" timestamp (3) with time zone NOT NULL,
	"delete_after" timestamp (3) with time zone NOT NULL,
	CONSTRAINT "prikker_polls_public_hash_unique" UNIQUE("public_hash"),
	CONSTRAINT "prikker_polls_admin_hash_unique" UNIQUE("admin_hash")
);
--> statement-breakpoint
ALTER TABLE "prikker_answers" ADD CONSTRAINT "prikker_answers_participant_id_prikker_participants_id_fk" FOREIGN KEY ("participant_id") REFERENCES "public"."prikker_participants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prikker_answers" ADD CONSTRAINT "prikker_answers_option_id_prikker_options_id_fk" FOREIGN KEY ("option_id") REFERENCES "public"."prikker_options"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prikker_options" ADD CONSTRAINT "prikker_options_poll_id_prikker_polls_id_fk" FOREIGN KEY ("poll_id") REFERENCES "public"."prikker_polls"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prikker_participants" ADD CONSTRAINT "prikker_participants_poll_id_prikker_polls_id_fk" FOREIGN KEY ("poll_id") REFERENCES "public"."prikker_polls"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_prikker_answers_option" ON "prikker_answers" USING btree ("option_id");--> statement-breakpoint
CREATE INDEX "idx_prikker_options_poll" ON "prikker_options" USING btree ("poll_id");--> statement-breakpoint
CREATE INDEX "idx_prikker_participants_poll" ON "prikker_participants" USING btree ("poll_id");--> statement-breakpoint
CREATE INDEX "idx_prikker_polls_delete_after" ON "prikker_polls" USING btree ("delete_after");--> statement-breakpoint
CREATE INDEX "idx_prikker_polls_organizer_user" ON "prikker_polls" USING btree ("organizer_user");