import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2 } from "lucide-react";
import { adapters } from "@/lib/adapters";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/form";

/** Strip angle brackets so user text can never become markup. */
const clean = (max: number) => z.string().trim().min(1, "This field is required").max(max).transform((s) => s.replace(/[<>]/g, ""));
const email = z.string().trim().min(1, "Email is required").email("Enter a valid email address");

function Success({ title, body }: { title: string; body: string }) {
  return (
    <div role="status" className="ui-cta-surface p-8 text-center">
      <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-current" aria-hidden />
      <h3 className="font-display text-xl font-normal uppercase leading-[1.1] tracking-[-1px]">{title}</h3>
      <p className="mt-1 text-sm font-semibold leading-[1.6]">{body}</p>
    </div>
  );
}

const contactSchema = z.object({ name: clean(80), email, topic: z.string().min(1), message: clean(2000).refine((s) => s.length >= 10, "Please write at least 10 characters") });
type ContactValues = z.infer<typeof contactSchema>;

export function ContactForm() {
  const [done, setDone] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ContactValues>({ resolver: zodResolver(contactSchema), defaultValues: { topic: "support" } });
  if (done) return <Success title="Message sent" body={`Thanks! Your ticket number is ${done}. We reply within one business day.`} />;
  return (
    <form noValidate onSubmit={handleSubmit(async (v) => { try { setDone((await adapters.contact.submit(v)).ticketId); } catch (e) { setErr(e instanceof Error ? e.message : "Could not send"); } })} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2"><Input label="Name" autoComplete="name" error={errors.name?.message} {...register("name")} /><Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} /></div>
      <Select label="Topic" options={[{ value: "support", label: "Product support" }, { value: "billing", label: "Billing" }, { value: "press", label: "Press & partnerships" }, { value: "feedback", label: "Feedback" }]} {...register("topic")} />
      <Textarea label="Message" error={errors.message?.message} {...register("message")} />
      {err && <p role="alert" className="text-sm font-bold leading-[1.5] text-danger">{err}</p>}
      <Button type="submit" loading={isSubmitting} size="lg" className="w-full sm:w-auto">Send message</Button>
    </form>
  );
}

const demoSchema = z.object({ name: clean(80), email, company: clean(120), seats: z.string().min(1), message: z.string().trim().max(1000).transform((s) => s.replace(/[<>]/g, "")) });
type DemoValues = z.infer<typeof demoSchema>;

export function DemoForm() {
  const [done, setDone] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<DemoValues>({ resolver: zodResolver(demoSchema), defaultValues: { seats: "10-49", message: "" } });
  if (done) return <Success title="Demo requested" body="A solutions specialist will reach out within one business day to schedule your walkthrough." />;
  return (
    <form noValidate onSubmit={handleSubmit(async (v) => { await adapters.contact.submitDemoRequest(v); setDone(true); })} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2"><Input label="Full name" error={errors.name?.message} {...register("name")} /><Input label="Work email" type="email" error={errors.email?.message} {...register("email")} /></div>
      <div className="grid gap-4 sm:grid-cols-2"><Input label="Company" error={errors.company?.message} {...register("company")} /><Select label="Team size" options={["5-9", "10-49", "50-199", "200+"].map((v) => ({ value: v, label: `${v} seats` }))} {...register("seats")} /></div>
      <Textarea label="What are you hoping to solve? (optional)" error={errors.message?.message} {...register("message")} />
      <Button type="submit" loading={isSubmitting} size="lg">Request a demo</Button>
    </form>
  );
}

const affSchema = z.object({ name: clean(80), email, website: z.string().trim().url("Enter a full URL, e.g. https://example.com"), audience: clean(500) });
type AffValues = z.infer<typeof affSchema>;

export function AffiliateForm() {
  const [done, setDone] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<AffValues>({ resolver: zodResolver(affSchema) });
  if (done) return <Success title="Application received" body="We review applications within 3 business days and will email you a decision." />;
  return (
    <form noValidate onSubmit={handleSubmit(async (v) => { await adapters.contact.submitAffiliate(v); setDone(true); })} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2"><Input label="Name" error={errors.name?.message} {...register("name")} /><Input label="Email" type="email" error={errors.email?.message} {...register("email")} /></div>
      <Input label="Website or channel URL" type="url" placeholder="https://" error={errors.website?.message} {...register("website")} />
      <Textarea label="Tell us about your audience" error={errors.audience?.message} {...register("audience")} />
      <Button type="submit" loading={isSubmitting} size="lg">Apply to join</Button>
    </form>
  );
}
