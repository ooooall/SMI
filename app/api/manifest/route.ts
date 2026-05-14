import { DEFAULT_PWA_ICON_ID, getPwaIconOption } from "@/lib/pwa-icons";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const iconId = searchParams.get("icon") || DEFAULT_PWA_ICON_ID;
  const option = getPwaIconOption(iconId);

  return Response.json(
    {
      name: "SMI Messenger",
      short_name: "SMI",
      description: "Fast realtime messenger SaaS",
      start_url: "/",
      scope: "/",
      display: "standalone",
      orientation: "portrait",
      background_color: "#0b0f19",
      theme_color: "#0b0f19",
      lang: "ru",
      icons: [
        {
          src: option.icon192,
          sizes: "192x192",
          type: "image/png",
          purpose: "any maskable"
        },
        {
          src: option.icon512,
          sizes: "512x512",
          type: "image/png",
          purpose: "any maskable"
        }
      ]
    },
    {
      headers: {
        "Content-Type": "application/manifest+json; charset=utf-8",
        "Cache-Control": "no-store"
      }
    }
  );
}
