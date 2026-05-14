export type PwaIconOption = {
  id: string;
  label: string;
  description: string;
  icon192: string;
  icon512: string;
  apple180: string;
};

export const DEFAULT_PWA_ICON_ID = "glass-bubble";

export const PWA_ICON_OPTIONS: PwaIconOption[] = [
  {
    id: "slate-wordmark",
    label: "Slate Wordmark",
    description: "Темная плитка с серебряным SMI.",
    icon192: "/icons/pwa/slate-wordmark/192.png",
    icon512: "/icons/pwa/slate-wordmark/512.png",
    apple180: "/icons/pwa/slate-wordmark/180.png"
  },
  {
    id: "glass-bubble",
    label: "Glass Bubble",
    description: "Стеклянный chat bubble. Используется по умолчанию.",
    icon192: "/icons/pwa/glass-bubble/192.png",
    icon512: "/icons/pwa/glass-bubble/512.png",
    apple180: "/icons/pwa/glass-bubble/180.png"
  },
  {
    id: "double-orb",
    label: "Double Orb",
    description: "Две световые формы и подпись SMI.",
    icon192: "/icons/pwa/double-orb/192.png",
    icon512: "/icons/pwa/double-orb/512.png",
    apple180: "/icons/pwa/double-orb/180.png"
  },
  {
    id: "shadow-wordmark",
    label: "Shadow Wordmark",
    description: "Матовый темный wordmark.",
    icon192: "/icons/pwa/shadow-wordmark/192.png",
    icon512: "/icons/pwa/shadow-wordmark/512.png",
    apple180: "/icons/pwa/shadow-wordmark/180.png"
  },
  {
    id: "disc-wordmark",
    label: "Disc Wordmark",
    description: "Световой круг и тонкий SMI.",
    icon192: "/icons/pwa/disc-wordmark/192.png",
    icon512: "/icons/pwa/disc-wordmark/512.png",
    apple180: "/icons/pwa/disc-wordmark/180.png"
  },
  {
    id: "glass-s",
    label: "Glass S",
    description: "Световой знак S c подписью SMI.",
    icon192: "/icons/pwa/glass-s/192.png",
    icon512: "/icons/pwa/glass-s/512.png",
    apple180: "/icons/pwa/glass-s/180.png"
  }
];

export function getPwaIconOption(iconId?: string | null) {
  return PWA_ICON_OPTIONS.find((item) => item.id === iconId) ?? PWA_ICON_OPTIONS[1];
}
