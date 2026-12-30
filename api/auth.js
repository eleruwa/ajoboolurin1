const crypto = require("node:crypto");

const CALLBACK_URL = "https://www.eleruwa.com.ng/api/callback";
const COOKIE_NAME = "palace_oauth_state";

function send(res, status, body, headers = {}) {
  res.statusCode = status;
  for (const [key, value] of Object.entries(headers)) res.setHeader(key, value);
  res.end(body);
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return send(res, 405, "Method not allowed");
  }

  const clientId = process.env.OAUTH_GITHUB_CLIENT_ID;
  if (!clientId || !process.env.OAUTH_GITHUB_CLIENT_SECRET) {
    return send(res, 503, "Palace Editorial Desk authentication is not configured.");
  }

  const state = crypto.randomBytes(32).toString("hex");
  const authorize = new URL("https://github.com/login/oauth/authorize");
  authorize.searchParams.set("client_id", clientId);
  authorize.searchParams.set("redirect_uri", CALLBACK_URL);
  authorize.searchParams.set("scope", "public_repo");
  authorize.searchParams.set("state", state);

  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=${state}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600`
  );
  res.statusCode = 302;
  res.setHeader("Location", authorize.toString());
  return res.end();
};
