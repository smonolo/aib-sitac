ALTER TABLE "aib_sitac"."users" ADD COLUMN "google_id" text;--> statement-breakpoint
ALTER TABLE "aib_sitac"."users" ADD CONSTRAINT "users_google_id_unique" UNIQUE("google_id");