import { createDoc } from "@/lib/editor/defaults";
import type { Doc } from "@/lib/editor/types";
import type { AssetAdapter, Asset, Folder, Project, ProjectAdapter, ProjectVersion } from "../types";
import { TEMPLATE_SEED } from "./seed/templates";
import { daysAgo, delay, load, makeId, nowIso, save } from "./store";

function docFromTemplate(i: number, name: string): Doc {
  const t = TEMPLATE_SEED[i * 7 % TEMPLATE_SEED.length];
  return { ...createDoc(t.width, t.height, name, t.platform), background: t.doc.background, layers: t.doc.layers.map((l) => ({ ...l, id: makeId("l") })), frame: t.doc.frame };
}

const seedProjects = (): Project[] =>
  ["Summer launch story", "Autumn sale post", "Podcast cover — ep 24", "Travel diary: Lisbon", "Brand intro carousel", "YouTube thumb: 30 days", "Birthday invite", "Recipe pin: lemon pasta"].map((name, i) => ({
    id: `p_${i + 1}`, name, ownerId: "u_demo", folderId: i < 3 ? "f_1" : i < 5 ? "f_2" : null, doc: docFromTemplate(i + 1, name), starred: i % 3 === 0,
    createdAt: daysAgo(30 - i * 3), updatedAt: daysAgo(i * 2 + 0.2), trashedAt: i === 7 ? daysAgo(1) : null, kind: "image",
  }));

const all = (): Project[] => load<Project[]>("projects", seedProjects);
const folders = (): Folder[] => load<Folder[]>("folders", () => [{ id: "f_1", name: "Campaigns" }, { id: "f_2", name: "Personal" }]);

export const mockProjects: ProjectAdapter = {
  async list(q = {}) {
    await delay(100);
    let items = all().filter((p) => (q.trashed ? p.trashedAt !== null : p.trashedAt === null));
    if (q.folderId !== undefined) items = items.filter((p) => p.folderId === q.folderId);
    if (q.search) items = items.filter((p) => p.name.toLowerCase().includes(q.search!.toLowerCase()));
    const sort = q.sort ?? "recent";
    return [...items].sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : sort === "created" ? b.createdAt.localeCompare(a.createdAt) : b.updatedAt.localeCompare(a.updatedAt)));
  },
  async get(id) {
    return all().find((p) => p.id === id) ?? null;
  },
  async create({ name, doc, kind = "image", folderId = null }) {
    await delay(80);
    const p: Project = { id: makeId("p"), name, ownerId: "u_demo", folderId, doc, starred: false, createdAt: nowIso(), updatedAt: nowIso(), trashedAt: null, kind };
    save("projects", [p, ...all()]);
    return p;
  },
  async update(id, patch) {
    const next = all().map((p) => (p.id === id ? { ...p, ...patch, updatedAt: nowIso() } : p));
    save("projects", next);
    const u = next.find((p) => p.id === id);
    if (!u) throw new Error("Project not found");
    return u;
  },
  async duplicate(id) {
    const src = all().find((p) => p.id === id);
    if (!src) throw new Error("Project not found");
    const copy: Project = { ...src, id: makeId("p"), name: `${src.name} (copy)`, createdAt: nowIso(), updatedAt: nowIso(), trashedAt: null, starred: false };
    save("projects", [copy, ...all()]);
    return copy;
  },
  async trash(id) {
    save("projects", all().map((p) => (p.id === id ? { ...p, trashedAt: nowIso() } : p)));
  },
  async restore(id) {
    save("projects", all().map((p) => (p.id === id ? { ...p, trashedAt: null } : p)));
  },
  async remove(id) {
    save("projects", all().filter((p) => p.id !== id));
  },
  async listFolders() {
    return folders();
  },
  async createFolder(name) {
    const f = { id: makeId("f"), name };
    save("folders", [...folders(), f]);
    return f;
  },
  async deleteFolder(id) {
    save("folders", folders().filter((f) => f.id !== id));
    save("projects", all().map((p) => (p.folderId === id ? { ...p, folderId: null } : p)));
  },
  async listVersions(projectId) {
    return load<ProjectVersion[]>("versions", () => []).filter((v) => v.projectId === projectId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  async saveVersion(projectId, label, doc) {
    const v: ProjectVersion = { id: makeId("v"), projectId, label, createdAt: nowIso(), doc };
    const prev = load<ProjectVersion[]>("versions", () => []);
    save("versions", [v, ...prev].slice(0, 60));
    return v;
  },
};

/* ---------------- Assets: metadata in localStorage, blobs in IndexedDB ---------------- */
const DB = "lumora-assets";
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("blobs");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const r = fn(db.transaction("blobs", mode).objectStore("blobs"));
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

const assetMeta = (): Asset[] => load<Asset[]>("assets", () => []);
const ALLOWED = ["image/png", "image/jpeg", "image/webp", "image/gif", "video/mp4", "audio/mpeg"];
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export const mockAssets: AssetAdapter = {
  async upload(file, tags = []) {
    if (!ALLOWED.includes(file.type)) throw new Error("Unsupported file type. Use PNG, JPG, WebP, GIF, MP4 or MP3.");
    if (file.size > MAX_UPLOAD_BYTES) throw new Error("File is too large (25 MB max).");
    const a: Asset = { id: makeId("a"), name: file.name.replace(/[<>]/g, ""), mime: file.type, size: file.size, tags, createdAt: nowIso() };
    await tx("readwrite", (s) => s.put(file, a.id));
    save("assets", [a, ...assetMeta()]);
    return a;
  },
  async list(q = {}) {
    return assetMeta().filter((a) => (!q.search || a.name.toLowerCase().includes(q.search.toLowerCase())) && (!q.tag || a.tags.includes(q.tag)));
  },
  async getUrl(id) {
    const blob = await tx<Blob | undefined>("readonly", (s) => s.get(id) as IDBRequest<Blob | undefined>);
    return blob ? URL.createObjectURL(blob) : null;
  },
  async remove(id) {
    await tx("readwrite", (s) => s.delete(id));
    save("assets", assetMeta().filter((a) => a.id !== id));
  },
  async setTags(id, tags) {
    const next = assetMeta().map((a) => (a.id === id ? { ...a, tags } : a));
    save("assets", next);
    const u = next.find((a) => a.id === id);
    if (!u) throw new Error("Asset not found");
    return u;
  },
};
