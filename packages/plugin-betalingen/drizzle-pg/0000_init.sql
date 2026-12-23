CREATE TABLE "betalingen_lines" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"order_id" bigint NOT NULL,
	"code" varchar(40) NOT NULL,
	"name" varchar(120) NOT NULL,
	"unit_cents" integer NOT NULL,
	"quantity" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "betalingen_orders" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"ref" varchar(12) NOT NULL,
	"token" varchar(22) NOT NULL,
	"status" varchar(16) NOT NULL,
	"kind" varchar(32) NOT NULL,
	"item" varchar(200) NOT NULL,
	"title" varchar(300) NOT NULL,
	"locale" varchar(5) NOT NULL,
	"buyer_name" varchar(120) NOT NULL,
	"buyer_email" varchar(254) NOT NULL,
	"total_cents" integer NOT NULL,
	"test" boolean NOT NULL,
	"created_at" timestamp (3) with time zone NOT NULL,
	"hold_until" timestamp (3) with time zone NOT NULL,
	"paid_at" timestamp (3) with time zone,
	"mailed_at" timestamp (3) with time zone,
	"oversold" boolean DEFAULT false NOT NULL,
	CONSTRAINT "betalingen_orders_ref_unique" UNIQUE("ref"),
	CONSTRAINT "betalingen_orders_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "betalingen_payments" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"order_id" bigint NOT NULL,
	"provider" varchar(16) NOT NULL,
	"provider_id" varchar(64) NOT NULL,
	"checkout_url" text,
	"status" varchar(16) NOT NULL,
	"amount_cents" integer NOT NULL,
	"updated_at" timestamp (3) with time zone NOT NULL,
	CONSTRAINT "betalingen_payments_order_id_unique" UNIQUE("order_id"),
	CONSTRAINT "uq_betalingen_payments_provider" UNIQUE("provider","provider_id")
);
--> statement-breakpoint
CREATE TABLE "betalingen_tickets" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"order_id" bigint NOT NULL,
	"position" integer NOT NULL,
	"code" varchar(22) NOT NULL,
	"name" varchar(120) NOT NULL,
	"issued_at" timestamp (3) with time zone NOT NULL,
	CONSTRAINT "betalingen_tickets_code_unique" UNIQUE("code"),
	CONSTRAINT "uq_betalingen_tickets_position" UNIQUE("order_id","position")
);
--> statement-breakpoint
ALTER TABLE "betalingen_lines" ADD CONSTRAINT "betalingen_lines_order_id_betalingen_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."betalingen_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "betalingen_payments" ADD CONSTRAINT "betalingen_payments_order_id_betalingen_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."betalingen_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "betalingen_tickets" ADD CONSTRAINT "betalingen_tickets_order_id_betalingen_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."betalingen_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_betalingen_lines_order" ON "betalingen_lines" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "idx_betalingen_orders_item" ON "betalingen_orders" USING btree ("kind","item","status");--> statement-breakpoint
CREATE INDEX "idx_betalingen_orders_created" ON "betalingen_orders" USING btree ("created_at");