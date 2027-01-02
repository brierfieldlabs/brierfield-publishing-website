import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";

const root = new URL("./", import.meta.url);
const src = new URL("./src/", root);
const out = new URL("./dist/", root);

const site = JSON.parse(await readFile(new URL("site.json", src), "utf8"));
const books = JSON.parse(await readFile(new URL("books.json", src), "utf8"));
const layout = await readFile(new URL("layout.html", src), "utf8");

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function bookCard(book, compact = false) {
  const coverClass = compact ? "cover-art cover-art-small" : "cover-art";
  const cover = book.image
    ? '<div class="' + coverClass + '"><img src="' + esc(book.image) + '" alt="Cover of ' + esc(book.title) + '" loading="lazy"></div>'
    : '<div class="' + coverClass + ' cover-placeholder" aria-label="' + esc(book.title) + ' cover not currently shown"><span>Cover to come</span></div>';
  const description = compact ? "" : '<p class="book-description">' + esc(book.description) + '</p>';
  const preorderLink = book.preorderUrl ? '<a class="text-link preorder-link" href="' + esc(book.preorderUrl) + '" target="_blank" rel="noopener noreferrer">Pre-order Kindle edition on Amazon UK · £2.99 <span aria-hidden="true">→</span></a>' : "";
  return '<article class="book-card' + (compact ? ' book-card-compact' : '') + '"' + (compact ? '' : ' id="' + esc(book.slug) + '" tabindex="-1"') + '>' +
    cover +
    '<div class="book-copy">' +
    '<p class="book-category">' + esc(book.category) + '</p>' +
    '<h3>' + (compact ? '<a href="books.html#' + esc(book.slug) + '">' + esc(book.title) + '</a>' : esc(book.title)) + '</h3>' +
    '<p class="book-meta">' + esc(book.author) + ' · ' + esc(book.meta) + '</p>' +
    description + preorderLink +
    '</div></article>';
}

function releaseCard(book, onCatalogue = false) {
  const cover = book.image
    ? '<div class="cover-art"><img src="' + esc(book.image) + '" alt="Cover of ' + esc(book.title) + '" loading="lazy"></div>'
    : '<div class="cover-art cover-placeholder" aria-label="' + esc(book.title) + ' cover not currently shown"><span>Cover to come</span></div>';
  const productUrl = book.productUrl || book.amazonUrl || "";
  const retailer = book.productRetailer || (book.amazonUrl ? "Amazon UK" : "");
  const productLink = productUrl
    ? '<a class="text-link release-link" href="' + esc(productUrl) + '" target="_blank" rel="noopener noreferrer">View on ' + esc(retailer || "retailer") + ' <span aria-hidden="true">→</span></a>'
    : "";
  const kindleLink = book.kindleUrl
    ? '<br><a class="text-link release-link" href="' + esc(book.kindleUrl) + '" target="_blank" rel="noopener noreferrer">View on Amazon UK (Kindle eBook) <span aria-hidden="true">→</span></a>'
    : "";
  return '<article class="book-card book-card-release"' + (onCatalogue ? ' id="' + esc(book.slug) + '" tabindex="-1"' : '') + '>' +
    cover +
    '<div class="book-copy">' +
    '<p class="book-category">' + esc(book.category) + '</p>' +
    '<h3>' + (onCatalogue ? esc(book.title) : '<a href="books.html#' + esc(book.slug) + '">' + esc(book.title) + '</a>') + '</h3>' +
    '<p class="book-meta">' + esc(book.author) + ' · Released ' + esc(book.releaseDateDisplay) + '</p>' +
    '<p class="book-description">' + esc(book.description) + '</p>' +
    productLink + kindleLink +
    '</div></article>';
}

const featuredSlugs = [
  "the-parish-council-has-questions",
  "remember-when-the-1970s",
  "the-windermere-fellowship"
];

const featured = featuredSlugs
  .map(slug => books.find(book => book.slug === slug))
  .filter(book => book && !book.releaseDate);
const available = books.filter(book => book.releaseDate && book.amazonUrl)
  .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate) || a.slug.localeCompare(b.slug));
