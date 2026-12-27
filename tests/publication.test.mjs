import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";

const baseUrl = process.env.PUBLICATION_TEST_BASE_URL || "http://127.0.0.1:3000";
const contentDir = "src/content/articles";
const files = (await readdir(contentDir)).filter((file) => file.endsWith(".json"));
const articles = await Promise.all(
  files.map(async (file) => JSON.parse(await readFile(`${contentDir}/${file}`, "utf8"))),
);
const featured = JSON.parse(await readFile("src/content/featured-article.json", "utf8"));
if (!articles.some((article) => article.slug === featured.slug)) articles.push(featured);
const bySlug = new Map(articles.map((article) => [article.slug, article]));

async function get(path) {
  const response = await fetch(`${baseUrl}${path}`);
  assert.equal(response.status, 200, `${path} must return HTTP 200`);
  return response;
}

function articleSlugs(html) {
  return Array.from(
    html.matchAll(/<article\b[^>]*>[\s\S]*?<a\b[^>]*href="\/articles\/([^"]+)"[^>]*>[\s\S]*?<\/article>/g),
    (match) => match[1],
  );
}

function meta(html, attribute, name) {
  const tag = Array.from(html.matchAll(/<meta\b[^>]*>/g), (match) => match[0])
    .find((value) => value.includes(`${attribute}="${name}"`));
  return tag?.match(/content="([^"]+)"/)?.[1];
}

test("latest research shows the newest three non-featured articles without duplicates", async () => {
  const html = await (await get("/")).text();
  const start = html.indexOf(">Latest Research</h2>");
  assert.notEqual(start, -1);
  const end = html.indexOf("</section>", start);
  assert.notEqual(end, -1);
  const displayed = articleSlugs(html.slice(start, end));
  const candidates = articles.filter((article) => article.slug !== featured.slug);
  assert.equal(displayed.length, Math.min(3, candidates.length));
  assert.equal(new Set(displayed).size, displayed.length);
  for (const slug of displayed) assert.ok(candidates.some((article) => article.slug === slug), slug);
  const remaining = candidates.filter((article) => !displayed.includes(article.slug));
  for (const slug of displayed) {
    for (const article of remaining) {
      assert.ok(Date.parse(bySlug.get(slug).publishedAt) >= Date.parse(article.publishedAt));
    }
  }
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
  assert.ok(main);
  const homepageSlugs = articleSlugs(main);
  assert.equal(new Set(homepageSlugs).size, homepageSlugs.length);
});

test("archive contains every article once in descending publication-date order", async () => {
  const html = await (await get("/archive")).text();
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
  assert.ok(main);
  const slugs = articleSlugs(main);
  assert.equal(bySlug.size, articles.length, "article slugs must be unique");
  assert.equal(slugs.length, articles.length);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const slug of slugs) assert.ok(bySlug.has(slug), slug);
  for (let index = 1; index < slugs.length; index += 1) {
    assert.ok(Date.parse(bySlug.get(slugs[index - 1]).publishedAt) >= Date.parse(bySlug.get(slugs[index]).publishedAt));
  }
});

test("sitemap lists canonical article and site URLs without duplicates", async () => {
  const xml = await (await get("/sitemap.xml")).text();
  const urls = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]);
  const expected = [
    "https://swisscapital.news",
    "https://swisscapital.news/about",
    "https://swisscapital.news/archive",
    "https://swisscapital.news/newsletter",
    ...articles.map((article) => `https://swisscapital.news/articles/${article.slug}`),
  ];
  assert.equal(new Set(urls).size, urls.length);
  assert.deepEqual(urls.sort(), expected.sort());
});

test("homepage and archive expose canonical URLs and usable social images", async () => {
  for (const path of ["/", "/archive"]) {
    const html = await (await get(path)).text();
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    assert.equal(canonical, `https://swisscapital.news${path === "/" ? "" : path}`);
    const image = meta(html, "property", "og:image");
    const twitterImage = meta(html, "name", "twitter:image");
    assert.ok(image?.startsWith("https://swisscapital.news/opengraph-image"));
    assert.ok(twitterImage?.startsWith("https://swisscapital.news/opengraph-image"));
    const response = await get(new URL(image).pathname);
    assert.match(response.headers.get("content-type"), /^image\/png/);
    const png = Buffer.from(await response.arrayBuffer());
    assert.equal(png.readUInt32BE(0), 0x89504e47);
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 630);
  }
});
