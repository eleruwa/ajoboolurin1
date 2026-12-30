# Palace Editorial Desk

The admin application is Decap CMS, served at `/admin/`.

## Editorial workflow
- Staff sign in through the configured GitHub-backed CMS identity.
- Create or edit a publication in **Publications & Palace Communications**.
- Use **Save** for a draft and **Editorial Workflow** to submit work for review.
- A designated Palace editor reviews and approves the change before it is merged to the production branch.
- Do not merge an article to `main` until its text, names, dates, image credits and publication authority have been checked.

## Media library
Use **Palace Media Library** to upload and catalogue image, video, audio and document assets. Uploaded files are stored under `assets/images/uploads`; catalogue records are stored under `content/media`.

## Access and security
The CMS uses GitHub authentication and the repository's configured permissions. Only Palace staff who have been granted the appropriate GitHub repository access should be able to sign in and make changes. Repository access and branch protection must be administered in GitHub; this CMS configuration does not create separate Palace user accounts or role permissions.

## Public-site integration
Publication records are maintained in `content/publications.json`, which is read by the public News & Events page. The media library stores reusable catalogue records and uploaded assets; it does not automatically publish a gallery page.
