# Royal Palace of Eruwaland — Official Website

Official digital portal of **His Royal Majesty, Oba Samuel Adebayo Adegbola Ajobo Olurin I**, the Eleruwa of Eruwaland, and the Royal Palace at Afin Eleruwa, Eruwa, Ibarapa East LGA, Oyo State, Nigeria.

## Production and review workflow

- **Repository:** `eleruwa/ajoboolurin1`
- **Production branch:** `main`
- **Hosting:** Vercel, connected to the GitHub repository.
- **Review work:** use a separate branch and pull request; do not make unreviewed changes directly to `main`.
- **Preferred domain:** `https://www.eleruwa.com.ng/`

The redesign branch is for review only. Production remains unchanged until the Palace has reviewed and approved the pull request.

## Project structure

- Root-level HTML files are the published website pages.
- `assets/css/style.css` contains the shared design system and responsive styles.
- `assets/js/main.js` contains navigation, publication rendering and contact-form preparation.
- `assets/svg/eleruwa-crest.svg` is the scalable Palace crest.
- `content/publications.json` stores approved news, statements and announcements.
- `admin/` contains the Decap CMS editor configuration.
- `vercel.json` configures static hosting and security headers.

The `out/` directory is a legacy/export copy and is not the Vercel output directory. Edit the root-level source files and keep the published paths consistent.

## Newsroom and CMS

The newsroom reads the `items` array in `content/publications.json`. Unverified sample entries have been removed so that illustrative stories cannot be mistaken for actual Palace activities.

The Decap CMS is configured for an editorial workflow. Its GitHub OAuth provider must be configured separately before editors can sign in. Do not commit OAuth client secrets, access tokens or other credentials. CMS authentication and editor permissions must be tested before the editor is opened to Palace staff.

Only authorised Palace editors should publish material. Confirm names, dates, titles, quotations, historical claims, event programmes and photographs with the Palace before publication.

## Contact form

The current audience and correspondence form prepares a message in the visitor's email application addressed to `secretariat@eleruwa.com.ng`. It does not transmit the message automatically. A server-side form delivery service can be added after the Palace selects and configures an approved provider and credentials.

## Deployment

Vercel builds the static site from the connected GitHub repository. Review and test changes on a preview deployment first. Merge to `main` only after Palace approval and successful quality checks.
