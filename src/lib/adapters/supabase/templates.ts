import { supabase, supabaseConfigured } from "@/lib/supabase";
import type { Template, TemplateAdapter } from "../types";
import { scoreTemplate } from "../mock/content";

type Row = {
  slug: string; name: string; category: string; tags: string[]; platform: string; width: number; height: number;
  palette: string[]; premium: boolean; popularity: number; doc: Template["doc"]; created_at: string;
};

const LIGHT = "slug,name,category,tags,platform,width,height,palette,premium,popularity,created_at";

const toTemplate = (r: Row): Template => ({
  slug: r.slug, name: r.name, category: r.category, tags: r.tags ?? [], platform: r.platform,
  width: r.width, height: r.height, palette: r.palette ?? [], premium: r.premium,
  popularity: r.popularity, createdAt: r.created_at, doc: r.doc,
});

function ready() {
  if (!supabaseConfigured) throw new Error("The app is not connected to its database yet.");
}
function fail(e: { message: string }): never {
  throw new Error(e.message);
}
async function maybeUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}
async function bySlugs(slugs: string[]): Promise<Template[]> {
  if (slugs.length === 0) return [];
  const { data, error } = await supabase.from("templates").select("*").in("slug", slugs);
  if (error) fail(error);
  return (data as Row[]).map(toTemplate);
}

export const supabaseTemplates: TemplateAdapter = {
  async list({ category, search, sort = "popular", offset = 0, limit = 24 } = {}) {
    ready();
    if (search?.trim()) {
      let lb = supabase.from("templates").select(LIGHT);
      if (category && category !== "All") lb = lb.eq("category", category);
      const { data, error } = await lb;
      if (error) fail(error);
      const scored = (data as unknown as Omit<Row, "doc">[])
        .map((r) => ({ r, s: scoreTemplate(toTemplate({ ...r, doc: null as never }), search) }))
        .filter((x) => x.s > 0);
      scored.sort((a, b) => b.s - a.s || b.r.popularity - a.r.popularity);
      const page = scored.slice(offset, offset + limit);
      const full = await bySlugs(page.map((x) => x.r.slug));
      const map = new Map(full.map((t) => [t.slug, t]));
      const items = page.map((x) => map.get(x.r.slug)).filter((t): t is Template => !!t);
      return { items, total: scored.length };
    }
    let qb = supabase.from("templates").select("*", { count: "exact" });
    if (category && category !== "All") qb = qb.eq("category", category);
    const col = sort === "new" ? "created_at" : sort === "name" ? "name" : "popularity";
    const { data, error, count } = await qb.order(col, { ascending: sort === "name" }).range(offset, offset + limit - 1);
    if (error) fail(error);
    return { items: (data as Row[]).map(toTemplate), total: count ?? 0 };
  },
  async getBySlug(slug) {
    ready();
    const { data, error } = await supabase.from("templates").select("*").eq("slug", slug).maybeSingle();
    if (error) fail(error);
    return data ? toTemplate(data as Row) : null;
  },
  async categories() {
    ready();
    const { data, error } = await supabase.from("templates").select("category");
    if (error) fail(error);
    return Array.from(new Set((data as { category: string }[]).map((r) => r.category))).sort();
  },
  async listSaved() {
    ready();
    const uid = await maybeUserId();
    if (!uid) return [];
    const { data, error } = await supabase.from("saved_templates").select("slug").eq("user_id", uid);
    if (error) fail(error);
    return bySlugs((data as { slug: string }[]).map((r) => r.slug));
  },
  async toggleSaved(slug) {
    ready();
    const uid = await maybeUserId();
    if (!uid) throw new Error("Please sign in first.");
    const { data, error } = await supabase.from("saved_templates").select("slug").eq("user_id", uid).eq("slug", slug).maybeSingle();
    if (error) fail(error);
    if (data) {
      const del = await supabase.from("saved_templates").delete().eq("user_id", uid).eq("slug", slug);
      if (del.error) fail(del.error);
      return false;
    }
    const ins = await supabase.from("saved_templates").insert({ slug });
    if (ins.error) fail(ins.error);
    return true;
  },
  async isSaved(slug) {
    ready();
    const uid = await maybeUserId();
    if (!uid) return false;
    const { data, error } = await supabase.from("saved_templates").select("slug").eq("user_id", uid).eq("slug", slug).maybeSingle();
    if (error) fail(error);
    return !!data;
  },
  async upsert(t) {
    ready();
    const { error } = await supabase.from("templates").upsert({
      slug: t.slug, name: t.name, category: t.category, tags: t.tags, platform: t.platform,
      width: t.width, height: t.height, palette: t.palette, premium: t.premium,
      popularity: t.popularity, doc: t.doc, created_at: t.createdAt,
    }, { onConflict: "slug" });
    if (error) fail(error);
  },
  async remove(slug) {
    ready();
    const { error } = await supabase.from("templates").delete().eq("slug", slug);
    if (error) fail(error);
  },
};
