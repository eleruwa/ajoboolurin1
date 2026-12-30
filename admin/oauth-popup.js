(function () {
  "use strict";
  var node = document.getElementById("oauth-result");
  if (!node || !window.opener) return;

  var payload;
  try {
    payload = JSON.parse(node.getAttribute("data-payload") || "{}");
  } catch (_) {
    return;
  }

  var target = "https://www.eleruwa.com.ng";
  var failed = !payload.token || payload.provider !== "github";
  var message = failed
    ? "authorization:github:error:" + JSON.stringify(payload)
    : "authorization:github:success:" + JSON.stringify(payload);
  var completed = false;

  function finish(event) {
    if (completed || event.origin !== target || !window.opener) return;
    completed = true;
    window.opener.postMessage(message, target);
    window.removeEventListener("message", finish, false);
    window.close();
  }

  window.addEventListener("message", finish, false);
  window.opener.postMessage("authorizing:github", target);

  window.setTimeout(function () {
    if (completed || !window.opener) return;
    completed = true;
    window.opener.postMessage(message, target);
    window.close();
  }, 1500);
})();
