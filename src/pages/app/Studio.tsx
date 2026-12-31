import { StudioStage } from "@/components/studio/Studio";
import { useSeo } from "@/hooks/useSeo";

export default function Studio() {
  useSeo({ title: "AI Studio", path: "app/studio", noindex: true });
  return <StudioStage />;
}
