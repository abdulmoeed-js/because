import { ImageResponse } from "next/og";

export const alt = "Because: proof of your work, even when your job doesn't have numbers";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#EEE7FF", padding: 72, color: "#22104A" }}>
      <div style={{ fontSize: 56, fontWeight: 900, letterSpacing: -2, color: "#4B2A9C" }}>BECAUSE</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>Proof of your work, even when your job doesn&apos;t have numbers.</div>
        <div style={{ display: "flex", alignSelf: "flex-start", background: "#C7B5FF", borderRadius: 999, padding: "16px 32px", fontSize: 34, fontWeight: 700 }}>Because I rebuilt the form, sales launched early.</div>
      </div>
      <div style={{ fontSize: 28, color: "#4B2A9C" }}>Private to you. We never share it with your employer.</div>
    </div>,
    size,
  );
}
