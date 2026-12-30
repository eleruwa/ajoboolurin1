# Palace Editorial Desk — GitHub App authentication

The Editorial Desk uses a small Vercel serverless OAuth handler. It does not store GitHub access tokens on the server; the callback verifies the account and repository access before returning the token to Decap CMS over its popup handshake.

## 1. Create a GitHub App

While signed in to the GitHub account that owns `eleruwa/ajoboolurin1`:

1. Open **GitHub → Settings → Developer settings → GitHub Apps → New GitHub App**.
2. Set the app name to **Eleruwa Palace Editorial Desk**.
3. Set Homepage URL to `https://www.eleruwa.com.ng`.
4. Set Callback URL to `https://www.eleruwa.com.ng/api/callback`.
5. Under **Repository permissions**, set:
   - Contents: **Read and write**
   - Pull requests: **Read and write**
   - Metadata: **Read-only** (required by GitHub)
6. Do not grant unrelated organisation, account, or repository permissions.
7. Save the app, generate a client secret, and keep the Client ID and Client Secret private.
8. Install the app on the owner account and choose **Only select repositories**; select only `ajoboolurin1`.

This repository selection limits the app installation to the Palace website repository. The OAuth handler also checks an explicit GitHub username allowlist and verifies that the signed-in user has repository write permission.

## 2. Configure Vercel environment variables

In the Vercel project **ajoboolurin1-pn58 → Settings → Environment Variables**, add:

| Name | Value | Environments |
| --- | --- | --- |
| `OAUTH_GITHUB_CLIENT_ID` | Client ID from the GitHub App | Production, Preview |
| `OAUTH_GITHUB_CLIENT_SECRET` | Generated client secret | Production, Preview |
| `GITHUB_ALLOWED_USERS` | `eleruwa` | Production, Preview |

Set the client secret's type to **Sensitive** or **Encrypted**. Never commit it to Git or send it in chat. The allowlist is comma-separated; add a staff member's exact GitHub username only after granting that account write access to this repository.

After adding or changing environment variables, trigger a fresh deployment so the serverless functions receive them.

## 3. Complete the live test

1. Open `https://www.eleruwa.com.ng/admin/`.
2. Sign in with an allowlisted GitHub account.
3. Confirm the CMS loads the Publications and Palace Media Library collections.
4. Create a test draft only; do not publish it until the Palace approves the editorial workflow test.
5. Confirm the draft creates the expected editorial branch/pull request and that the live website remains unchanged.

## Security notes

- The callback uses a short-lived, HttpOnly, Secure, SameSite=Lax state cookie to protect the OAuth exchange against CSRF.
- The callback is no-store and only sends the authentication response to the Palace site's exact origin.
- The callback fails closed if the username is not allowlisted or the account lacks write permission on the Palace repository.
- The GitHub App should remain installed on the single selected repository. Review app permissions and authorised editors periodically.
