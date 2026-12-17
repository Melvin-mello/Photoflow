/**
 * ADAPTER CONTAINER — the single place the app gets its data and services from.
 * To go live, replace the mock imports below with your real implementations
 * (each must satisfy the matching interface in ./types.ts).
 */
import type { Adapters } from "./types";
import { mockAI } from "./mock/ai";
import { mockAuth, mockUsers } from "./mock/account";
import { mockAnalytics, mockBilling, mockContact, mockNotifications, mockScheduler, mockTeam } from "./mock/business";
import { mockBlog, mockComments, mockTemplates } from "./mock/content";
import { mockAssets, mockProjects } from "./mock/projects";

export const adapters: Adapters = {
  auth: mockAuth,
  users: mockUsers,
  projects: mockProjects,
  assets: mockAssets,
  templates: mockTemplates,
  blog: mockBlog,
  comments: mockComments,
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
