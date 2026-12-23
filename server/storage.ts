import { and, desc, eq, sql } from "drizzle-orm";
import { accounts, petProfiles, careRecommendations, products, trainingPrograms, reels, chatMessages,
  recommendationGroup, type InsertPetProfile, type CareRecommendationGroup } from "@shared/schema";
import { connect } from "./db";
import { productData, trainingData } from "./seed";

export async function openStorage() {
  const { db, close } = await connect();
  await db.transaction(async tx => {
    await tx.execute(sql`lock table products, training_programs in share row exclusive mode`);
    if (!(await tx.select().from(products).limit(1)).length) {
      await tx.insert(products).values(productData);
    }
    if (!(await tx.select().from(trainingPrograms).limit(1)).length) {
      await tx.insert(trainingPrograms).values(trainingData);
    }
  });

  const owned = (key: string, id: number) => and(eq(petProfiles.ownerHash, key), eq(petProfiles.id, id));
  const activeFirst = (key: string) => desc(sql`${petProfiles.id} = (select ${accounts.activePetId} from ${accounts} where ${accounts.ownerKey} = ${key})`);
  return {
    db, close,
    async dashboard(key: string) {
      const pets = await db.select({ id: petProfiles.id, name: petProfiles.name, age: petProfiles.age,
        breed: petProfiles.breed, size: petProfiles.size }).from(petProfiles)
        .where(eq(petProfiles.ownerHash, key)).orderBy(activeFirst(key), desc(petProfiles.id));
      const uploads = await db.select({ id: reels.id, filename: reels.filename, caption: reels.caption,
        uploaderName: reels.uploaderName }).from(reels).where(eq(reels.ownerHash, key)).orderBy(desc(reels.id));
      return { pets, activePetId: pets[0]?.id ?? null, reels: uploads };
    },
    async hasPet(key: string, id: number) {
      return !!(await db.select({ id: petProfiles.id }).from(petProfiles).where(owned(key, id))).length;
    },
    async activate(key: string, id: number) {
      const [row] = await db.update(accounts).set({ activePetId: id }).where(and(eq(accounts.ownerKey, key),
        sql`exists (select 1 from ${petProfiles} where ${owned(key, id)})`)).returning();
      return !!row;
    },
    async deletePet(key: string, id: number) {
      return db.transaction(async tx => {
        const [pet] = await tx.delete(petProfiles).where(owned(key, id)).returning();
        if (!pet) return false;
        await tx.delete(careRecommendations).where(eq(careRecommendations.petProfileId, id));
        return true;
      });
    },
    async saveProfile(ownerHash: string, input: InsertPetProfile, recommendations: CareRecommendationGroup, id?: number) {
      return db.transaction(async tx => {
        const [row] = id
          ? await tx.update(petProfiles).set({ ...input, size: input.size || null }).where(owned(ownerHash, id)).returning()
          : await tx.insert(petProfiles).values({ ...input, ownerHash }).returning();
        if (!row) return null;
        if (id) await tx.delete(careRecommendations).where(eq(careRecommendations.petProfileId, id));
        await tx.update(accounts).set({ activePetId: row.id }).where(eq(accounts.ownerKey, ownerHash));
        await tx.insert(careRecommendations).values(
          Object.entries(recommendations).map(([category, advice]) => ({
            petProfileId: row.id, category, ...advice,
          }))
        );
        const { ownerHash: _, ...profile } = row;
        return { profile, recommendations };
      });
    },
    async latestProfile(owner: string) {
      const [row] = await db.select().from(petProfiles).where(eq(petProfiles.ownerHash, owner))
        .orderBy(activeFirst(owner), desc(petProfiles.id)).limit(1);
      if (!row) return null;
      const { ownerHash, ...profile } = row;
      const entries = await db.select().from(careRecommendations)
        .where(eq(careRecommendations.petProfileId, profile.id));
      const recommendations = recommendationGroup.parse(Object.fromEntries(
        entries.map(advice => [advice.category, advice])
      ));
      return { profile, recommendations };
    },
    products: (category?: string) => db.select().from(products)
      .where(category ? eq(products.category, category) : undefined).orderBy(products.id),
    programs: () => db.select().from(trainingPrograms).orderBy(trainingPrograms.id),
    reels: () => db.select().from(reels).orderBy(desc(reels.id)),
    async addReel(input: typeof reels.$inferInsert) {
      const [row] = await db.insert(reels).values(input).returning();
      return row;
    },
    async deleteReel(id: number, ownerHash: string, removeFile: (filename: string) => Promise<void>) {
      return db.transaction(async tx => {
        const [row] = await tx.delete(reels)
          .where(and(eq(reels.id, id), eq(reels.ownerHash, ownerHash)))
          .returning();
        if (!row) return false;
        await removeFile(row.filename);
        return true;
      });
    },
    saveChat: (sessionId: string, message: string, response: string) =>
      db.insert(chatMessages).values({ sessionId, message, response }),
  };
}
