import { supabase, supabaseConfigured } from "@/lib/supabase";

/** Brand kit persistence (colours, fonts, logos). Swap the body of these two functions for your API. */
export interface BrandKit { colors: string[]; fonts: { heading: string; body: string }; logos: { id: string; name: string; src: string }[]; styles: { id: string; name: string; filterId: string | null; color: string }[] }

export const defaultBrandKit = (): BrandKit => ({
  colors: ["#5b3df5", "#ff4f8b", "#ffb703", "#14121f", "#fbfaf8"],
  fonts: { heading: "Bricolage Grotesque", body: "Inter" },
  logos: [],
  styles: [{ id: "s1", name: "Warm film", filterId: "film-warm", color: "#ffb703" }, { id: "s2", name: "Clean mono", filterId: "silver", color: "#14121f" }],
});

async function currentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

export const getBrandKit = async (): Promise<BrandKit> => {
  if (!supabaseConfigured) return defaultBrandKit();
  const uid = await currentUserId();
  if (!uid) return defaultBrandKit();
  const { data, error } = await supabase.from("brand_kits").select("data").eq("user_id", uid).maybeSingle();
  if (error || !data) return defaultBrandKit();
  return data.data as BrandKit;
};

export const saveBrandKit = async (k: BrandKit): Promise<void> => {
  if (!supabaseConfigured) throw new Error("The app is not connected to its database yet.");
  const uid = await currentUserId();
  if (!uid) throw new Error("Please sign in first.");
  const { error } = await supabase.from("brand_kits").upsert({ user_id: uid, data: k, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) throw new Error(error.message);
};
