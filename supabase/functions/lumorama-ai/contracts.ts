export const providers = [
  "auto",
  "openai",
  "gemini",
] as const;

export type Provider = typeof providers[number];

export const tasks = [
  "chat",
  "photo_edit",
  "video_edit",
  "image_analysis",
  "image_generation",
  "image_edit",
] as const;

export type Task = typeof tasks[number];

export interface ConversationTurn {
  role: "user" | "assistant";
  text: string;
}

export interface LayerContext {
  id: string;
  type: "image" | "text" | "shape" | "video";
  locked: boolean;
}

export interface ProjectContext {
  mode: "photo" | "video";
  width: number;
  height: number;
  selectedLayer: LayerContext | null;
  adjustments?: Record<string, number>;
}

export interface AIRequest {
  version: 1;
  requestId: string;
  provider: Provider;
  task: Task;
  prompt: string;
  history: ConversationTurn[];
  project: ProjectContext;
  imageConsent: boolean;
  image?: { data: string };
}

export type ErrorCode =
  | "INVALID_REQUEST"
  | "REQUEST_TOO_LARGE"
  | "UNAUTHORIZED"
  | "ORIGIN_DENIED"
  | "METHOD_NOT_ALLOWED"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "AUTH_UNAVAILABLE"
  | "CLOUD_DISABLED"
  | "USAGE_POLICY_REQUIRED"
  | "PROVIDER_UNAVAILABLE"
  | "USAGE_LIMIT_REACHED"
  | "DUPLICATE_REQUEST"
  | "INTERNAL_ERROR";

export interface AIError {
  ok: false;
  error: {
    code: ErrorCode;
    message: string;
  };
}

export interface AuthenticatedUser {
  id: string;
}

export interface DailyLimits {
  tokens: number | null;
  generations: number | null;
  imageAnalyses: number | null;
  requests: number | null;
  spendingMicros: number | null;
}

export interface CloudConfiguration {
  enabled: boolean;
  openaiReady: boolean;
  geminiReady: boolean;
  usageEnforcementReady: boolean;
  limits: DailyLimits;
}

export interface AIProposal {
  kind: "proposal";
  requestId: string;
  explanation: string;
  requiresConfirmation: true;
}
