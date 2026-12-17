import { Link } from "react-router-dom";
import { Crown } from "lucide-react";
import type { Template } from "@/lib/adapters/types";
import { DocThumb } from "@/components/editor/DocThumb";
import { Badge } from "@/components/ui/misc";

export function TemplateCard({ t, width = 280 }: { t: Template; width?: number }) {
  return (
    <Link to={`/templates/${t.slug}`} className="group block rounded-2xl focus-visible:outline-offset-4">
      <div className="relative overflow-hidden rounded-2xl border border-line bg-surface-2 shadow-soft transition group-hover:-translate-y-1 group-hover:shadow-lift">
        <DocThumb doc={t.doc} width={width} alt={`${t.name} template preview`} />
        {t.premium && <Badge className="absolute right-2 top-2 bg-black/70 !text-white"><Crown className="h-3 w-3" aria-hidden /> Pro</Badge>}
      </div>
      <p className="mt-2 truncate text-sm font-semibold">{t.name}</p>
      <p className="text-xs text-muted">{t.platform} · {t.width}×{t.height}</p>
    </Link>
  );
}
