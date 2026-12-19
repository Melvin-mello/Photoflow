import { Link } from "react-router-dom";
import { Crown } from "lucide-react";
import type { Template } from "@/lib/adapters/types";
import { DocThumb } from "@/components/editor/DocThumb";
import { Badge } from "@/components/ui/misc";

export function TemplateCard({ t, width = 280 }: { t: Template; width?: number }) {
  return (
    <Link to={`/templates/${t.slug}`} className="group block rounded-2xl focus-visible:outline-offset-4">
      <div className="relative overflow-hidden rounded-2xl border-[3px] border-line bg-surface-2 shadow-soft transition group-hover:-translate-y-1 group-hover:shadow-lift">
        <DocThumb doc={t.doc} width={width} alt={`${t.name} template preview`} />
        {t.premium && <Badge className="absolute right-2 top-2 !border-ref-ink !bg-ref-yellow !text-ref-ink !font-extrabold uppercase tracking-[0.5px] shadow-soft"><Crown className="h-3 w-3" aria-hidden /> Pro</Badge>}
      </div>
      <p className="mt-2 truncate text-sm font-extrabold leading-[1.35] tracking-[-0.2px]">{t.name}</p>
      <p className="text-xs font-semibold leading-[1.5] text-muted">{t.platform} · {t.width}×{t.height}</p>
    </Link>
  );
}
