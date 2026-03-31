import { api } from "@/lib/api";

export function resolveImageUrl(url?: string | null) {
  if (!url) return "";

  const normalized = url.replace(/\\/g, "/").trim();
  const apiBase = (api.defaults.baseURL || "").replace(/\/api\/?$/, "");

  if (
    normalized.startsWith("http://") ||
    normalized.startsWith("https://")
  ) {
    return normalized;
  }

  if (normalized.startsWith("/")) {
    return `${apiBase}${normalized}`;
  }

  return `${apiBase}/${normalized}`;
}