-- One-time baseline for an empty database or AniCare's original public schema.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL search_path = public;

CREATE TABLE IF NOT EXISTS "care_recommendations" (
	"id" serial PRIMARY KEY NOT NULL,
	"pet_profile_id" integer NOT NULL,
	"category" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"tips" text[] NOT NULL,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "chat_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"message" text NOT NULL,
	"response" text NOT NULL,
	"timestamp" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "pet_profiles" (
	"owner_hash" text,
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"age" text NOT NULL,
	"breed" text NOT NULL,
	"size" text,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "products" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"price" real NOT NULL,
	"category" text NOT NULL,
	"image_url" text NOT NULL,
	"is_recommended" boolean DEFAULT false,
	"is_bestseller" boolean DEFAULT false,
	"is_vet_approved" boolean DEFAULT false,
	"rating" real DEFAULT 5
);

CREATE TABLE IF NOT EXISTS "reels" (
	"id" serial PRIMARY KEY NOT NULL,
	"filename" text NOT NULL,
	"caption" text NOT NULL,
	"uploader_name" text NOT NULL,
	"uploaded_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "training_programs" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"age_group" text NOT NULL,
	"breed_suitability" text[],
	"tips" text[] NOT NULL,
	"icon" text NOT NULL,
	"category" text NOT NULL
);
CREATE TABLE IF NOT EXISTS "accounts" (
	"owner_key" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"password_hash" text,
	"google_subject" text,
	"active_pet_id" integer REFERENCES pet_profiles(id) ON DELETE SET NULL,
	CONSTRAINT "accounts_email_unique" UNIQUE("email"),
	CONSTRAINT "accounts_google_subject_unique" UNIQUE("google_subject")
);

CREATE TABLE IF NOT EXISTS "sessions" (
	"digest" text PRIMARY KEY NOT NULL,
	"owner_key" text NOT NULL REFERENCES accounts(owner_key) ON DELETE CASCADE,
	"expires_at" timestamp with time zone NOT NULL
);

ALTER TABLE pet_profiles ADD COLUMN IF NOT EXISTS owner_hash text;
ALTER TABLE reels ADD COLUMN IF NOT EXISTS owner_hash text;

-- Abort if existing tables lack columns required by this release.
SELECT id, name, age, breed, size, created_at, owner_hash FROM pet_profiles LIMIT 0;
SELECT id, filename, caption, uploader_name, uploaded_at, owner_hash FROM reels LIMIT 0;
SELECT owner_key, email, password_hash, google_subject, active_pet_id FROM accounts LIMIT 0;
SELECT digest, owner_key, expires_at FROM sessions LIMIT 0;
SELECT id, pet_profile_id, category, title, description, tips, created_at FROM care_recommendations LIMIT 0;
SELECT id, session_id, message, response, timestamp FROM chat_messages LIMIT 0;
SELECT id, name, description, price, category, image_url, is_recommended, is_bestseller, is_vet_approved, rating FROM products LIMIT 0;
SELECT id, title, description, age_group, breed_suitability, tips, icon, category FROM training_programs LIMIT 0;
-- AniCare uses a direct server connection and its own sessions. On Supabase
-- only the backend should access these tables, including the public catalog.
DO $security$
DECLARE
  app_table text;
  client_role text;
BEGIN
  IF to_regrole('anon') IS NOT NULL AND to_regrole('authenticated') IS NOT NULL THEN
    FOREACH app_table IN ARRAY ARRAY[
      'accounts', 'sessions', 'reels', 'pet_profiles', 'care_recommendations',
      'chat_messages', 'products', 'training_programs'
    ] LOOP
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', app_table);
      EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated', app_table);
      FOREACH client_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
        IF has_any_column_privilege(client_role, 'public.' || app_table, 'SELECT, INSERT, UPDATE, REFERENCES')
           OR has_table_privilege(client_role, 'public.' || app_table, 'DELETE, TRUNCATE, TRIGGER') THEN
          RAISE EXCEPTION 'Unexpected remaining privileges for % on %', client_role, app_table;
        END IF;
      END LOOP;
    END LOOP;
  END IF;
END
$security$;
COMMIT;

SELECT tablename AS table_name, rowsecurity AS security_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('accounts', 'sessions', 'reels', 'pet_profiles',
                    'care_recommendations', 'chat_messages', 'products', 'training_programs')
ORDER BY tablename;
