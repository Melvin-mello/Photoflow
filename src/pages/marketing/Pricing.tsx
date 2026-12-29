import { useSeo } from "@/hooks/useSeo";
import { Section } from "@/components/marketing/blocks";
import { LumoramaFree } from "@/components/marketing/LumoramaFree";

const questions = [
  {
    q: "Is Lumorama free to use?",
    a: "Yes. Lumorama currently offers a single free plan. No subscription is required.",
  },
  {
    q: "Do I need a credit card?",
    a: "No. You can start creating without entering payment information.",
  },
  {
    q: "Are photo and video editing included?",
    a: "Yes. Both are available in the free plan. Export capabilities depend on browser and device support.",
  },
  {
    q: "How does Lumorama AI work?",
    a: "Local editing commands are available now. Cloud AI features are planned with daily usage limits and no paid credit system.",
  },
  {
    q: "What happens when I reach a future AI limit?",
    a: "You can continue using standard editing tools and local commands while cloud AI allowances refresh.",
  },
];

export default function Pricing() {
  useSeo({
    title: "Free photo and video editor",
    description: "Explore Lumorama's free tools for photo editing, video editing and design.",
  });

  return (
    <>
      <Section>
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <span className="inline-block -rotate-2 rounded-xl border-2 border-[#111] bg-[#ff4d9d] px-4 py-2 text-xs font-black uppercase tracking-wide text-[#111] shadow-[3px_3px_0_#111]">
            Pricing made simple
          </span>

          <h1 className="mt-7 font-display text-4xl uppercase leading-none tracking-tight sm:text-6xl">
            One plan.
            <br />
            <span className="text-brand-text">Zero cost.</span>
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted">
            Your creative studio for photos, videos and designs.
            No subscription standing between you and your next idea.
          </p>
        </div>

        <LumoramaFree />
      </Section>

      <Section>
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-7 font-display text-3xl uppercase leading-tight tracking-tight">
            Frequently asked questions
          </h2>

          <div className="space-y-4">
            {questions.map(item => (
              <details
                key={item.q}
                className="rounded-2xl border-2 border-line bg-surface p-5"
              >
                <summary className="cursor-pointer text-base font-extrabold">
                  {item.q}
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </Section>
    </>
  );
}
