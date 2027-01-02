import { BlobSource, BufferTarget, Conversion, Input, MP4, Mp4OutputFormat, Output, WEBM, WebMOutputFormat } from "mediabunny";

/** Repackages a raw recording so it has a real duration and can be skipped through. */
export async function finalizeVideo(raw: Blob): Promise<{ blob: Blob; ext: "mp4" | "webm"; indexed: boolean }> {
  const ext = raw.type.includes("mp4") ? "mp4" : "webm";
  try {
    const input = new Input({ source: new BlobSource(raw), formats: [MP4, WEBM] });
    const target = new BufferTarget();
    const format = ext === "mp4" ? new Mp4OutputFormat({ fastStart: "in-memory" }) : new WebMOutputFormat();
    const conversion = await Conversion.init({ input, output: new Output({ format, target }) });
    if (!conversion.isValid || conversion.discardedTracks.length) throw new Error("tracks");
    await conversion.execute();
    if (!target.buffer) throw new Error("empty");
    return { blob: new Blob([target.buffer], { type: `video/${ext}` }), ext, indexed: true };
  } catch {
    return { blob: raw, ext, indexed: false };
  }
}
