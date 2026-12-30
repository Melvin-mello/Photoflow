import { useEffect, useRef } from "react";
import { MessageCircle, Sparkles, Trash2 } from "lucide-react";
import {
  conversationEngines,
} from "@/lib/editor/lumoramaConversation";
import type {
  ConversationTurn,
} from "@/lib/editor/lumoramaConversation";
import "./lumoramaConversation.css";

import type { EngineId } from "@/lib/editor/lumoramaCloudClient";

type Props = {
  turns: ConversationTurn[];
  onClear: () => void;
  engine: EngineId;
  onEngine: (engine: EngineId) => void;
  cloudReady: boolean;
};

export function LumoramaConversation({
  turns,
  onClear,
  engine,
  onEngine,
  cloudReady,
}: Props) {
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = log.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [turns]);

  return (
    <section
      className="lmcv"
      aria-label="Lumorama AI conversation"
    >
      <div className="lmcv-engine">
        <div className="lmcv-engine-title">
          <Sparkles size={14} aria-hidden />
          <span>AI ENGINE</span>
        </div>
        <select
          aria-label="AI editing engine"
          value={engine}
          onChange={event => onEngine(event.target.value as EngineId)}
          className="lmcv-select"
        >
          {conversationEngines.map(item => {
            const usable = item.available || cloudReady;
            return (
              <option key={item.id} value={item.id} disabled={!usable}>
                {item.label}{usable ? "" : " \u00b7 Not connected"}
              </option>
            );
          })}
        </select>
      </div>

      <p className="lmcv-privacy">
        {engine === "local"
          ? "Local commands only. No AI prompts or images sent to providers."
          : "When you send a message, a copy of your current design, your message, recent conversation and edit settings are sent to OpenAI or Google."}
      </p>

      {turns.length > 0 && (
        <>
          <div className="lmcv-caption">
            <span>
              <MessageCircle size={13} aria-hidden />
              CONVERSATION
            </span>
            <button
              type="button"
              className="lmcv-clear"
              onClick={onClear}
              aria-label="Clear conversation and preview"
              title="Clear conversation and preview"
            >
              <Trash2 size={13} aria-hidden />
              Clear
            </button>
          </div>

          <div
            ref={log}
            className="lmcv-log"
            role="log"
            aria-label="Recent editing messages"
            aria-live="polite"
            aria-relevant="additions"
            tabIndex={0}
          >
            {turns.map((turn, index) => (
              <div
                className={"lmcv-bubble lmcv-" + turn.role}
                key={index + ":" + turn.text}
              >
                <span className="lmcv-author">
                  {turn.role === "assistant"
                    ? (turn.source === "cloud" ? "LUMORAMA \u00b7 CLOUD" : "LUMORAMA \u00b7 LOCAL")
                    : "YOU"}
                </span>
                <p style={{ whiteSpace: "pre-wrap" }}>{turn.text}</p>
              </div>
            ))}
          </div>

          <p className="lmcv-hint">
            Try “Make it softer” or “Also increase contrast by 20”.
          </p>
        </>
      )}
    </section>
  );
}
