import { useState } from "react";
import { MessageCircleHeart } from "lucide-react";
import { adapters } from "@/lib/adapters";
import { cn } from "@/utils/cn";
import { Button } from "@/components/ui/button";
import { Modal, useToast } from "@/components/ui/overlay";
import { Textarea } from "@/components/ui/form";

/** Floating feedback + NPS prompt. */
export function FeedbackWidget({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();

  const submit = async () => {
    if (score === null) return;
    setBusy(true);
    await adapters.contact.submitFeedback({ score, message, kind: "nps" });
    setBusy(false);
    setOpen(false);
    setScore(null);
    setMessage("");
    toast("Thanks — your feedback helps us build a better studio.");
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn("fixed bottom-4 right-4 z-40 inline-flex h-12 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-semibold shadow-lift hover:bg-surface-2", className)}
      >
        <MessageCircleHeart className="h-5 w-5 text-brand" aria-hidden />
        <span className="hidden sm:inline">Feedback</span>
        <span className="sr-only sm:hidden">Send feedback</span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="How are we doing?" description="How likely are you to recommend us to a friend?" size="sm"
        footer={<Button onClick={submit} loading={busy} disabled={score === null}>Send feedback</Button>}>
        <div role="radiogroup" aria-label="Likelihood to recommend, 0 to 10" className="grid grid-cols-11 gap-1">
          {Array.from({ length: 11 }, (_, i) => (
            <button key={i} type="button" role="radio" aria-checked={score === i} onClick={() => setScore(i)}
              className={cn("h-10 rounded-lg border border-line text-sm font-semibold", score === i ? "border-brand bg-brand text-brand-fg" : "hover:bg-surface-2")}>
              {i}
            </button>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs text-muted"><span>Not likely</span><span>Very likely</span></div>
        <div className="mt-4">
          <Textarea label="Anything we could do better? (optional)" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1000} />
        </div>
      </Modal>
    </>
  );
}
