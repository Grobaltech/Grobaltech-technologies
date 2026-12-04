const $ = (id) => document.getElementById(id);
const loginView = $("login-view");
const appView = $("app-view");

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    headers: { "content-type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}

function statusLabel(status) {
  return status.replaceAll("_", " ");
}

async function loadConnections() {
  const items = await api("/api/connections");
  $("connections").innerHTML = "";
  $("page").innerHTML = '<option value="">Choose a Facebook Page</option>';
  if (!items.length) {
    $("connections").innerHTML = '<p class="muted">No Facebook Pages connected yet.</p>';
    return;
  }
  for (const item of items) {
    const row = document.createElement("div");
    row.className = "connection";
    const title = document.createElement("strong");
    title.textContent = item.account_name;
    const sub = document.createElement("span");
    sub.textContent = "Facebook Page · Connected";
    row.append(title, sub);
    $("connections").append(row);
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = item.account_name;
    $("page").append(option);
  }
}

async function loadPosts() {
  const items = await api("/api/posts");
  $("posts").innerHTML = "";
  if (!items.length) {
    $("posts").innerHTML = '<p class="muted">Your drafts and published posts will appear here.</p>';
    return;
  }
  for (const post of items) {
    const card = document.createElement("article");
    card.className = "post";
    const head = document.createElement("div");
    head.className = "post-head";
    const page = document.createElement("strong");
    page.textContent = post.account_name;
    const status = document.createElement("span");
    status.className = "status status-" + post.status;
    status.textContent = statusLabel(post.status);
    head.append(page, status);
    const message = document.createElement("p");
    message.textContent = post.message;
    const date = document.createElement("small");
    date.textContent = new Date(post.created_at).toLocaleString();
    card.append(head, message, date);
    if (post.media_url) {
      const media = document.createElement("a");
      media.href = post.media_url;
      media.target = "_blank";
      media.rel = "noopener noreferrer";
      media.textContent = "View attached image";
      card.append(media);
    }
    if (post.status === "draft") {
      const publish = document.createElement("button");
      publish.className = "publish-button";
      publish.textContent = "Review & publish";
      publish.addEventListener("click", async () => {
        const confirmed = window.confirm("Publish this post to " + post.account_name + " now? This action will make it visible to the public.");
        if (!confirmed) return;
        publish.disabled = true;
        publish.textContent = "Publishing…";
        try {
          await api("/api/posts/" + encodeURIComponent(post.id) + "/publish", { method: "POST", body: "{}" });
          await refreshAll();
        } catch (error) {
          window.alert(error.message);
          publish.disabled = false;
          publish.textContent = "Review & publish";
        }
      });
      card.append(publish);
    }
    if (post.error_message) {
      const error = document.createElement("p");
      error.className = "error";
      error.textContent = post.error_message;
      card.append(error);
    }
    $("posts").append(card);
  }
}

async function loadAudit() {
  const items = await api("/api/audit");
  $("audit").innerHTML = "";
  if (!items.length) {
    $("audit").innerHTML = '<p class="muted">No activity recorded yet.</p>';
    return;
  }
  for (const item of items.slice(0, 8)) {
    const line = document.createElement("div");
    line.className = "audit-line";
    const action = document.createElement("span");
    action.textContent = statusLabel(item.action);
    const time = document.createElement("small");
    time.textContent = new Date(item.created_at).toLocaleString();
    line.append(action, time);
    $("audit").append(line);
  }
}

async function refreshAll() {
  await Promise.all([loadConnections(), loadPosts(), loadAudit()]);
}

async function showApp() {
  loginView.hidden = true;
  appView.hidden = false;
  await refreshAll();
}

$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  $("login-error").textContent = "";
  try {
    await api("/api/auth/login", { method: "POST", body: JSON.stringify({ password: $("password").value }) });
    $("password").value = "";
    await showApp();
  } catch (error) { $("login-error").textContent = error.message; }
});

$("logout").addEventListener("click", async () => {
  await api("/api/auth/logout", { method: "POST", body: "{}" });
  appView.hidden = true;
  loginView.hidden = false;
});

$("connect-facebook").addEventListener("click", () => {
  window.location.href = "/api/auth/meta/start";
});

$("post-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  $("compose-error").textContent = "";
  try {
    await api("/api/posts", {
      method: "POST",
      body: JSON.stringify({
        connection_id: $("page").value,
        message: $("message").value,
        media_url: $("media").value
      })
    });
    $("message").value = "";
    $("media").value = "";
    await loadPosts();
  } catch (error) { $("compose-error").textContent = error.message; }
});

$("refresh").addEventListener("click", () => refreshAll().catch(error => window.alert(error.message)));

(async () => {
  try {
    await api("/api/connections");
    await showApp();
  } catch {
    loginView.hidden = false;
    appView.hidden = true;
  }
})();