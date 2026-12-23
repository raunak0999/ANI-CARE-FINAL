import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import express from "express";

test("AniCare API with isolated local PostgreSQL", async t => {
  const dir = await mkdtemp(join(tmpdir(), "anicare-"));
  process.env.ANICARE_DATA_DIR = dir;
  delete process.env.DATABASE_URL;
  delete process.env.OPENAI_API_KEY;
  delete process.env.GOOGLE_CLIENT_ID;
  const { registerRoutes } = await import("../server/routes");
  async function start() {
    const server = await registerRoutes(express().use(express.json()));
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const addr = server.address();
    assert(addr && typeof addr === "object");
    return {
      request: (path: string, options?: RequestInit) => fetch(`http://127.0.0.1:${addr.port}${path}`, options),
      async stop() {
        server.close();
        await once(server, "close");
        await server.waitForStorageClose();
      },
    };
  }
  let api = await start();
  t.after(async () => {
    await api.stop();
    await rm(dir, { recursive: true, force: true });
  });
  const profiles = "/api/pet-profiles";
  const post = (path: string, body: object, cookie = "") => api.request(path, {
    method: "POST", headers: { "Content-Type": "application/json", cookie }, body: JSON.stringify(body),
  });
  const profile = (cookie: string) => api.request(profiles, { headers: { cookie } });
  const pet = { name: "Milo", age: "Adult", breed: "Lab" };
  async function create(name: string) {
    const result = await post(profiles, { ...pet, name });
    assert.equal(result.status, 200);
    const cookie = result.headers.get("set-cookie")!;
    assert.match(cookie, /HttpOnly/);
    const data = await result.json();
    assert.equal(data.profile.ownerHash, undefined);
    assert.ok(data.recommendations.health.tips.length);
    return cookie.split(";")[0];
  }
  const first = await create("Milo");
  const second = await create("Coco");
  await t.test("profiles and chat context are private", async () => {
    assert.equal((await profile("")).status, 404);
    assert.equal((await profile("anicare=invalid")).status, 404);
    assert.equal((await (await profile(first)).json()).profile.name, "Milo");
    assert.equal((await (await profile(second)).json()).profile.name, "Coco");
    assert.equal((await post(profiles, { ...pet, name: " " }, first)).status, 400);
    const chat = { message: "Hello", sessionId: first };
    const personal = await (await post("/api/chat", chat, first)).json();
    const guest = await (await post("/api/chat", chat)).json();
    assert.match(personal.response, /profile/);
    assert.doesNotMatch(guest.response, /profile/);
  });
  await t.test("catalog filtering and training", async () => {
    const products = await (await api.request("/api/products?category=Grooming")).json();
    assert.equal(products.length, 3);
    for (const item of products) assert.equal(item.category, "Grooming");
    assert.ok((await (await api.request("/api/training-programs")).json()).length);
  });
  await t.test("restart retains profiles, recommendations and uploaded media without duplicating seeds", async () => {
    const form = new FormData();
    form.append("video", new Blob(["sample"], { type: "video/mp4" }), "demo.mp4");
    const upload = await api.request("/api/reels", { method: "POST", body: form });
    assert.equal(upload.status, 200);
    const reel = await upload.json();
    const uploader = upload.headers.get("set-cookie")!.split(";")[0];
    assert.equal(reel.canDelete, true);
    assert.equal(reel.ownerHash, undefined);
    const before = await (await profile(first)).json();
    await api.stop();
    api = await start();
    assert.deepEqual(await (await profile(first)).json(), before);
    assert.equal((await (await api.request("/api/products")).json()).length, 8);
    assert.deepEqual(await (await api.request("/api/reels", { headers: { cookie: uploader } })).json(), [reel]);
    const url = "/uploads/" + reel.filename;
    const remove = (cookie: string) => api.request("/api/reels/" + reel.id, {
      method: "DELETE", headers: { cookie },
    });
    assert.deepEqual(await (await api.request("/api/reels")).json(), [{ ...reel, canDelete: false }]);
    assert.equal((await remove("")).status, 403);
    assert.equal((await remove(second)).status, 404);
    assert.equal(await (await api.request(url)).text(), "sample");
    assert.equal((await remove(uploader)).status, 204);
    assert.equal((await remove(uploader)).status, 404);
    assert.equal((await api.request(url)).status, 404);
    assert.deepEqual(await (await api.request("/api/reels")).json(), []);
  });
  await t.test("accounts isolate pets, active context and reels across devices and logout", async () => {
    const credentials = { email: "Owner@example.test", password: crypto.randomUUID() };
    const session = async (method: string, body: object, cookie = "") => {
      const result = await post("/api/auth/" + method, body, cookie);
      assert.equal(result.status, 204);
      const header = result.headers.getSetCookie().find(value => value.startsWith("anicare_session="))!;
      assert.match(header, /HttpOnly/);
      return header.split(";")[0];
    };
    const dashboard = (cookie: string) => api.request("/api/dashboard", { headers: { cookie } });
    const remove = (path: string, cookie: string) => api.request(path, { method: "DELETE", headers: { cookie } });
    assert.equal((await dashboard(first)).status, 401);
    assert.equal((await post("/api/auth/google", { credential: "invalid" })).status, 503);
    const owner = await session("signup", { ...credentials, importGuest: true }, first);
    assert.equal((await profile(first)).status, 404);
    assert.equal((await post("/api/auth/signup", credentials)).status, 401);
    assert.equal((await post("/api/auth/login", { ...credentials, password: crypto.randomUUID() })).status, 401);
    const stranger = await session("signup", { ...credentials, email: "another@example.test" });
    const initial = await (await dashboard(owner)).json();
    assert.equal(initial.pets[0].name, "Milo");
    const path = "/api/dashboard/pets/" + initial.activePetId;
    const update = (cookie: string) => api.request(path, { method: "PUT",
      headers: { cookie, "Content-Type": "application/json" }, body: JSON.stringify({ ...pet, name: "Buddy" }) });
    assert.equal((await update(stranger)).status, 404);
    assert.equal((await remove(path, stranger)).status, 404);
    assert.equal((await post(path + "/activate", {}, stranger)).status, 404);
    assert.equal((await update(owner)).status, 200);
    assert.equal((await post(profiles, { ...pet, name: "Sunny" }, owner)).status, 200);
    assert.equal((await (await profile(owner)).json()).profile.name, "Sunny");
    assert.equal((await post(path + "/activate", {}, owner)).status, 204);
    const form = new FormData();
    form.append("video", new Blob(["test"], { type: "video/mp4" }), "pet.mp4");
    const upload = await api.request("/api/reels", { method: "POST", headers: { cookie: owner }, body: form });
    const reelPath = "/api/reels/" + (await upload.json()).id;
    assert.equal((await remove(reelPath, stranger)).status, 404);
    assert.deepEqual((await (await dashboard(stranger)).json()).reels, []);
    assert.equal((await post("/api/auth/logout", {}, owner)).status, 204);
    assert.equal((await dashboard(owner)).status, 401);
    await api.stop();
    api = await start();
    const device = await session("login", { ...credentials, email: credentials.email.toLowerCase() });
    assert.equal((await (await profile(device)).json()).profile.name, "Buddy");
    const library = await (await dashboard(device)).json();
    assert.equal(library.pets.length, 2);
    assert.equal(library.reels.length, 1);
    assert.equal((await remove(reelPath, device)).status, 204);
    assert.equal((await remove(path, device)).status, 204);
    assert.equal((await (await profile(device)).json()).profile.name, "Sunny");
  });
});
