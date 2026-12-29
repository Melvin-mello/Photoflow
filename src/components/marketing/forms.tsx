import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Mail } from "lucide-react";
import { BRAND } from "@/config/brand";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/form";

/** Strip angle brackets so user text can never become markup. */
const clean = (max: number) => z.string().trim().min(1, "This field is required").max(max).transform((s) => s.replace(/[<>]/g, ""));
const email = z.string().trim().min(1, "Email is required").email("Enter a valid email address");

const TOPICS = [
  { value: "support", label: "Product support" },
  { value: "feedback", label: "Feedback or idea" },
  { value: "press", label: "Press" },
  { value: "other", label: "Something else" },
];
const contactSchema = z.object({ name: clean(80), email, topic: z.string().min(1), message: clean(2000).refine((s) => s.length >= 10, "Please write at least 10 characters") });
type ContactValues = z.infer<typeof contactSchema>;

/** Opens the visitor's own email app with the message filled in. Nothing is sent by this site. */
export function ContactForm() {
  const [href, setHref] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors } } = useForm<ContactValues>({ resolver: zodResolver(contactSchema), defaultValues: { topic: "support" } });
  if (href) return (
    <div role="status" className="ui-cta-surface p-8 text-center">
      <Mail className="mx-auto mb-3 h-10 w-10 text-current" aria-hidden />
      <h3 className="font-display text-xl font-normal uppercase leading-[1.1] tracking-[-1px]">Your email is ready</h3>
      <p className="mt-1 text-sm font-semibold leading-[1.6]">We opened your email app with the message filled in. Nothing is sent until you press Send there. If nothing opened, write to {BRAND.supportEmail}.</p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        <a className="font-semibold underline" href={href}>Open email again</a>
        <Button type="button" variant="outline" onClick={() => setHref(null)}>Edit message</Button>
      </div>
    </div>
  );
  return (
    <form noValidate onSubmit={handleSubmit((v) => {
      const label = TOPICS.find((t) => t.value === v.topic)?.label ?? "Message";
      const body = `${v.message}\n\n- ${v.name} (${v.email})`;
      const url = `mailto:${BRAND.supportEmail}?subject=${encodeURIComponent(`[${BRAND.name}] ${label}`)}&body=${encodeURIComponent(body)}`;
      setHref(url);
      window.location.href = url;
    })} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Name" autoComplete="name" error={errors.name?.message} {...register("name")} />
        <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
      </div>
      <Select label="Topic" options={TOPICS} {...register("topic")} />
      <Textarea label="Message" error={errors.message?.message} {...register("message")} />
      <p className="text-xs text-muted">This opens your email app. Nothing is sent until you press Send there.</p>
      <Button type="submit" size="lg" className="w-full sm:w-auto">Write email</Button>
    </form>
  );
}
