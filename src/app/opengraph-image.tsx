import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Because: remember what you did and why it mattered, even without numbers";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const font = (weight: 700 | 900) => readFile(join(process.cwd(), `src/assets/inter-${weight}.woff`));

export default async function OgImage() {
  const [bold, black] = await Promise.all([font(700), font(900)]);
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#EEE7FF", padding: 72, color: "#22104A", fontFamily: "Inter", fontWeight: 700 }}>
      <div style={{ fontSize: 56, fontWeight: 900, letterSpacing: -2, color: "#4B2A9C" }}>BECAUSE</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>Remember what you did and why it mattered, even without numbers.</div>
        <div style={{ display: "flex", alignSelf: "flex-start", background: "#C7B5FF", borderRadius: 999, padding: "16px 32px", fontSize: 34, fontWeight: 700 }}>Because I rebuilt the form, sales launched early.</div>
      </div>
      <div style={{ fontSize: 28, color: "#4B2A9C" }}>Private to you. We never share it with your employer.</div>
    </div>,
    { ...size, fonts: [{ name: "Inter", data: bold, weight: 700 }, { name: "Inter", data: black, weight: 900 }] },
  );
}
