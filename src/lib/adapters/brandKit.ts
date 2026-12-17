import { load, save } from "./mock/store";

/** Brand kit persistence (colours, fonts, logos). Swap the body of these two functions for your API. */
export interface BrandKit { colors: string[]; fonts: { heading: string; body: string }; logos: { id: string; name: string; src: string }[]; styles: { id: string; name: string; filterId: string | null; color: string }[] }

const seed = (): BrandKit => ({
  colors: ["#5b3df5", "#ff4f8b", "#ffb703", "#14121f", "#fbfaf8"],
  fonts: { heading: "Bricolage Grotesque", body: "Inter" },
  logos: [],
  styles: [{ id: "s1", name: "Warm film", filterId: "film-warm", color: "#ffb703" }, { id: "s2", name: "Clean mono", filterId: "silver", color: "#14121f" }],
});

export const getBrandKit = (): BrandKit => load<BrandKit>("brandkit", seed);
export const saveBrandKit = (k: BrandKit): void => save("brandkit", k);
