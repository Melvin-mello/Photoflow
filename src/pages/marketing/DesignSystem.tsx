import { useState } from "react";
import { Bell, Plus } from "lucide-react";
import { useSeo } from "@/hooks/useSeo";
import { colors, motion, radii, shadows, spacing, typeScale } from "@/styles/tokens";
import { Container } from "@/components/marketing/blocks";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Select, Slider, Switch, Textarea } from "@/components/ui/form";
import { Menu, Modal, useToast } from "@/components/ui/overlay";
import { Accordion, Avatar, Badge, Card, EmptyState, Progress, Skeleton, Tabs } from "@/components/ui/misc";
import { ThemeMenu } from "@/layouts/MarketingLayout";

const Block = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="border-b border-line py-10"><h2 className="mb-5 text-xl font-bold">{title}</h2>{children}</section>
);

/** Hidden route (/design-system): living documentation of every UI component. */
export default function DesignSystem() {
  useSeo({ title: "Design system", path: "design-system", noindex: true });
  const [tab, setTab] = useState<"a" | "b">("a");
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(true);
  const [v, setV] = useState(40);
  const { toast } = useToast();
  return (
    <Container className="py-12">
      <div className="mb-6 flex items-center justify-between"><div><Logo /><h1 className="mt-4 font-display text-4xl font-normal uppercase tracking-[-1px]">Design system</h1><p className="text-muted">Tokens and components. Toggle the theme to verify contrast.</p></div><ThemeMenu /></div>
      <Block title="Colour tokens">
        {Object.entries(colors).map(([group, vals]) => <div key={group} className="mb-4"><p className="mb-2 text-sm font-semibold capitalize">{group}</p><ul className="flex flex-wrap gap-3">{Object.entries(vals).map(([k, c]) => <li key={k} className="w-24"><div className="h-14 rounded-xl border border-line" style={{ background: c }} /><p className="mt-1 text-xs font-semibold">{k}</p><p className="text-xs text-muted">{c}</p></li>)}</ul></div>)}
      </Block>
      <Block title="Typography">{typeScale.map((t) => <p key={t.name} className={`${t.cls} mb-3`}><span className="mr-3 text-xs font-normal text-muted">{t.name}</span>{t.sample}</p>)}</Block>
      <Block title="Radii, spacing, shadows, motion">
        <div className="flex flex-wrap gap-4">{Object.entries(radii).map(([k, r]) => <div key={k} className="flex h-16 w-24 items-center justify-center border border-line bg-surface-2 text-xs" style={{ borderRadius: r }}>{k}</div>)}</div>
        <div className="mt-4 flex flex-wrap items-end gap-2">{Object.entries(spacing).map(([k, s]) => <div key={k} className="text-center text-xs"><div className="bg-brand" style={{ width: s, height: s }} />{k}</div>)}</div>
        <div className="mt-4 flex gap-6">{Object.entries(shadows).map(([k, s]) => <div key={k} className="flex h-20 w-32 items-center justify-center rounded-2xl bg-surface text-xs" style={{ boxShadow: s }}>{k}</div>)}</div>
        <p className="mt-4 text-sm text-muted">Motion: fast {motion.fast}s · base {motion.base}s · slow {motion.slow}s · ease-out cubic-bezier({motion.easeOut.join(", ")})</p>
      </Block>
      <Block title="Buttons"><div className="flex flex-wrap items-center gap-3">{(["primary", "gradient", "secondary", "outline", "ghost", "danger"] as const).map((x) => <Button key={x} variant={x}>{x}</Button>)}<Button size="sm">Small</Button><Button size="lg">Large</Button><Button loading>Loading</Button><Button disabled>Disabled</Button><Button size="icon" aria-label="Add" variant="outline"><Plus className="h-5 w-5" /></Button></div></Block>
      <Block title="Form controls">
        <div className="grid max-w-3xl gap-4 sm:grid-cols-2"><Input label="Text input" placeholder="Hello" hint="Helper text" /><Input label="With error" error="This field is required" /><Select label="Select" options={[{ value: "a", label: "Option A" }, { value: "b", label: "Option B" }]} /><Textarea label="Textarea" /><Switch checked={on} onChange={setOn} label="Switch" description="Toggle a setting" /><Checkbox label="Checkbox" defaultChecked /><Slider label="Slider" value={v} min={0} max={100} onChange={setV} /></div>
      </Block>
      <Block title="Display">
        <div className="flex flex-wrap items-center gap-3"><Badge>Brand</Badge><Badge tone="success">Success</Badge><Badge tone="warning">Warning</Badge><Badge tone="danger">Danger</Badge><Badge tone="neutral">Neutral</Badge><Avatar name="Alex Rivera" /><Avatar name="Sam Patel" size={48} /></div>
        <div className="mt-5 max-w-md space-y-4"><Progress value={62} label="Upload progress" /><Skeleton className="h-10" /><Tabs label="Demo tabs" value={tab} onChange={setTab} tabs={[{ id: "a", label: "Tab A" }, { id: "b", label: "Tab B" }]} /></div>
        <div className="mt-5 grid gap-4 md:grid-cols-2"><Card className="p-5">Card with soft shadow and 2xl radius.</Card><EmptyState icon={Bell} title="Empty state" body="Friendly guidance when there is nothing to show yet." /></div>
        <div className="mt-5 max-w-xl"><Accordion items={[{ q: "Accordion item one", a: "Accessible disclosure with aria-expanded." }, { q: "Accordion item two", a: "Keyboard operable." }]} /></div>
      </Block>
      <Block title="Overlays"><div className="flex flex-wrap gap-3"><Button variant="outline" onClick={() => setOpen(true)}>Open modal</Button><Button variant="outline" onClick={() => toast("This is a toast")}>Show toast</Button><Menu label="Example menu" trigger={<span className="inline-flex h-11 items-center rounded-full border border-line px-5 text-sm font-semibold">Menu</span>} items={[{ label: "First", onSelect: () => toast("First") }, { label: "Delete", danger: true, onSelect: () => toast("Deleted", "error") }]} /></div>
        <Modal open={open} onClose={() => setOpen(false)} title="Example dialog" description="Focus is trapped; Esc closes." footer={<Button onClick={() => setOpen(false)}>Done</Button>}><p className="text-sm text-muted">Dialogs restore focus to the trigger when closed.</p></Modal></Block>
    </Container>
  );
}
