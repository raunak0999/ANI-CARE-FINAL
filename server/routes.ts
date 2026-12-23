import express, { type Express } from "express";
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { mkdir, rm, unlink } from "node:fs/promises";
import path from "node:path";
import multer from "multer";
import { z } from "zod";
import { insertPetProfileSchema } from "@shared/schema";
import { generateCareRecommendations, generateChatResponse } from "./services/openai";
import { openStorage } from "./storage";
import { dataDir } from "./db";

import { owner, registerAuth, route } from "./auth";

const chat = z.object({ message: z.string().trim().min(1).max(4000) });
const videoTypes = new Map([["video/mp4", "mp4"], ["video/webm", "webm"], ["video/quicktime", "mov"]]);

export async function registerRoutes(app: Express) {
  const uploads = path.join(dataDir, "uploads");
  await mkdir(uploads, { recursive: true });
  const storage = await openStorage();
  const server = createServer(app);
  let closed: Promise<void>;
  server.once("close", () => { closed = storage.close(); });

  app.use("/api", (_req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    next();
  });
  registerAuth(app, storage.db);
  app.use("/api/dashboard", (_req, res, next) => {
    if (!res.locals.account) return res.sendStatus(401);
    next();
  });
  app.get("/api/dashboard", route(async (_req, res) => {
    res.json(await storage.dashboard(res.locals.account.ownerKey));
  }));
  app.param("petId", (_req, res, next, value) => {
    const id = z.coerce.number().int().positive().max(2147483647).safeParse(value);
    if (!id.success) return res.sendStatus(400);
    res.locals.petId = id.data;
    next();
  });
  app.post("/api/dashboard/pets/:petId/activate", route(async (_req, res) => {
    res.sendStatus(await storage.activate(res.locals.account.ownerKey, res.locals.petId) ? 204 : 404);
  }));
  app.delete("/api/dashboard/pets/:petId", route(async (_req, res) => {
    res.sendStatus(await storage.deletePet(res.locals.account.ownerKey, res.locals.petId) ? 204 : 404);
  }));
  const savePet = route(async (req, res) => {
    const input = insertPetProfileSchema.safeParse(req.body);
    if (!input.success) return res.status(400).json({ message: "Invalid pet profile" });
    const key = owner(req, res)!;
    const id = res.locals.petId;
    if (id && !await storage.hasPet(key, id)) return res.sendStatus(404);
    const { name, age, breed, size } = input.data;
    const recommendations = await generateCareRecommendations(name, age, breed, size);
    const saved = await storage.saveProfile(key, input.data, recommendations, id);
    return saved ? res.json(saved) : res.sendStatus(404);
  });
  app.post("/api/pet-profiles", savePet);
  app.put("/api/dashboard/pets/:petId", savePet);
  app.get("/api/pet-profiles", route(async (req, res) => {
    const id = owner(req, res);
    const data = id && await storage.latestProfile(id);
    if (!data) return res.status(404).json({ message: "No profile found" });
    return res.json(data);
  }));

  app.post("/api/chat", route(async (req, res) => {
    const input = chat.safeParse(req.body);
    if (!input.success) return res.status(400).json({ message: "Invalid message" });
    const id = owner(req, res)!;
    const pet = (await storage.latestProfile(id))?.profile;
    const context = pet && `Pet Name: ${pet.name}, Age: ${pet.age}, Breed: ${pet.breed}, Size: ${pet.size ?? "N/A"}`;
    const response = await generateChatResponse(input.data.message, context);
    await storage.saveChat(id, input.data.message, response);
    res.json({ response });
  }));
  app.post("/api/chat-messages", route(async (req, res) => {
    const input = chat.extend({ response: z.string().trim().min(1).max(16000) }).safeParse(req.body);
    if (!input.success) return res.status(400).json({ message: "Invalid chat message" });
    await storage.saveChat(owner(req, res)!, input.data.message, input.data.response);
    res.json({ success: true });
  }));
  app.get("/api/products", route(async (req, res) => {
    const category = req.query.category;
    if (category && typeof category !== "string") return res.sendStatus(400);
    res.json(await storage.products(category === "all" ? undefined : category));
  }));
  app.get("/api/training-programs", route(async (_req, res) => res.json(await storage.programs())));

  const upload = multer({
    storage: multer.diskStorage({
      destination: uploads,
      filename: (_req, file, cb) => cb(null, randomBytes(16).toString("hex") + "." + videoTypes.get(file.mimetype)),
    }),
    fileFilter: (_req, file, cb) => cb(null, videoTypes.has(file.mimetype)),
    limits: { fileSize: 50 * 1024 * 1024, fields: 2, fieldSize: 4096 },
  });
  app.use("/uploads", express.static(uploads, {
    index: false,
    setHeaders: res => res.setHeader("X-Content-Type-Options", "nosniff"),
  }), (_req, res) => { res.sendStatus(404); });
  app.post("/api/reels", upload.single("video"), route(async (req, res) => {
    if (!req.file) return res.status(400).json({ message: "Expected an MP4, WebM or MOV video" });
    const { caption, uploaderName } = req.body;
    try {
      const { ownerHash, ...reel } = await storage.addReel({
        ownerHash: owner(req, res),
        filename: req.file.filename,
        caption: typeof caption === "string" ? caption : "",
        uploaderName: typeof uploaderName === "string" && uploaderName.trim() || "Anonymous",
      });
      res.json({ ...reel, canDelete: true });
    } catch (error) {
      await unlink(req.file.path);
      throw error;
    }
  }));
  app.get("/api/reels", route(async (req, res) => {
    const viewer = owner(req, res);
    res.json((await storage.reels()).map(({ ownerHash, ...reel }) => ({
      ...reel, canDelete: !!viewer && ownerHash === viewer,
      ...(ownerHash === null ? { missingOwner: true } : {}),
    })));
  }));
  app.delete("/api/reels/:id", route(async (req, res) => {
    const id = z.coerce.number().int().positive().max(2147483647).safeParse(req.params.id);
    if (!id.success) return res.sendStatus(400);
    const viewer = owner(req, res);
    if (!viewer) return res.sendStatus(403);
    const deleted = await storage.deleteReel(id.data, viewer, filename =>
      rm(path.join(uploads, path.basename(filename)), { force: true })
    );
    res.sendStatus(deleted ? 204 : 404);
  }));
  return Object.assign(server, { waitForStorageClose: () => closed });
}
