import type { ComponentType } from "react";
import type { ToolId } from "@/store/editor";
import { AIPanel, RetouchPanel } from "./AIPanels";
import { ActivityPanel, AppsPanel } from "./CollabPanels";
import { AdjustPanel, FiltersPanel } from "./AdjustPanel";
import { DrawPanel, FramesPanel, StickersPanel, TextPanel } from "./DesignPanels";
import { BackgroundPanel, CollagePanel, CropPanel, LayersPanel } from "./LayoutPanels";

export const PANELS: Partial<Record<ToolId, { title: string; Component: ComponentType }>> = {
  select: { title: "Layers & arrange", Component: LayersPanel },
  adjust: { title: "Adjust", Component: AdjustPanel },
  filters: { title: "Filters", Component: FiltersPanel },
  retouch: { title: "Retouch", Component: RetouchPanel },
  crop: { title: "Crop & resize", Component: CropPanel },
  text: { title: "Text", Component: TextPanel },
  stickers: { title: "Stickers & overlays", Component: StickersPanel },
  draw: { title: "Draw", Component: DrawPanel },
  frames: { title: "Borders & frames", Component: FramesPanel },
  collage: { title: "Collage", Component: CollagePanel },
  background: { title: "Background", Component: BackgroundPanel },
  layers: { title: "Layers", Component: LayersPanel },
  ai: { title: "AI assistant", Component: AIPanel },
  apps: { title: "Apps & batch", Component: AppsPanel },
  history: { title: "History, versions & comments", Component: ActivityPanel },
};
