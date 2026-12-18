import { supabase, supabaseConfigured } from "@/lib/supabase";
import type { BlogAdapter, BlogPost, Comment, CommentAdapter } from "../types";

type PRow = {
  slug: string; title: string; excerpt: string; category: string; author: string; author_role: string;
  date: string; read_minutes: number; cover: string; body: BlogPost["body"]; published: boolean;
};
type CRow = { id: string; project_id: string; author: string; text: string; x: number; y: number; resolved: boolean; created_at: string };

const toPost = (r: PRow): BlogPost => ({
  slug: r.slug, title: r.title, excerpt: r.excerpt, category: r.category, author: r.author,
  authorRole: r.author_role, date: r.date, readMinutes: r.read_minutes, cover: r.cover,
  body: r.body ?? [], published: r.published,
});
const toComment = (r: CRow): Comment => ({
  id: r.id, projectId: r.project_id, author: r.author, text: r.text,
  x: r.x, y: r.y, resolved: r.resolved, createdAt: r.created_at,
});

function ready() {
  if (!supabaseConfigured) throw new Error("The app is not connected to its database yet.");
}
function fail(e: { message: string }): never {
  throw new Error(e.message);
}

export const supabaseBlog: BlogAdapter = {
  async list({ category, search, page = 1, pageSize = 6, includeDrafts = false } = {}) {
    ready();
    let qb = supabase.from("blog_posts").select("*", { count: "exact" });
    if (!includeDrafts) qb = qb.eq("published", true);
    if (category && category !== "All") qb = qb.eq("category", category);
    const term = (search ?? "").replace(/[%_,()\\.*"']/g, "").trim();
    if (term) qb = qb.or(`title.ilike.%${term}%,excerpt.ilike.%${term}%`);
    const from = (page - 1) * pageSize;
    const { data, error, count } = await qb.order("date", { ascending: false }).range(from, from + pageSize - 1);
    if (error) fail(error);
    return { items: (data as PRow[]).map(toPost), total: count ?? 0 };
  },
  async get(slug) {
    ready();
    const { data, error } = await supabase.from("blog_posts").select("*").eq("slug", slug).maybeSingle();
    if (error) fail(error);
    return data ? toPost(data as PRow) : null;
  },
  async categories() {
    ready();
    const { data, error } = await supabase.from("blog_posts").select("category").eq("published", true);
    if (error) fail(error);
    return Array.from(new Set((data as { category: string }[]).map((r) => r.category))).sort();
  },
  async upsert(post) {
    ready();
    const { error } = await supabase.from("blog_posts").upsert({
      slug: post.slug, title: post.title, excerpt: post.excerpt, category: post.category, author: post.author,
      author_role: post.authorRole, date: post.date, read_minutes: post.readMinutes, cover: post.cover,
      body: post.body, published: post.published,
    }, { onConflict: "slug" });
    if (error) fail(error);
  },
  async remove(slug) {
    ready();
    const { error } = await supabase.from("blog_posts").delete().eq("slug", slug);
    if (error) fail(error);
  },
};

export const supabaseComments: CommentAdapter = {
  async list(projectId) {
    ready();
    const { data, error } = await supabase.from("comments").select("*").eq("project_id", projectId).order("created_at");
    if (error) fail(error);
    return (data as CRow[]).map(toComment);
  },
  async add(c) {
    ready();
    const { data, error } = await supabase.from("comments")
      .insert({ project_id: c.projectId, author: c.author, text: c.text, x: c.x, y: c.y })
      .select().single();
    if (error) fail(error);
    return toComment(data as CRow);
  },
  async setResolved(id, resolved) {
    ready();
    const { error } = await supabase.from("comments").update({ resolved }).eq("id", id);
    if (error) fail(error);
  },
  async remove(id) {
    ready();
    const { error } = await supabase.from("comments").delete().eq("id", id);
    if (error) fail(error);
  },
};
