/** URL of a bundled file in public/ (works with base "./" in the desktop build and "/" on the web). */
export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL ?? "/";
  return `${base.endsWith("/") ? base : `${base}/`}${path.replace(/^\//, "")}`;
}
