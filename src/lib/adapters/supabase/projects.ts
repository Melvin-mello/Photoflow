import { supabase, supabaseConfigured } from "@/lib/supabase";
import type { Doc } from "@/lib/editor/types";
import type { Folder, Project, ProjectAdapter, ProjectVersion } from "../types";

type Row = {
  id: string; name: string; owner_id: string; folder_id: string | null; kind: Project["kind"];
  doc: Doc; thumbnail: string | null; starred: boolean; created_at: string; updated_at: string; trashed_at: string | null;
};
type VRow = { id: string; project_id: string; label: string; doc: Doc; created_at: string };

const toProject = (r: Row): Project => ({
  id: r.id, name: r.name, ownerId: r.owner_id, folderId: r.folder_id, doc: r.doc,
  thumbnail: r.thumbnail ?? undefined, starred: r.starred, createdAt: r.created_at,
  updatedAt: r.updated_at, trashedAt: r.trashed_at, kind: r.kind,
});
const toVersion = (r: VRow): ProjectVersion => ({
  id: r.id, projectId: r.project_id, label: r.label, createdAt: r.created_at, doc: r.doc,
});

function ready() {
  if (!supabaseConfigured) throw new Error("The app is not connected to its database yet.");
}
function fail(e: { message: string }): never {
  throw new Error(e.message);
}

export const supabaseProjects: ProjectAdapter = {
  async list(q = {}) {
    ready();
    let qb = supabase.from("projects").select("*");
    qb = q.trashed ? qb.not("trashed_at", "is", null) : qb.is("trashed_at", null);
    if (q.folderId !== undefined) qb = q.folderId === null ? qb.is("folder_id", null) : qb.eq("folder_id", q.folderId);
    if (q.search) qb = qb.ilike("name", `%${q.search.replace(/[%_,()\\]/g, "")}%`);
    const sort = q.sort ?? "recent";
    const col = sort === "name" ? "name" : sort === "created" ? "created_at" : "updated_at";
    const { data, error } = await qb.order(col, { ascending: sort === "name" });
    if (error) fail(error);
    return (data as Row[]).map(toProject);
  },
  async get(id) {
    ready();
    const { data, error } = await supabase.from("projects").select("*").eq("id", id).maybeSingle();
    if (error) fail(error);
    return data ? toProject(data as Row) : null;
  },
  async create({ name, doc, kind = "image", folderId = null }) {
    ready();
    const { data, error } = await supabase.from("projects").insert({ name, doc, kind, folder_id: folderId }).select().single();
    if (error) fail(error);
    return toProject(data as Row);
  },
  async update(id, patch) {
    ready();
    const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.name !== undefined) row.name = patch.name;
    if (patch.doc !== undefined) row.doc = patch.doc;
    if (patch.thumbnail !== undefined) row.thumbnail = patch.thumbnail;
    if (patch.starred !== undefined) row.starred = patch.starred;
    if ("folderId" in patch) row.folder_id = patch.folderId ?? null;
    const { data, error } = await supabase.from("projects").update(row).eq("id", id).select().maybeSingle();
    if (error) fail(error);
    if (data === null) throw new Error("Project not found");
    return toProject(data as Row);
  },
  async duplicate(id) {
    ready();
    const { data: src, error: e1 } = await supabase.from("projects").select("*").eq("id", id).maybeSingle();
    if (e1) fail(e1);
    if (src === null) throw new Error("Project not found");
    const s = src as Row;
    const { data, error } = await supabase.from("projects")
      .insert({ name: `${s.name} (copy)`, doc: s.doc, kind: s.kind, folder_id: s.folder_id, thumbnail: s.thumbnail })
      .select().single();
    if (error) fail(error);
    return toProject(data as Row);
  },
  async trash(id) {
    ready();
    const { error } = await supabase.from("projects").update({ trashed_at: new Date().toISOString() }).eq("id", id);
    if (error) fail(error);
  },
  async restore(id) {
    ready();
    const { error } = await supabase.from("projects").update({ trashed_at: null }).eq("id", id);
    if (error) fail(error);
  },
  async remove(id) {
    ready();
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) fail(error);
  },
  async listFolders() {
    ready();
    const { data, error } = await supabase.from("folders").select("id,name").order("created_at");
    if (error) fail(error);
    return (data ?? []) as Folder[];
  },
  async createFolder(name) {
    ready();
    const { data, error } = await supabase.from("folders").insert({ name }).select("id,name").single();
    if (error) fail(error);
    return data as Folder;
  },
  async deleteFolder(id) {
    ready();
    const { error } = await supabase.from("folders").delete().eq("id", id);
    if (error) fail(error);
  },
  async listVersions(projectId) {
    ready();
    const { data, error } = await supabase.from("project_versions").select("*").eq("project_id", projectId).order("created_at", { ascending: false });
    if (error) fail(error);
    return (data as VRow[]).map(toVersion);
  },
  async saveVersion(projectId, label, doc) {
    ready();
    const { data, error } = await supabase.from("project_versions").insert({ project_id: projectId, label, doc }).select().single();
    if (error) fail(error);
    return toVersion(data as VRow);
  },
};