const recentReleases = available.slice(0, 3);
const featuredHtml = featured.map(book => bookCard(book, true)).join("\n");
const recentReleasesHtml = recentReleases.map(book => releaseCard(book)).join("\n");
const catalogueGroups = {
  FICTION: ["Mystery", "Horror", "Fiction"],
  CHILDREN: ["Children’s"],
  PUZZLES: ["Wordsearches", "Puzzles"],
  COLOURING: ["Colouring books"],
  WELLBEING: ["Wellbeing", "Journals"]
};
const catalogueBooks = [...available, ...books.filter(book => !book.releaseDate)];
const catalogueHtml = Object.fromEntries(Object.entries(catalogueGroups).map(([group, categories]) => [
  group,
  catalogueBooks.filter(book => categories.includes(book.category))
    .map(book => book.releaseDate ? releaseCard(book, true) : bookCard(book, false)).join("\n")
]));
for (const book of catalogueBooks) {
  if (!Object.values(catalogueGroups).some(categories => categories.includes(book.category))) {
    throw new Error("Unclassified catalogue book: " + book.slug);
  }
}

await rm(out, { recursive: true, force: true });
await mkdir(new URL("./assets/", out), { recursive: true });
await cp(new URL("./assets/", root), new URL("./assets/", out), { recursive: true });
await cp(new URL("styles.css", src), new URL("./assets/styles.css", out));
await cp(new URL("site.js", src), new URL("./assets/site.js", out));

for (const page of site.pages) {
  let content = await readFile(new URL("pages/" + page.content, src), "utf8");
  content = content
    .replaceAll("{{FEATURED_BOOKS}}", featuredHtml)
    .replaceAll("{{RECENT_RELEASES}}", recentReleasesHtml);
  for (const [group, cards] of Object.entries(catalogueHtml)) {
    content = content.replaceAll("{{CATALOGUE_" + group + "}}", cards);
  }

  const canonicalPath = page.file === "index.html" ? "" : page.file;
  const canonical = site.domain + "/" + canonicalPath;
  const robots = page.file === "404.html" ? "noindex,follow" : "index,follow";
  const socialImage = site.domain + "/" + site.socialImage;
  const activeAttr = name => page.active === name ? 'aria-current="page"' : "";
  const structuredData = page.file === "index.html"
    ? '  <script type="application/ld+json">\n' + JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Organization",
        "@id": site.domain + "/#organization",
        name: site.name,
        url: site.domain + "/",
        logo: socialImage,
        email: site.email,
        description: page.description,
        slogan: site.slogan
      }, null, 2) + '\n  </script>'
    : "";

  const html = layout
    .replaceAll("{{TITLE}}", esc(page.title))
    .replaceAll("{{DESCRIPTION}}", esc(page.description))
    .replaceAll("{{ROBOTS}}", robots)
    .replaceAll("{{CANONICAL}}", canonical)
    .replaceAll("{{SOCIAL_IMAGE}}", socialImage)
    .replaceAll("{{STRUCTURED_DATA}}", structuredData)
    .replaceAll("{{NAV_HOME}}", activeAttr("home"))
    .replaceAll("{{NAV_BOOKS}}", activeAttr("books"))
    .replaceAll("{{NAV_AUTHORS}}", activeAttr("authors"))
    .replaceAll("{{NAV_ABOUT}}", activeAttr("about"))
    .replaceAll("{{NAV_SERVICES}}", activeAttr("services"))
    .replaceAll("{{NAV_CONTACT}}", activeAttr("contact"))
    .replaceAll("{{CONTENT}}", content);

  await writeFile(new URL(page.file, out), html);
}

const sitemapFiles = site.pages
  .map(page => page.file)
  .filter(file => file !== "404.html");
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  sitemapFiles.map(file => '  <url><loc>' + site.domain + '/' + (file === "index.html" ? "" : file) + '</loc></url>').join("\n") +
  '\n</urlset>\n';

await writeFile(new URL("./sitemap.xml", out), sitemap);
await writeFile(new URL("./robots.txt", out), "User-agent: *\nAllow: /\nSitemap: " + site.domain + "/sitemap.xml\n");
await writeFile(new URL("./.nojekyll", out), "");
console.log("Built " + site.pages.length + " HTML pages into dist/");
