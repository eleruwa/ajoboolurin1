# Palace of the Eleruwa of Eruwaland (`www.eleruwa.com.ng`)

Official digital portal for **His Royal Majesty, Oba Samuel Adebayo Adegbola (Ajobo Olurin I)**, the Eleruwa of Eruwaland, and the Eleruwa-in-Council, Ibarapa East Local Government Area, Oyo State, Nigeria.

## Repository Structure
- `index.html` — Official Royal Home Portal
- `about-the-oba.html` — Royal Biography & Stewardship Pillars of HRM Oba Samuel Adebayo Adegbola
- `eruwa-history.html` — Origins, Hill Fortresses & Cultural Heritage of Eruwa
- `palace-council.html` — Eleruwa-in-Council, Kingmakers (Afobaje), Baales & Protocol
- `community.html` — Quarters, Education, Agro-Economy & Global Diaspora Network
- `news-events.html` — Royal Proclamations, Dispatches & Annual Festival Calendar
- `contact.html` — Palace Secretariat Directory & Royal Audience Request Form
- `send-audience.php` — Server-side PHP handler with `AFIN-YYYY-XXXXX` registry tracking
- `assets/css/style.css` — Royal Imperial Navy (`#0B1B3D`) & Burnished Gold (`#C5A059`) stylesheet
- `assets/js/main.js` — Navigation toggle, sticky header, and AJAX form submission handler
- `assets/svg/eleruwa-crest.svg` — Official vector crest of Afin Eleruwa
- `assets/images/` — Place `oba-samuel-adegbola-portrait.jpg` here
- `.htaccess` — HTTPS enforcement, caching, GZIP & security headers for TrueHost cPanel
- `.github/workflows/deploy-truehost.yml` — Automated FTPS deployment to TrueHost `public_html`

## Truehost cPanel Git Deployment

This repository is a plain static HTML site with a PHP form handler; it does not currently contain a Next.js application or require a Node.js build. The `Build static site for cPanel deployment` workflow assembles the deployable files in `out/` on pushes to `main`, validates the required document-root files, and commits the generated output back to `main`. The cPanel Git deployment task in `.cpanel.yml` copies that output to `/home/dsnuegks/public_html/`.

The cPanel task copies `out/.` rather than `out/*` so hidden files such as `.htaccess` are included. Configure the cPanel Git Version Control deployment target to the repository's `main` branch and enable deployment after the workflow has completed. The existing Truehost FTPS workflow remains available as a separate deployment path.
