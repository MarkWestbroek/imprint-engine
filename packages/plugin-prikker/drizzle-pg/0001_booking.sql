CREATE TABLE "prikker_booking_pages" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"public_hash" varchar(64) NOT NULL,
	"admin_hash" varchar(64) NOT NULL,
	"status" varchar(16) NOT NULL,
	"title" varchar(160) NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"location" varchar(200) DEFAULT '' NOT NULL,
	"owner_name" varchar(80) NOT NULL,
	"owner_email" varchar(254) NOT NULL,
	"calendar_cipher" text NOT NULL,
	"duration_minutes" integer NOT NULL,
	"days" varchar(7) NOT NULL,
	"day_from" varchar(5) NOT NULL,
	"day_until" varchar(5) NOT NULL,
	"buffer_minutes" integer DEFAULT 0 NOT NULL,
	"notice_hours" integer DEFAULT 24 NOT NULL,
	"horizon_days" integer DEFAULT 28 NOT NULL,
	"time_zone" varchar(64) NOT NULL,
	"created_at" timestamp (3) with time zone NOT NULL,
	"confirmed_at" timestamp (3) with time zone,
	"updated_at" timestamp (3) with time zone NOT NULL,
	"delete_after" timestamp (3) with time zone NOT NULL,
	CONSTRAINT "prikker_booking_pages_public_hash_unique" UNIQUE("public_hash"),
	CONSTRAINT "prikker_booking_pages_admin_hash_unique" UNIQUE("admin_hash")
);
--> statement-breakpoint
CREATE TABLE "prikker_booking_requests" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"page_id" bigint NOT NULL,
	"starts_at" timestamp (3) with time zone NOT NULL,
	"ends_at" timestamp (3) with time zone NOT NULL,
	"name" varchar(80) NOT NULL,
	"email" varchar(254) NOT NULL,
	"subject" varchar(160) DEFAULT '' NOT NULL,
	"note" varchar(1000) DEFAULT '' NOT NULL,
	"created_at" timestamp (3) with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "prikker_booking_requests" ADD CONSTRAINT "prikker_booking_requests_page_id_prikker_booking_pages_id_fk" FOREIGN KEY ("page_id") REFERENCES "public"."prikker_booking_pages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_prikker_booking_pages_delete_after" ON "prikker_booking_pages" USING btree ("delete_after");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_prikker_booking_requests_start" ON "prikker_booking_requests" USING btree ("page_id","starts_at");--> statement-breakpoint
CREATE INDEX "idx_prikker_booking_requests_ends" ON "prikker_booking_requests" USING btree ("ends_at");