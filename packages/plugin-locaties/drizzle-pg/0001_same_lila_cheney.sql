ALTER TABLE "locaties_offers" ADD COLUMN "phone" varchar(40) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "locaties_offers" ADD COLUMN "address_line2" varchar(200) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "locaties_offers" ADD COLUMN "postal_code" varchar(20) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "locaties_offers" ADD COLUMN "city" varchar(120) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "locaties_offers" ADD COLUMN "status" varchar(20) DEFAULT 'new' NOT NULL;--> statement-breakpoint
ALTER TABLE "locaties_offers" ADD COLUMN "priority" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "locaties_offers" ADD COLUMN "notes" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "locaties_offers" ADD COLUMN "updated_at" timestamp (3) with time zone;--> statement-breakpoint
ALTER TABLE "locaties_offers" ADD COLUMN "updated_by" varchar(80) DEFAULT '' NOT NULL;