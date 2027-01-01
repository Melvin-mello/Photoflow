const NAME = "lumorama-share";
const fresh = (r: Response) => Date.now() - Number(r.headers.get("x-time")) < 600_000;
export async function hasShared(): Promise<boolean> {
  if (!("caches" in window)) return false;
  const c = await caches.open(NAME);
  for (const k of await c.keys()) {
    const r = await c.match(k);
    if (r && fresh(r)) return true;
    await c.delete(k);
  }
  return false;
}
export async function takeShared(): Promise<File[]> {
  if (!("caches" in window)) return [];
  const c = await caches.open(NAME);
  const files: File[] = [];
  for (const k of await c.keys()) {
    const r = await c.match(k);
    await c.delete(k);
    if (!r || !fresh(r)) continue;
    const blob = await r.blob();
    files.push(new File([blob], `shared-photo-${files.length + 1}`, { type: blob.type }));
  }
  return files;
}
