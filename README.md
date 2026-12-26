# Palace of the Eleruwa of Eruwaland (`www.eleruwa.com.ng`)

Official digital portal for **His Royal Majesty, Oba Samuel Adebayo Adegbola (Ajobo Olurin I)**, the Eleruwa of Eruwaland, and the Eleruwa-in-Council, Ibarapa East Local Government Area, Oyo State, Nigeria.

## Hosting

- **GitHub** stores the source and runs the static-site validation workflow.
- **Vercel** builds and hosts the repository from the `main` branch.
- **Truehost** provides DNS for `eleruwa.com.ng` and `www.eleruwa.com.ng` only.

Import this repository into Vercel, connect `eleruwa.com.ng` and `www.eleruwa.com.ng`, and set `www.eleruwa.com.ng` as the preferred domain. In Truehost DNS, use the exact A/CNAME records displayed by Vercel and remove conflicting old hosting records.

## Contact form

The audience form prepares an email for `secretariat@eleruwa.com.ng` in the visitor's email application. It does not depend on PHP, cPanel, FTP, or a server-side mail service.

## Repository structure

- Static HTML pages are at the repository root.
- Styles and scripts are in `assets/`.
- `vercel.json` configures Vercel static hosting.
- `.github/workflows/deploy.yml` validates required pages and assets.
