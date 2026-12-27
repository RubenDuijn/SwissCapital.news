import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "SwissCapital.news";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: 72, background: "#f8f8f5", color: "#141414" }}>
        <div style={{ display: "flex", fontSize: 28 }}>SwissCapital.news</div>
        <div style={{ fontSize: 54, lineHeight: 1.15 }}>Intelligence on capital, technology, and global systems.</div>
        <div style={{ fontSize: 20, color: "#595959" }}>Independent structural analysis.</div>
      </div>
    ),
    size,
  );
}
