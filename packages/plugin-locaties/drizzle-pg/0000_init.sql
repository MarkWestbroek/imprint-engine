CREATE TABLE "locaties_offers" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"created_at" timestamp (3) with time zone NOT NULL,
	"locale" varchar(5) NOT NULL,
	"name" varchar(120) NOT NULL,
	"email" varchar(254) NOT NULL,
	"place" varchar(200) NOT NULL,
	"address" varchar(300) NOT NULL,
	"country" varchar(80) NOT NULL,
	"lat" double precision,
	"lng" double precision,
	"available_from" varchar(10) NOT NULL,
	"available_to" varchar(10) NOT NULL,
	"capacity" integer,
	"costs" varchar(500) NOT NULL,
	"remarks" text NOT NULL
);
--> statement-breakpoint
CREATE INDEX "locaties_offers_created" ON "locaties_offers" USING btree ("created_at");