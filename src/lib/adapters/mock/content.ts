import type { BlogAdapter, BlogPost, Comment, CommentAdapter, Template, TemplateAdapter } from "../types";
import { BLOG_SEED } from "./seed/blog";
import { TEMPLATE_SEED } from "./seed/templates";
import { daysAgo, delay, load, makeId, nowIso, save } from "./store";

const templates = (): Template[] => {
  const extra = load<Template[]>("templates.custom", () => []);
  const removed = load<string[]>("templates.removed", () => []);
  return [...extra, ...TEMPLATE_SEED].filter((t) => !removed.includes(t.slug));
};

/** Client-side fuzzy tag scoring: powers "birthday story pink minimal" style searches. */
export function scoreTemplate(t: Template, query: string): number {
  const words = query.toLowerCase().split(/[\s,]+/).filter(Boolean);
  if (words.length === 0) return 0;
  const hay = [t.name, t.category, t.platform, ...t.tags].join(" ").toLowerCase();
  let score = 0;
  for (const w of words) {
    if (hay.includes(w)) score += t.tags.some((tag) => tag === w) ? 3 : 2;
    else if (w.length > 3 && hay.includes(w.slice(0, -1))) score += 1;
  }
  return score / words.length;
}

export const mockTemplates: TemplateAdapter = {
  async list({ category, search, sort = "popular", offset = 0, limit = 24 } = {}) {
    await delay(120);
    let items = templates();
    if (category && category !== "All") items = items.filter((t) => t.category === category);
    if (search?.trim()) {
      const scored = items.map((t) => ({ t, s: scoreTemplate(t, search) })).filter((x) => x.s > 0);
      scored.sort((a, b) => b.s - a.s || b.t.popularity - a.t.popularity);
      items = scored.map((x) => x.t);
    } else {
      items = [...items].sort((a, b) => (sort === "new" ? b.createdAt.localeCompare(a.createdAt) : sort === "name" ? a.name.localeCompare(b.name) : b.popularity - a.popularity));
    }
    return { items: items.slice(offset, offset + limit), total: items.length };
  },
  async getBySlug(slug) {
    return templates().find((t) => t.slug === slug) ?? null;
  },
  async categories() {
    return Array.from(new Set(templates().map((t) => t.category))).sort();
  },
  async listSaved() {
    const saved = load<string[]>("templates.saved", () => []);
    return templates().filter((t) => saved.includes(t.slug));
  },
  async toggleSaved(slug) {
    const saved = load<string[]>("templates.saved", () => []);
    const has = saved.includes(slug);
    save("templates.saved", has ? saved.filter((s) => s !== slug) : [...saved, slug]);
    return !has;
  },
  async isSaved(slug) {
    return load<string[]>("templates.saved", () => []).includes(slug);
  },
  async upsert(t) {
    const extra = load<Template[]>("templates.custom", () => []).filter((x) => x.slug !== t.slug);
    save("templates.custom", [t, ...extra]);
  },
  async remove(slug) {
    save("templates.removed", [...load<string[]>("templates.removed", () => []), slug]);
  },
};

const posts = (): BlogPost[] => {
  const custom = load<BlogPost[]>("blog.custom", () => []);
  const removed = load<string[]>("blog.removed", () => []);
  const bySlug = new Map<string, BlogPost>();
  [...BLOG_SEED, ...custom].forEach((p) => bySlug.set(p.slug, p));
  return Array.from(bySlug.values()).filter((p) => !removed.includes(p.slug)).sort((a, b) => b.date.localeCompare(a.date));
};

export const mockBlog: BlogAdapter = {
  async list({ category, search, page = 1, pageSize = 6, includeDrafts = false } = {}) {
    await delay(100);
    let items = posts().filter((p) => includeDrafts || p.published);
    if (category && category !== "All") items = items.filter((p) => p.category === category);
    if (search) items = items.filter((p) => `${p.title} ${p.excerpt}`.toLowerCase().includes(search.toLowerCase()));
    return { items: items.slice((page - 1) * pageSize, page * pageSize), total: items.length };
  },
  async get(slug) {
    return posts().find((p) => p.slug === slug) ?? null;
  },
  async categories() {
    return Array.from(new Set(posts().map((p) => p.category)));
  },
  async upsert(post) {
    save("blog.custom", [post, ...load<BlogPost[]>("blog.custom", () => []).filter((p) => p.slug !== post.slug)]);
  },
  async remove(slug) {
    save("blog.removed", [...load<string[]>("blog.removed", () => []), slug]);
  },
};

const comments = (): Comment[] =>
  load<Comment[]>("comments", () => [
    { id: "c_1", projectId: "p_1", author: "Sam Patel", text: "Love this crop — can we try a warmer filter?", x: 0.3, y: 0.25, resolved: false, createdAt: daysAgo(1) },
    { id: "c_2", projectId: "p_1", author: "Noor Hassan", text: "Headline contrast looks a bit low on mobile.", x: 0.6, y: 0.7, resolved: false, createdAt: daysAgo(0.4) },
  ]);

export const mockComments: CommentAdapter = {
  async list(projectId) {
    return comments().filter((c) => c.projectId === projectId);
  },
  async add(c) {
    const n: Comment = { ...c, id: makeId("c"), resolved: false, createdAt: nowIso() };
    save("comments", [...comments(), n]);
    return n;
  },
  async setResolved(id, resolved) {
    save("comments", comments().map((c) => (c.id === id ? { ...c, resolved } : c)));
  },
  async remove(id) {
    save("comments", comments().filter((c) => c.id !== id));
  },
};
