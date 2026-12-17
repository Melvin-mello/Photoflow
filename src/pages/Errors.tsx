import { useSeo } from "@/hooks/useSeo";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/marketing/blocks";
import { Hammer, ServerCrash, Telescope } from "lucide-react";

function Screen({ icon: Icon, code, title, body, children }: { icon: typeof Telescope; code: string; title: string; body: string; children?: React.ReactNode }) {
  return (
    <Container className="flex min-h-[70vh] flex-col items-center justify-center py-20 text-center">
      <span className="mb-5 inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-brand-soft text-brand"><Icon className="h-8 w-8" aria-hidden /></span>
      <p className="gradient-text font-display text-7xl font-extrabold">{code}</p>
      <h1 className="mt-2 text-3xl font-bold">{title}</h1>
      <p className="mt-3 max-w-md text-muted">{body}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">{children ?? <><ButtonLink to="/">Back home</ButtonLink><ButtonLink to="/help" variant="outline">Visit help center</ButtonLink></>}</div>
    </Container>
  );
}

export function NotFound() {
  useSeo({ title: "Page not found", noindex: true, path: "404" });
  return <Screen icon={Telescope} code="404" title="We couldn't find that page" body="The link may be broken or the page may have moved. Let's get you back on track." />;
}
export function ServerError() {
  useSeo({ title: "Something went wrong", noindex: true, path: "500" });
  return <Screen icon={ServerCrash} code="500" title="Something went wrong on our side" body="We've been notified and are looking into it. Please try again in a few minutes." />;
}
export function Maintenance() {
  useSeo({ title: "Scheduled maintenance", noindex: true, path: "maintenance" });
  return <Screen icon={Hammer} code="Back soon" title="We're polishing the studio" body="Lumora is down for scheduled maintenance and will be back shortly. Your saved work is safe."><ButtonLink to="/status">View status</ButtonLink></Screen>;
}
