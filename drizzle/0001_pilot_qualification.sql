ALTER TABLE pilot_submissions ADD COLUMN formula TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE pilot_submissions ADD COLUMN production TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE pilot_submissions ADD COLUMN run_budget TEXT NOT NULL DEFAULT '';
