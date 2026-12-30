export interface ServiceCenterInfo {
  brand: string;
  url: string;
  isOfficial: boolean;
}

interface DirectoryEntry {
  name: string;
  aliases: string[];
  url: string;
}

const SERVICE_CENTER_DIRECTORY: DirectoryEntry[] = [
  {
    name: "ASUS",
    aliases: ["asus", "rog"],
    url: "https://www.asus.com/id/support/service-center-location/",
  },
  {
    name: "Apple",
    aliases: ["apple", "iphone", "ipad", "macbook", "airpods"],
    url: "https://getsupport.apple.com/",
  },
  {
    name: "Samsung",
    aliases: ["samsung", "galaxy"],
    url: "https://www.samsung.com/id/support/service-center/",
  },
  {
    name: "Sony",
    aliases: ["sony", "playstation", "bravia"],
    url: "https://www.sony.co.id/id/electronics/support/service-center",
  },
  {
    name: "LG",
    aliases: ["lg"],
    url: "https://www.lg.com/id/support/locate-repair-center/",
  },
  {
    name: "Xiaomi",
    aliases: ["xiaomi", "redmi", "poco", "mi"],
    url: "https://www.mi.co.id/id/service/repair/",
  },
  {
    name: "Lenovo",
    aliases: ["lenovo", "thinkpad", "ideapad", "legion"],
    url: "https://pcsupport.lenovo.com/id/id/warranty-lookup",
  },
  {
    name: "Acer",
    aliases: ["acer", "predator"],
    url: "https://www.acer.com/id-id/support/service-centers",
  },
  {
    name: "Sharp",
    aliases: ["sharp"],
    url: "https://id.sharp/service-center",
  },
  {
    name: "Polytron",
    aliases: ["polytron"],
    url: "https://polytron.co.id/service-center/",
  },
  {
    name: "Dell",
    aliases: ["dell", "alienware"],
    url: "https://www.dell.com/support/home/id-id",
  },
  {
    name: "HP",
    aliases: ["hp", "hewlett-packard"],
    url: "https://support.hp.com/id-id/check-warranty",
  },
  {
    name: "Panasonic",
    aliases: ["panasonic"],
    url: "https://www.panasonic.com/id/support/service-center.html",
  },
  {
    name: "Canon",
    aliases: ["canon"],
    url: "https://id.canon/id/consumer/web/service-centres",
  },
  {
    name: "Fujifilm",
    aliases: ["fujifilm", "fuji"],
    url: "https://fujifilm-x.com/id-id/support/service-centers/",
  },
  {
    name: "Logitech",
    aliases: ["logitech"],
    url: "https://support.logi.com/",
  },
];

export function resolveServiceCenter(
  brand: string | null | undefined,
): ServiceCenterInfo | null {
  const trimmed = brand?.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  const words = lower.split(/[^a-z0-9-]+/).filter(Boolean);

  const exactMatch = SERVICE_CENTER_DIRECTORY.find(
    (entry) =>
      entry.name.toLowerCase() === lower ||
      entry.aliases.some((alias) => alias === lower),
  );
  if (exactMatch) {
    return {
      brand: exactMatch.name,
      url: exactMatch.url,
      isOfficial: true,
    };
  }

  const wordMatch = SERVICE_CENTER_DIRECTORY.find((entry) =>
    entry.aliases.some((alias) => words.includes(alias)),
  );
  if (wordMatch) {
    return {
      brand: wordMatch.name,
      url: wordMatch.url,
      isOfficial: true,
    };
  }

  return {
    brand: trimmed,
    url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${trimmed} official service center`)}`,
    isOfficial: false,
  };
}
