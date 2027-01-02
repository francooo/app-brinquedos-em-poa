DROP INDEX "photos_place_status_idx";--> statement-breakpoint
CREATE INDEX "photos_place_idx" ON "photos" USING btree ("place_id","created_at");--> statement-breakpoint
CREATE INDEX "photos_user_idx" ON "photos" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "photos" DROP COLUMN "url";--> statement-breakpoint
ALTER TABLE "photos" DROP COLUMN "status";--> statement-breakpoint
DROP TYPE "public"."moderation_status";