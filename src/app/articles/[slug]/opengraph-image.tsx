import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { getArticleBySlug } from "@/lib/content";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "SwissCapital.news article";

export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) notFound();

  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: 72, background: "#f8f8f5", color: "#141414" }}>
        <div style={{ display: "flex", fontSize: 28 }}>SwissCapital.news</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 22, color: "#595959", marginBottom: 24 }}>{article.topic}</div>
          <div style={{ fontSize: 54, lineHeight: 1.15 }}>{article.title}</div>
        </div>
        <div style={{ fontSize: 20, color: "#595959" }}>Intelligence on capital, technology, and global systems.</div>
      </div>
    ),
    size,
  );
}
