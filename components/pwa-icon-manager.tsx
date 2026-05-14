"use client";

import { useEffect } from "react";
import { DEFAULT_PWA_ICON_ID, getPwaIconOption } from "@/lib/pwa-icons";

const STORAGE_KEY = "smi:pwa-icon";
const EVENT_NAME = "smi:pwa-icon-change";

function buildManifestHref(iconId: string) {
  return `/api/manifest?icon=${encodeURIComponent(iconId)}`;
}

function ensureLink(rel: string, attributes: Record<string, string>) {
  let link = document.head.querySelector<HTMLLinkElement>(`link[rel='${rel}']`);

  if (!link) {
    link = document.createElement("link");
    link.rel = rel;
    document.head.appendChild(link);
  }

  Object.entries(attributes).forEach(([key, value]) => {
    link!.setAttribute(key, value);
  });
}

export function applyPwaIcon(iconId: string) {
  const option = getPwaIconOption(iconId);

  ensureLink("manifest", { href: buildManifestHref(option.id) });
  ensureLink("icon", { href: option.icon192, type: "image/png", sizes: "192x192" });
  ensureLink("apple-touch-icon", { href: option.apple180, type: "image/png", sizes: "180x180" });

  localStorage.setItem(STORAGE_KEY, option.id);
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: option.id }));
}

export function getStoredPwaIconId() {
  if (typeof window === "undefined") return DEFAULT_PWA_ICON_ID;
  return localStorage.getItem(STORAGE_KEY) || DEFAULT_PWA_ICON_ID;
}

export function PwaIconManager() {
  useEffect(() => {
    applyPwaIcon(getStoredPwaIconId());
  }, []);

  return null;
}
