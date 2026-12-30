import { ExternalLink, MapPin, ShieldCheck } from "lucide-react";
import { resolveServiceCenter } from "../../lib/serviceCenters";

interface ServiceCenterButtonProps {
  brand: string | null;
}

export function ServiceCenterButton({ brand }: ServiceCenterButtonProps) {
  const info = resolveServiceCenter(brand);
  if (!info) return null;

  return (
    <a
      className={`service-center-link${info.isOfficial ? " official" : ""}`}
      href={info.url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {info.isOfficial ? <ShieldCheck size={14} /> : <MapPin size={14} />}
      <span>
        {info.isOfficial
          ? `Cek Garansi / Service Center Resmi ${info.brand}`
          : `Cari Service Center ${info.brand} di Google Maps`}
      </span>
      <ExternalLink size={13} className="service-center-arrow" />
    </a>
  );
}
