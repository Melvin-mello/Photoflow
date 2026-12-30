import { LumoramaDock } from "./LumoramaDock";
import { LumoramaConversation } from "./LumoramaConversation";
import {
  appendExchange,
  conversationScope,
  interpretFollowUp,
  localPreviewResponse,
} from "@/lib/editor/lumoramaConversation";
import type {
  ConversationState,
} from "@/lib/editor/lumoramaConversation";
import { useMemo, useRef, useState } from "react";
import { LumoramaCompare } from "./LumoramaCompare";
import {
  ArrowUpRight, Check, Sparkles, Undo2, X,
} from "lucide-react";
import { useDoc, useEditor } from "@/store/editor";
import type { ImageLayer } from "@/lib/editor/types";
import {
  labels, looks, planEdit, scaleEdit,
} from "@/lib/editor/lumoramaCommands";
import { fields } from "@/lib/editor/lumoramaCommands";
import {
  buildCloudRequest, requestCloud, CLOUD_FAILED,
  type CloudEngine, type CloudResult, type EngineId,
} from "@/lib/editor/lumoramaCloudClient";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import "./lumoramaChat.css";
import { applyActions, describeAction, snapshot } from "@/lib/editor/aiActions";
import type { AiAction } from "@/lib/editor/aiTools";

const cloudReady = supabaseConfigured &&
  import.meta.env.VITE_LUMORAMA_CLOUD_AI === "true";

type Proposal = {
  prompt: string;
  image: ImageLayer;
  plan: ReturnType<typeof planEdit>;
  actions?: AiAction[];
};

const display = (n: number) => n > 0 ? `+${n}` : String(n);

