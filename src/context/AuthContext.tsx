import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { adapters } from "@/lib/adapters";
import type { OAuthProvider, User } from "@/lib/adapters/types";
import { Skeleton } from "@/components/ui/misc";

interface AuthCtx {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (name: string, email: string, password: string) => Promise<User>;
  oauth: (p: OAuthProvider) => Promise<User>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const s = await adapters.auth.getSession();
    setUser(s?.user ?? null);
  }, []);

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  const value = useMemo<AuthCtx>(
    () => ({
      user,
      loading,
      refresh,
      signIn: async (email, password) => {
        const s = await adapters.auth.signIn({ email, password });
        setUser(s.user);
        return s.user;
      },
      signUp: async (name, email, password) => {
        const s = await adapters.auth.signUp({ name, email, password });
        setUser(s.user);
        return s.user;
      },
      oauth: async (p) => {
        const s = await adapters.auth.signInWithOAuth(p);
        setUser(s.user);
        return s.user;
      },
      signOut: async () => {
        await adapters.auth.signOut();
        setUser(null);
      },
    }),
    [user, loading, refresh],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside <AuthProvider>");
  return v;
}

export function RequireAuth({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 p-10">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (admin && user.role !== "admin") return <Navigate to="/app" replace />;
  if (!user.onboarding.completed && !loc.pathname.startsWith("/app/editor") && loc.pathname !== "/onboarding") return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
}
