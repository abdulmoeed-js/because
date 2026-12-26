import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Three dots, the maths sign for "therefore". Same shape as icon.svg. */
const DOTS = [[32, 20], [18, 43], [46, 43]];
const R = 8.5;
const px = (n: number) => (n * size.width) / 64;

export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#C7B5FF" }}>
      {DOTS.map(([x, y]) => (
        <div key={`${x}-${y}`} style={{ position: "absolute", left: px(x - R), top: px(y - R), width: px(R * 2), height: px(R * 2), borderRadius: 999, background: "#22104A" }} />
      ))}
    </div>,
    size,
  );
}
