# Brierfield Publishing website

Public website for Brierfield Publishing.

## Status

The production site is live at:

https://brierfieldpublishing.co.uk/

A protected staging copy is available at:

https://brierfieldpublishing.co.uk/staging/

The staging copy is built from the `staging` branch, displays a visible test-site banner, is marked `noindex,nofollow`, has a blocking staging `robots.txt`, and does not publish a staging sitemap.

Production search metadata includes canonical URLs, explicit `index,follow`, XML sitemap discovery, Open Graph/Twitter metadata and Organization JSON-LD on the home page. `npm run check` validates those search-facing artifacts.

## Stack

- Static HTML, CSS and lightweight JavaScript
- Node.js 24 build step
- No front-end framework and no runtime server
- GitHub Pages deployment
- CI on standard GitHub-hosted Ubuntu runners

## Development

Node.js 24 is the supported build version.

Build with:

`npm run build`

Validate with:

`npm run check`

The normal build writes the deployable website to `dist/`.

## Deployment

- `main` is the production source.
- `staging` is the test source.
- Pushes to either branch are validated on standard GitHub-hosted Ubuntu runners.
- GitHub Pages deploys one combined artifact containing production at the domain root and staging under `/staging/`.
- Packaging and deployment run in separate jobs. The upload is named per run attempt and deployment checks its exact artifact ID with a bounded retry before invoking Pages. If deployment fails, rerun only the failed deploy job while the artifact is retained; this reuses the upload rather than creating a duplicate. If the artifact has expired, rerun all jobs. This mitigates the upstream [artifact visibility race](https://github.com/actions/deploy-pages/issues/451).
- **Mandatory release gate:** every change MUST be reviewed on `staging` first. Promotion to `main` requires an explicit instruction to publish/promote the reviewed change. See [`RULEBOOK.md`](RULEBOOK.md).

## Rules

The mandatory website operating rules are documented in [`RULEBOOK.md`](RULEBOOK.md). The production release gate is non-optional.

- Git editing uses the Brierfield workbench; automated builds and CI use standard GitHub-hosted runners rather than personal laptops.
- Genuine Brierfield artwork is used where an approved/current asset exists.
- A text treatment is used when there is no authoritative cover image rather than inventing artwork.
- The production domain is managed through GitHub Pages and IONOS DNS.
- The website does not use release/version numbers in its public presentation or routine commit messages.

## Catalogue announcement policy

List only titles cleared for public mention. Keep withdrawn or independently published titles out of the public catalogue, homepage features and author page. The catalogue groups books by reader interest and distinguishes availability on each book card. The homepage retains separate published and forthcoming selections. Only the first Nether Fell mystery is named; later manuscripts remain private. Colouring books are described as a category, without title announcements or dates. No speculative release dates or series lengths. Do not infer or announce a release order for authors whose first book has not been selected. Changes to pen-name attribution or availability require author confirmation. The website catalogue is maintained directly in src/books.json.
