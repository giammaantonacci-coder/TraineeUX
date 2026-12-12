import { ImageResponse } from "next/og";
import { getModule } from "@/content";
import { certificatoPubblico } from "@/lib/ritorno";
import { levelMeta } from "@/lib/progression";

/**
 * L'anteprima che LinkedIn mostra quando si condivide il certificato.
 * Senza, il post avrebbe solo il titolo della pagina su un riquadro grigio.
 */

export const alt = "Certificato TraineeUX";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Immagine({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await certificatoPubblico(id);
  const mod = c ? getModule(c.moduleId) : undefined;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "linear-gradient(135deg, #0f1117 0%, #1b1e28 60%, #2a2440 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 999,
              background: "radial-gradient(circle at 40% 34%, #a6efcc, #87d6ac 60%, #5b9f78)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
            }}
          >
            <div style={{ width: 10, height: 10, borderRadius: 999, background: "#0f1117" }} />
            <div style={{ width: 10, height: 10, borderRadius: 999, background: "#0f1117" }} />
          </div>
          <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: 4, color: "#9aa1ad" }}>
            TRAINEEUX · CERTIFICATO
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 34, color: "#c9ced6" }}>
            {`${c?.nome ?? "Designer"} ha superato`}
          </div>
          <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.1, marginTop: 12 }}>
            {mod?.title ?? "un modulo di TraineeUX"}
          </div>
        </div>
        <div style={{ display: "flex", gap: 16, fontSize: 28 }}>
          <div
            style={{
              display: "flex",
              background: "#9fe7c7",
              color: "#0f1117",
              borderRadius: 999,
              padding: "10px 24px",
              fontWeight: 700,
            }}
          >
            {mod ? `Livello ${levelMeta(mod.level).name}` : "TraineeUX"}
          </div>
          <div style={{ display: "flex", color: "#9aa1ad", padding: "10px 0" }}>
            Almeno il 70% in ogni esercizio
          </div>
        </div>
      </div>
    ),
    size,
  );
}
