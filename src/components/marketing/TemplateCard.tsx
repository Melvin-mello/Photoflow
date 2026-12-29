import { Link } from "react-router-dom";
import type { Template } from "@/lib/adapters/types";
import { DocThumb } from "@/components/editor/DocThumb";

export function TemplateCard({ t, width = 280 }: { t: Template; width?: number }) {
  return (
    <Link to={`/templates/${t.slug}`} className="group block rounded-2xl focus-visible:outline-offset-4">
      <div className="relative overflow-hidden rounded-2xl border-[3px] border-line bg-surface-2 shadow-soft transition group-hover:-translate-y-1 group-hover:shadow-lift">
        <DocThumb doc={t.doc} width={width} alt={`${t.name} template preview`} />
        
      </div>
      <p className="mt-2 truncate text-sm font-extrabold leading-[1.35] tracking-[-0.2px]">{t.name}</p>
      <p className="text-xs font-semibold leading-[1.5] text-muted">{t.platform} · {t.width}×{t.height}</p>
    </Link>
  );
}
