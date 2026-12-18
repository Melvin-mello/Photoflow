/**
 * ADAPTER CONTAINER — the single place the app gets its data and services from.
 * To go live, replace the mock imports below with your real implementations
 * (each must satisfy the matching interface in ./types.ts).
 */
import type { Adapters } from "./types";
import { mockAI } from "./mock/ai";
import { supabaseAuth, supabaseUsers } from "./supabase/account";
import { mockAnalytics, mockBilling, mockContact, mockNotifications, mockScheduler, mockTeam } from "./mock/business";
import { supabaseBlog, supabaseComments } from "./supabase/content";
import { supabaseTemplates } from "./supabase/templates";
import { supabaseProjects } from "./supabase/projects";
import { supabaseAssets } from "./supabase/assets";

export const adapters: Adapters = {
  auth: supabaseAuth,
  users: supabaseUsers,
  projects: supabaseProjects,
  assets: supabaseAssets,
  templates: supabaseTemplates,
  blog: supabaseBlog,
  comments: supabaseComments,
  team: mockTeam,
  billing: mockBilling,
  analytics: mockAnalytics,
  notifications: mockNotifications,
  ai: mockAI,
  scheduler: mockScheduler,
  contact: mockContact,
};

export type { Adapters } from "./types";
export * from "./types";
