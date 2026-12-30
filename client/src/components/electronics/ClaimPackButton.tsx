import { useState } from "react";
import { FileDown, Loader2 } from "lucide-react";
import type { Asset } from "../../types/electronics";

interface ClaimPackButtonProps {
  asset: Asset;
  onNotify: (message: string, error?: boolean) => void;
}

export function ClaimPackButton({ asset, onNotify }: ClaimPackButtonProps) {
  const [isGenerating, setIsGenerating] = useState(false);

  async function handleExport() {
    setIsGenerating(true);
    try {
      const { generateClaimPackPdf } = await import("../../lib/claimPackPdf");
      await generateClaimPackPdf(asset);
      onNotify("PDF Warranty Claim Pack berhasil diunduh.");
    } catch (error) {
      console.error("Claim pack export failed:", error);
      onNotify("Gagal membuat PDF Warranty Claim Pack.", true);
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <button
      className="button button-secondary"
      type="button"
      onClick={() => void handleExport()}
      disabled={isGenerating}
    >
      {isGenerating ? <Loader2 size={14} className="spin" /> : <FileDown size={14} />}
      <span>{isGenerating ? "Menyusun PDF..." : "Ekspor PDF Claim Pack"}</span>
    </button>
  );
}
