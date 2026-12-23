CREATE TABLE "accounts" (
	"owner_key" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"password_hash" text,
	"google_subject" text,
	"active_pet_id" integer,
	CONSTRAINT "accounts_email_unique" UNIQUE("email"),
	CONSTRAINT "accounts_google_subject_unique" UNIQUE("google_subject")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"digest" text PRIMARY KEY NOT NULL,
	"owner_key" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_active_pet_id_pet_profiles_id_fk" FOREIGN KEY ("active_pet_id") REFERENCES "public"."pet_profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_owner_key_accounts_owner_key_fk" FOREIGN KEY ("owner_key") REFERENCES "public"."accounts"("owner_key") ON DELETE cascade ON UPDATE no action;