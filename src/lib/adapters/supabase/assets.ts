import { supabase, supabaseConfigured } from "@/lib/supabase";
import type { Asset, AssetAdapter } from "../types";

type Row = {
  id: string; name: string; mime: string; size: number; tags: string[];
  storage_key: string; width: number | null; height: number | null; created_at: string;
};

const ALLOWED = ["image/png", "image/jpeg", "image/webp", "image/gif", "video/mp4", "audio/mpeg"];
const MAX_BYTES = 25 * 1024 * 1024;

const toAsset = (r: Row): Asset => ({
  id: r.id, name: r.name, mime: r.mime, size: Number(r.size), tags: r.tags ?? [],
  createdAt: r.created_at, width: r.width ?? undefined, height: r.height ?? undefined,
});

function ready() {
  if (!supabaseConfigured) throw new Error("The app is not connected to its database yet.");
}
function fail(e: { message: string }): never {
  throw new Error(e.message);
}
async function userId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error("Please sign in first.");
  return id;
}
async function dimensions(file: File): Promise<{ width?: number; height?: number }> {
  if (!file.type.startsWith("image/")) return {};
  try {
    const bmp = await createImageBitmap(file);
    const d = { width: bmp.width, height: bmp.height };
    bmp.close();
    return d;
  } catch {
    return {};
  }
}

export const supabaseAssets: AssetAdapter = {
  async upload(file, tags = []) {
    ready();
    if (!ALLOWED.includes(file.type)) throw new Error("Unsupported file type. Use PNG, JPG, WebP, GIF, MP4 or MP3.");
    if (file.size > MAX_BYTES) throw new Error("File is too large (25 MB max).");
    const uid = await userId();
    const safe = file.name.replace(/[^A-Za-z0-9._-]/g, "_").slice(-80);
    const key = `${uid}/${crypto.randomUUID()}-${safe}`;
    const up = await supabase.storage.from("assets").upload(key, file, { contentType: file.type });
    if (up.error) fail(up.error);
    const dim = await dimensions(file);
    const { data, error } = await supabase.from("assets")
      .insert({ name: file.name.replace(/[<>]/g, ""), mime: file.type, size: file.size, tags, storage_key: key, width: dim.width ?? null, height: dim.height ?? null })
      .select().single();
    if (error) {
      await supabase.storage.from("assets").remove([key]);
      fail(error);
    }
    return toAsset(data as Row);
  },
  async list(q = {}) {
    ready();
    let qb = supabase.from("assets").select("*");
    if (q.search) qb = qb.ilike("name", `%${q.search.replace(/[%_,()\\]/g, "")}%`);
    if (q.tag) qb = qb.contains("tags", [q.tag]);
    const { data, error } = await qb.order("created_at", { ascending: false });
    if (error) fail(error);
    return (data as Row[]).map(toAsset);
  },
  async getUrl(id) {
    ready();
    const { data, error } = await supabase.from("assets").select("storage_key").eq("id", id).maybeSingle();
    if (error) fail(error);
    if (!data) return null;
    const s = await supabase.storage.from("assets").createSignedUrl((data as { storage_key: string }).storage_key, 3600);
    if (s.error) return null;
    return s.data.signedUrl;
  },
  async remove(id) {
    ready();
    const { data, error } = await supabase.from("assets").select("storage_key").eq("id", id).maybeSingle();
    if (error) fail(error);
    if (!data) return;
    const rm = await supabase.storage.from("assets").remove([(data as { storage_key: string }).storage_key]);
    if (rm.error) fail(rm.error);
    const del = await supabase.from("assets").delete().eq("id", id);
    if (del.error) fail(del.error);
  },
  async setTags(id, tags) {
    ready();
    const { data, error } = await supabase.from("assets").update({ tags }).eq("id", id).select().maybeSingle();
    if (error) fail(error);
    if (!data) throw new Error("Asset not found");
    return toAsset(data as Row);
  },
};