export function LumoramaChat() {
  const doc = useDoc();
  const selection = useEditor(s => s.selection);
  const [prompt, setPrompt] = useState("");
  const [strength, setStrength] = useState(100);
  const [lookSearch, setLookSearch] = useState("");
  const [showAllLooks, setShowAllLooks] = useState(false);
  const visibleLooks = Object.keys(looks).filter(name =>
    name.toLowerCase().includes(lookSearch.trim().toLowerCase())
  );
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [notice, setNotice] = useState("");
  const [last, setLast] = useState<typeof doc | null>(null);
  const [engine, setEngine] = useState<EngineId>(cloudReady ? "auto" : "local");
  const [busy, setBusy] = useState(false);
  const run = useRef(0);

  const layer = selection.length === 1
    ? doc.layers.find(item => item.id === selection[0])
    : undefined;

  const image = layer && "adjustments" in layer && "retouch" in layer
    ? layer as ImageLayer : null;

  const locked = !!image && "locked" in image && !!image.locked;
  const ready = !!image && !locked;
  const scope = conversationScope(doc.id, image?.id ?? null);
  const [conversation, setConversation] =
    useState<ConversationState>({ scope, turns: [] });
  const turns = conversation.scope === scope
    ? conversation.turns
    : [];

  function exchange(input: string, reply: string, source?: "cloud") {
    setConversation(previous =>
      appendExchange(previous, scope, input, reply, source),
    );
  }

  function clearConversation() {
    setConversation({ scope, turns: [] });
    setProposal(null);
    setPrompt("");
    setNotice("");
    setStrength(100);
    run.current += 1;
    setBusy(false);
  }
  const current = proposal && proposal.image === image
    ? proposal : null;

  const scaled = useMemo(
    () => current && image
      ? scaleEdit(image.adjustments, current.plan, strength)
      : null,
    [current, image, strength]
  );

  function propose(value: string, localOnly = false) {
    const text = value.trim();
    if (!image || locked || busy || !text) return;

    const intent = interpretFollowUp(text, strength);

    if (intent.kind === "intensity") {
      if (
        !current ||
        current.plan.errors.length ||
        !current.plan.operations.length
      ) {
        exchange(
          text,
          "Prepare a photo edit first, then I can change its intensity.",
        );
        setPrompt("");
        return;
      }

      setStrength(intent.value);
      setPrompt("");
      setNotice("");
      exchange(
        text,
        `Preview intensity is now ${intent.value}%. Your original photo is unchanged.`,
      );
      return;
    }

    const extending = intent.kind === "extend" &&
      !!current &&
      current.plan.errors.length === 0 &&
      current.plan.operations.length > 0;

    const base = extending && current
      ? current.plan.next
      : image.adjustments;

    if (engine !== "local" && !localOnly) {
      void askCloud(engine, text, intent.prompt, base, extending);
      return;
    }

    const plan = planEdit(intent.prompt, base);

    if (plan.errors.length) {
      exchange(
        text,
        localPreviewResponse(0, strength, plan.errors, false),
      );
      setPrompt("");
      setNotice("");
      if (!current || current.plan.errors.length) {
        setProposal({ prompt: text, image, plan });
      }
      return;
    }

    const operations = extending && current
      ? Array.from(
          new Set([
            ...current.plan.operations.map(item => item.key),
            ...plan.operations.map(item => item.key),
          ]),
        ).map(key => ({
          key,
          before: image.adjustments[key],
          after: plan.next[key],
        })).filter(item => item.before !== item.after)
      : plan.operations;

    const combined = { ...plan, operations };
    const amount = extending ? strength : 100;

    setStrength(amount);
    setPrompt("");
    setProposal({
      prompt: extending && current
        ? (current.prompt + " · " + intent.prompt).slice(-1000)
        : text,
      image,
      plan: combined,
    });
    setNotice("");
    exchange(
      text,
      localPreviewResponse(
        operations.length,
        amount,
        combined.errors,
        extending,
      ),
    );
  }

  async function askCloud(
    chosen: CloudEngine,
    text: string,
    asked: string,
    base: ImageLayer["adjustments"],
    extending: boolean,
  ) {
    if (!image) return;
    const ticket = ++run.current;
    setBusy(true);
    setPrompt("");
    setNotice("Lumorama is looking at your design...");
    let result: CloudResult;
    try {
      const picture = await snapshot({ ...doc, layers: doc.layers.map(l =>
        l.id === image.id && l.type === "image" ? { ...l, adjustments: base } : l) });
      const request = buildCloudRequest({
        requestId: crypto.randomUUID(), engine: chosen, prompt: asked, turns,
        width: doc.width, height: doc.height, layerId: image.id, adjustments: base, image: picture,
      });
      const { data } = await supabase.auth.getSession();
      result = await requestCloud(request, {
        url: import.meta.env.VITE_SUPABASE_URL as string,
        key: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
        token: data.session?.access_token ?? "",
      }, base);
    } catch {
      result = { ok: false, message: CLOUD_FAILED };
    }
    if (ticket !== run.current) return;
    setBusy(false);
    const state = useEditor.getState();
    const live = state.history.present.layers.find(item => item.id === image.id);
    if (live !== image || state.selection.length !== 1 || state.selection[0] !== image.id) {
      setNotice("The layer changed while waiting. Ask again.");
      return;
    }
    if (!result.ok) {
      setNotice(result.message);
      setPrompt(text);
      return;
    }
    setNotice("");
    exchange(text, result.message, "cloud");
    if (!result.plan.operations.length && !result.actions.length) return;
    const next = result.plan.next;
    const operations = fields
      .filter(key => next[key] !== image.adjustments[key])
      .map(key => ({ key, before: image.adjustments[key], after: next[key] }));
    setStrength(extending ? strength : 100);
    setProposal({ prompt: text, image, plan: { ...result.plan, operations }, actions: result.actions });
  }


  async function apply() {
    if (!current || !image || locked || busy || current.plan.errors.length || !scaled) return;
    const actions = current.actions ?? [];
    if (!scaled.operations.length && !actions.length) return;
    const before = useEditor.getState();
    const start = before.history.present;
    if (start.layers.find(item => item.id === image.id) !== current.image ||
      before.selection.length !== 1 || before.selection[0] !== image.id) {
      setProposal(null);
      setNotice("The layer changed. Preview your request again.");
      return;
    }
    const ticket = ++run.current;
    setBusy(true);
    try {
      const next = await applyActions(start, image.id, scaled.next, actions);
      if (ticket !== run.current) return;
      const state = useEditor.getState();
      if (state.history.present !== start) {
        setNotice("The design changed. Preview your request again.");
        return;
      }
      state.setDoc(next);
      setLast(useEditor.getState().history.present);
      const count = scaled.operations.length + actions.length;
      setNotice(`${count} changes applied.`);
      exchange("Apply preview", `Applied ${count} changes. You can undo this edit.`);
      setProposal(null);
      setPrompt("");
    } catch {
      setNotice("That edit could not be applied. Nothing was changed.");
    } finally {
      if (ticket === run.current) setBusy(false);
    }
  }


  function undo() {
    const state = useEditor.getState();
    if (last && state.history.present === last) {
      state.undo();
      setLast(null);
      setNotice("Edit undone.");
      exchange("Undo", "Your previous edit has been undone.");
    }
  }

  return (
    <section className="lma-chat" aria-label="Lumorama editing assistant">
      <div className="lma-head">
        <div className="lma-symbol">
          <Sparkles size={19} aria-hidden />
        </div>
        <div className="lma-name">LUMORAMA AI</div>
        <span className="lma-local">{engine === "local" ? "LOCAL" : "CLOUD"}</span>
      </div>

      <div className="lma-intro">
        <strong>What are we creating today?</strong>
        <p>
          Describe a supported adjustment or choose a look.
          {cloudReady
            ? " Use local commands or cloud AI."
            : " Local commands only. No cloud AI is connected."}
        </p>
      </div>

      {!ready && (
        <div className="lma-alert">
          {locked ? "Unlock the selected image to edit it."
            : "Select one photo layer to start."}
        </div>
      )}

      <div className="lma-look-heading">
        <strong>Creative looks</strong>
        <span>{Object.keys(looks).length} presets</span>
      </div>

      <input
        className="lma-look-search"
        type="search"
        placeholder="Search looks..."
        aria-label="Search creative looks"
        value={lookSearch}
        onChange={event => setLookSearch(event.target.value)}
        onKeyDown={event => event.stopPropagation()}
      />

      <div className="lma-looks">
        {visibleLooks.slice(
          0, showAllLooks || lookSearch.trim() ? undefined : 6
        ).map((look, i) => (
          <button
            type="button"
            key={look}
            data-tone={i % 4}
            disabled={!ready}
            onClick={() => propose(look, true)}
          >
            {look}
          </button>
        ))}
      </div>

      {visibleLooks.length === 0 && (
        <p className="lma-no-results">No matching creative look.</p>
      )}

      {!lookSearch.trim() && visibleLooks.length > 6 && (
        <button
          type="button"
          className="lma-expand-looks"
          aria-expanded={showAllLooks}
          onClick={() => setShowAllLooks(value => !value)}
        >
          {showAllLooks ? "Show fewer looks" : "Explore all 20 looks ↗"}
        </button>
      )}

      <LumoramaConversation
        turns={turns}
        onClear={clearConversation}
        engine={engine}
        onEngine={setEngine}
        cloudReady={cloudReady}
      />

      <LumoramaDock>
<form
        className="lma-input"
        onSubmit={event => {
          event.preventDefault();
          propose(prompt);
        }}
      >
        <textarea
          aria-label="Describe your photo edit"
          placeholder="Make it warmer and increase contrast..."
          maxLength={350}
          rows={3}
          value={prompt}
          disabled={!ready}
          onChange={event => {
                setPrompt(event.target.value);
                setNotice("");
              }}
          onKeyDown={event => {
            event.stopPropagation();
            if (event.key === "Enter" && !event.shiftKey &&
                !event.nativeEvent.isComposing) {
              event.preventDefault();
              propose(prompt);
            }
          }}
        />
        {engine !== "local" && (
            <p className="lma-notice">Sending shares a copy of your design with the AI provider.</p>
          )}
          <div className="lma-send">
          <span>{prompt.length}/350</span>
          <button
            type="submit"
            disabled={!ready || busy || !prompt.trim()}
          >
            {busy ? "Asking..." : "Preview changes"} <ArrowUpRight size={16} aria-hidden />
          </button>
        </div>
      </form>
      </LumoramaDock>

      <div aria-live="polite">
        {proposal && !current && (
          <p className="lma-alert">
            Selection or image changed. Preview again.
          </p>
        )}

        {current && (
          <div className="lma-plan">
            <div className="lma-message">{current.prompt}</div>

            {current.plan.errors.length > 0 ? (
              <div className="lma-alert">
                <strong>Not applied.</strong>
                <p>
                  I cannot interpret: {current.plan.errors.join("; ")}
                </p>
                <p>Try “increase contrast by 20” or “golden hour”.</p>
              </div>
            ) : current.plan.operations.length || current.actions?.length ? (
              <>
                <div className="lma-plan-title">
                  <Sparkles size={15} aria-hidden />
                  Proposed adjustments
                </div>

                {image && scaled && (
                  <LumoramaCompare
                    key={image.id}
                    doc={doc}
                    image={image}
                    adjustments={scaled.next}
                  />
                )}

                <div className="lma-strength">
                  <div className="lma-strength-head">
                    <label htmlFor="lma-edit-strength">
                      Effect intensity
                    </label>
                    <output htmlFor="lma-edit-strength">
                      {strength}%
                    </output>
                  </div>
                  <input
                    id="lma-edit-strength"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={strength}
                    onChange={event =>
                      setStrength(Number(event.target.value))
                    }
                    onKeyDown={event => event.stopPropagation()}
                    aria-valuetext={`${strength} percent`}
                  />
                  <div className="lma-amounts">
                    {[25, 50, 75, 100].map(value => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={strength === value}
                        onClick={() => setStrength(value)}
                      >
                        {value}%
                      </button>
                    ))}
                  </div>
                </div>

                {scaled && scaled.operations.length === 0 && !current.actions?.length && (
                  <p>No visible adjustment at this intensity.</p>
                )}

                {scaled?.operations.map(op => (
                  <div className="lma-row" key={op.key}>
                    <span>{labels[op.key]}</span>
                    <span>{display(op.before)} → <b>{display(op.after)}</b></span>
                  </div>
                ))}

                {current.actions?.map((a, n) => (
                <div className="lma-row" key={n}><span>{describeAction(a)}</span></div>
              ))}
              <div className="lma-actions">
                  <button type="button" onClick={() => setProposal(null)}>
                    <X size={15} aria-hidden /> Discard
                  </button>
                  <button
                    type="button"
                    className="lma-apply"
                    disabled={!ready || busy || (!scaled?.operations.length && !current.actions?.length)}
                    onClick={apply}
                  >
                    <Check size={15} aria-hidden /> Apply
                  </button>
                </div>
              </>
            ) : (
              <p>No adjustment changes needed.</p>
            )}
          </div>
        )}

        {notice && <p className="lma-notice">{notice}</p>}
      </div>

      {last === doc && (
        <button type="button" className="lma-undo" onClick={undo}>
          <Undo2 size={15} aria-hidden /> Undo last assistant edit
        </button>
      )}

      <details className="lma-help">
        <summary>Supported commands</summary>
        <p>
          Increase, decrease or set brightness, contrast,
          saturation, vibrance, highlights, shadows, warmth,
          sharpness, clarity, grain, vignette and fade.
        </p>
        <p>Example: Set warmth to 20 and reduce contrast by 10.</p>
      </details>
    </section>
  );
}
