import { Brush, Eraser, Highlighter, History, Image, Maximize2, Palette, Scissors, Smile, SunMedium, Wand2, type LucideIcon } from "lucide-react";

export interface AiTool {
  id: string; name: string; line: string; icon: LucideIcon; prompt: string;
  ask?: string; hint?: string; required?: boolean; chips?: string[]; note?: string;
}

export const AI_TOOLS: AiTool[] = [
  { id: "remove-bg", name: "Remove Background", line: "Cut out the star", icon: Scissors,
    prompt: "Remove the background from this photo. Keep the subject exactly as it is, with clean edges around hair and fine details. Return a PNG with a transparent background, or pure white if transparency is not possible.",
    note: "Gemini may return a white background instead of a transparent one." },
  { id: "erase", name: "Erase Object", line: "Make it vanish", icon: Eraser, prompt: "Edit this photo by removing one thing. Delete it completely, including its shadow and reflection. Fill the space with the background that would naturally be behind it, matching the textures, lines, light and grain. Do not add anything new. Keep all other people and objects, the framing and the colors exactly the same. Return the edited photo. The thing to remove is:",
    ask: "What should be removed?", hint: "The red car on the left, behind me", required: true },
  { id: "edit-area", name: "Change an Area", line: "Point and transform", icon: Highlighter, 
    prompt: "Make this change to the photo and keep everything else exactly the same:",
    ask: "Which area, and what should change?", hint: "Make the shirt of the man on the left red", required: true },
  { id: "enhance", name: "Enhance", line: "Sharp and alive", icon: Wand2,
    prompt: "Enhance this photo: improve sharpness, detail, exposure and color, and reduce noise. Keep it natural and do not change faces or content." },
  { id: "new-bg", name: "New Background", line: "Teleport yourself", icon: Image,
    prompt: "Replace the background of this photo and match the light and perspective. Keep the subject unchanged. The new background is:",
    ask: "Where should you be?", hint: "A beach at sunset", required: true,
    chips: ["Soft studio backdrop", "Beach at sunset", "Neon city night"] },
  { id: "restore", name: "Restore", line: "Heal old memories", icon: History,
    prompt: "Restore this old photo: repair scratches, tears, stains and fading. Keep every face and detail true to the original." },
  { id: "colorize", name: "Colorize", line: "Pour in the color", icon: Palette,
    prompt: "Colorize this black and white photo with realistic, natural colors. Do not change anything else." },
  { id: "retouch", name: "Portrait Retouch", line: "Glow, still you", icon: Smile, 
    prompt: "Gently retouch this portrait: even the skin, remove temporary blemishes and brighten the eyes. Keep natural skin texture and do not change face shape or identity." },
  { id: "relight", name: "Relight", line: "Bend the light", icon: SunMedium,
    prompt: "Relight this photo. Keep the content and identity unchanged. The lighting should be:",
    ask: "What kind of light?", hint: "Warm golden hour", required: true,
    chips: ["Warm golden hour", "Soft studio light", "Dramatic side light"] },
  { id: "expand", name: "Expand", line: "Beyond the frame", icon: Maximize2,
    prompt: "Zoom out and extend this photo beyond its edges, continuing the scene naturally. Keep the original area unchanged.",
    ask: "Anything to add around it? (optional)", hint: "More sky above" },
  { id: "art", name: "Art Style", line: "Become a painting", icon: Brush,
    prompt: "Repaint this photo as artwork, keeping the subject recognisable. The style is:",
    ask: "Which style?", hint: "Oil painting", required: true,
    chips: ["Oil painting", "Comic book", "Watercolor", "Pop art"] },
];

export const findAiTool = (id: string | null) => AI_TOOLS.find(t => t.id === id);

export function aiPrompt(tool: AiTool, detail: string): string {
  const extra = tool.ask ? detail.trim() : "";
  if (tool.required && !extra) return "";
  return extra ? `${tool.prompt} ${extra}` : tool.prompt;
}
