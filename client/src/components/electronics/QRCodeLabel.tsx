import { useRef } from "react";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import { Download, Printer, QrCode } from "lucide-react";
import { formatDate } from "../../lib/electronics";
import type { Asset } from "../../types/electronics";

interface QRCodeLabelProps {
  asset: Asset;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "asset";
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return map[char];
  });
}

export function QRCodeLabel({ asset }: QRCodeLabelProps) {
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const svgWrapRef = useRef<HTMLDivElement>(null);
  const detailUrl = `${window.location.origin}/electronics/${asset.id}`;
  const fileBase = `qr-${slugify(asset.name)}`;

  function downloadPng() {
    const canvas = canvasWrapRef.current?.querySelector("canvas");
    if (!canvas) return;
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `${fileBase}.png`;
    link.click();
  }

  function downloadSvg() {
    const svg = svgWrapRef.current?.querySelector("svg");
    if (!svg) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${fileBase}.svg`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function printLabel() {
    const canvas = canvasWrapRef.current?.querySelector("canvas");
    if (!canvas) return;
    const qrDataUrl = canvas.toDataURL("image/png");
    const popup = window.open("", "_blank", "width=520,height=420");
    if (!popup) return;

    const metaLines = [
      asset.brand && asset.model_number
        ? `${asset.brand} · ${asset.model_number}`
        : asset.brand || asset.model_number || asset.category,
      asset.serial_number ? `SN: ${asset.serial_number}` : null,
      `Garansi s/d ${formatDate(asset.warranty_expiry_date)}`,
    ]
      .filter((line): line is string => Boolean(line))
      .map((line) => `<p class="meta">${escapeHtml(line)}</p>`)
      .join("");

    popup.document.write(`<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Label QR - ${escapeHtml(asset.name)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      display: grid;
      place-items: center;
      font-family: Inter, system-ui, -apple-system, sans-serif;
      color: #0f172a;
      background: #f8fafc;
    }
    .sticker {
      width: 340px;
      padding: 18px;
      border: 1.5px dashed #94a3b8;
      border-radius: 12px;
      background: #fff;
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .sticker img {
      width: 112px;
      height: 112px;
      flex: none;
    }
    .info { min-width: 0; flex: 1; }
    .tag {
      display: inline-block;
      margin-bottom: 6px;
      padding: 2px 6px;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #4f46e5;
      background: #eef2ff;
      border-radius: 4px;
    }
    h1 {
      margin: 0 0 6px;
      font-size: 14px;
      line-height: 1.25;
      overflow-wrap: anywhere;
    }
    .meta {
      margin: 3px 0;
      font-size: 10px;
      color: #475569;
      overflow-wrap: anywhere;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .sticker { border-style: solid; border-color: #cbd5e1; }
    }
  </style>
</head>
<body>
  <div class="sticker">
    <img src="${qrDataUrl}" alt="QR Code ${escapeHtml(asset.name)}" />
    <div class="info">
      <span class="tag">Electronics Vault</span>
      <h1>${escapeHtml(asset.name)}</h1>
      ${metaLines}
    </div>
  </div>
  <script>
    window.addEventListener('load', () => {
      window.focus();
      window.print();
    });
  </script>
</body>
</html>`);
    popup.document.close();
  }

  return (
    <div className="qr-card">
      <div className="qr-preview" ref={svgWrapRef}>
        <QRCodeSVG
          value={detailUrl}
          size={88}
          level="M"
          includeMargin
        />
      </div>
      <div className="qr-hidden-canvas" aria-hidden="true" ref={canvasWrapRef}>
        <QRCodeCanvas
          value={detailUrl}
          size={512}
          level="M"
          includeMargin
        />
      </div>
      <div className="qr-copy">
        <h5><QrCode size={13} />Label QR Code</h5>
        <p>Pindai untuk membuka detail garansi aset ini langsung.</p>
        {asset.serial_number && <span className="qr-sn">SN: {asset.serial_number}</span>}
        <div className="qr-actions">
          <button type="button" className="button button-secondary qr-btn" onClick={downloadPng}>
            <Download size={12} />PNG
          </button>
          <button type="button" className="button button-secondary qr-btn" onClick={downloadSvg}>
            <Download size={12} />SVG
          </button>
          <button type="button" className="button button-secondary qr-btn" onClick={printLabel}>
            <Printer size={12} />Cetak
          </button>
        </div>
      </div>
    </div>
  );
}
