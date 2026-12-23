CREATE TABLE "care_recommendations" (
	"id" serial PRIMARY KEY NOT NULL,
	"pet_profile_id" integer NOT NULL,
	"category" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"tips" text[] NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "chat_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"message" text NOT NULL,
	"response" text NOT NULL,
	"timestamp" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "pet_profiles" (
	"owner_hash" text,
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"age" text NOT NULL,
	"breed" text NOT NULL,
	"size" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "products" (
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
--> statement-breakpoint
CREATE TABLE "reels" (
	"id" serial PRIMARY KEY NOT NULL,
	"filename" text NOT NULL,
	"caption" text NOT NULL,
	"uploader_name" text NOT NULL,
	"uploaded_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "training_programs" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"age_group" text NOT NULL,
	"breed_suitability" text[],
	"tips" text[] NOT NULL,
	"icon" text NOT NULL,
	"category" text NOT NULL
);
