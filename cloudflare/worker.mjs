export default {
  async fetch(request, env) {
    const range = request.headers.get("Range");
    const isVideo = new URL(request.url).pathname.endsWith(".mp4");
    if (!isVideo || request.method !== "GET") return env.ASSETS.fetch(request);

    const asset = await env.ASSETS.fetch(new Request(request.url));
    if (asset.status !== 200) return asset;
    const headers = new Headers(asset.headers);
    headers.set("Accept-Ranges", "bytes");
    const m = /^bytes=(\d*)-(\d*)$/.exec(range || "");
    if (!m || (!m[1] && !m[2])) return new Response(asset.body, { status: 200, headers });

    const buf = await asset.arrayBuffer();
    const size = buf.byteLength;
    const start = m[1] ? Number(m[1]) : Math.max(size - Number(m[2]), 0);
    const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    if (start >= size || start > end) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    headers.set("Content-Length", String(end - start + 1));
    return new Response(new Uint8Array(buf, start, end - start + 1), { status: 206, headers });
  },
};
