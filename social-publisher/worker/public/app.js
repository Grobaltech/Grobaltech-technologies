const $ = (id) => document.getElementById(id);
const publicView = $("public-view");
const accountView = $("account-view");
const adminPanel = $("admin-panel");
const customerPanel = $("customer-panel");

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    ...options,
    headers: { "content-type": "application/json", ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "The request could not be completed.");
  return data;
}

function showPublic(tab = "apply") {
  publicView.hidden = false;
  accountView.hidden = true;
  $("apply-panel").hidden = tab !== "apply";
  $("login-panel").hidden = tab !== "login";
  $("tab-apply").classList.toggle("active", tab === "apply");
  $("tab-login").classList.toggle("active", tab === "login");
  $("tab-apply").setAttribute("aria-selected", String(tab === "apply"));
  $("tab-login").setAttribute("aria-selected", String(tab === "login"));
}

function showAccount(identity) {
  publicView.hidden = true;
  accountView.hidden = false;
  const roles = identity.platform_roles || [];
  const isPlatformAdmin = roles.includes("super_admin") || roles.includes("support_admin");
  const isBillingAdmin = roles.includes("billing_admin");
  $("account-heading").textContent = "Welcome, " + (identity.user?.full_name || "account holder");
  $("account-subtitle").textContent = identity.user?.email || "";
  adminPanel.hidden = !isPlatformAdmin;
  customerPanel.hidden = isPlatformAdmin;
  if (isPlatformAdmin) loadApplications().catch(showQueueError);
  if (isBillingAdmin && !isPlatformAdmin) {
    $("customer-panel").querySelector("h2").textContent = "Billing workspace is being prepared";
    $("customer-panel").querySelector(".muted").textContent = "Your billing administrator access is recognised. Subscription and payment management screens are part of the next administration phase.";
    $("customer-panel").querySelector(".notice").hidden = true;
  }
}

function showQueueError(error) {
  $("application-queue").textContent = error.message;
}

async function loadApplications() {
  const status = $("application-status").value;
  const items = await api("/api/saas/admin/applications?status=" + encodeURIComponent(status));
  const queue = $("application-queue");
  queue.replaceChildren();
  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "No applications in this queue.";
    queue.append(empty);
    return;
  }
  for (const item of items) {
    const card = document.createElement("article");
    card.className = "application-card";
    const head = document.createElement("div");
    head.className = "application-head";
    const title = document.createElement("div");
    const name = document.createElement("h3");
    name.textContent = item.business_name || item.applicant_name;
    const applicant = document.createElement("p");
    applicant.className = "muted compact";
    applicant.textContent = item.applicant_name + " · " + item.email;
    title.append(name, applicant);
    const badge = document.createElement("span");
    badge.className = "status";
    badge.textContent = item.status.replaceAll("_", " ");
    head.append(title, badge);
    const details = document.createElement("dl");
    details.className = "application-details";
    for (const [label, value] of [
      ["Phone", item.phone], ["Country", item.country], ["Website", item.website_url],
      ["Intended use", item.intended_use], ["Submitted", new Date(item.created_at).toLocaleString()]
    ]) {
      if (!value) continue;
      const term = document.createElement("dt"); term.textContent = label;
      const desc = document.createElement("dd");
      if (label === "Website") {
        const link = document.createElement("a");
        link.href = value; link.target = "_blank"; link.rel = "noopener noreferrer";
        link.textContent = value; desc.append(link);
      } else desc.textContent = value;
      details.append(term, desc);
    }
    const notesLabel = document.createElement("label");
    notesLabel.textContent = "Internal review note";
    const notes = document.createElement("textarea");
    notes.rows = 2; notes.maxLength = 4000; notes.placeholder = "Optional note for the review record";
    notes.value = item.review_notes || "";
    const actions = document.createElement("div");
    actions.className = "review-actions";
    for (const [nextStatus, caption] of [
      ["under_review", "Mark under review"],
      ["more_information", "Request information"],
      ["rejected", "Reject"]
    ]) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = nextStatus === "rejected" ? "quiet danger" : "secondary small";
      button.textContent = caption;
      button.addEventListener("click", async () => {
        if (nextStatus === "rejected" && !window.confirm("Reject this customer application?")) return;
        button.disabled = true;
        try {
          await api("/api/saas/admin/applications/" + encodeURIComponent(item.id) + "/review", {
            method: "POST",
            body: JSON.stringify({ status: nextStatus, review_notes: notes.value })
          });
          await loadApplications();
        } catch (error) {
          window.alert(error.message);
          button.disabled = false;
        }
      });
      actions.append(button);
    }
    card.append(head, details, notesLabel, notes, actions);
    queue.append(card);
  }
}

$("tab-apply").addEventListener("click", () => showPublic("apply"));
$("tab-login").addEventListener("click", () => showPublic("login"));
$("application-status").addEventListener("change", () => loadApplications().catch(showQueueError));

$("application-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("submit-application");
  const feedback = $("application-feedback");
  feedback.className = "feedback";
  feedback.textContent = "";
  button.disabled = true;
  button.textContent = "Submitting…";
  const value = (id) => $(id).value.trim();
  try {
    await api("/api/saas/applications", {
      method: "POST",
      body: JSON.stringify({
        applicant_name: value("applicant-name"),
        business_name: value("business-name"),
        email: value("application-email"),
        phone: value("phone"),
        country: value("country"),
        website_url: value("website"),
        intended_use: value("intended-use")
      })
    });
    $("application-form").reset();
    feedback.className = "feedback success";
    feedback.textContent = "Your application has been received. Grobaltech will review it and contact you using the email provided.";
  } catch (error) {
    feedback.className = "feedback error";
    feedback.textContent = error.message;
  } finally {
    button.disabled = false;
    button.textContent = "Submit application";
  }
});

$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("login-submit");
  $("login-feedback").textContent = "";
  button.disabled = true;
  button.textContent = "Signing in…";
  try {
    await api("/api/saas/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: $("login-email").value.trim(), password: $("login-password").value })
    });
    $("login-password").value = "";
    const identity = await api("/api/saas/auth/me");
    showAccount(identity);
  } catch (error) {
    $("login-feedback").textContent = error.message;
  } finally {
    button.disabled = false;
    button.textContent = "Sign in securely";
  }
});

$("logout").addEventListener("click", async () => {
  try { await api("/api/saas/auth/logout", { method: "POST", body: "{}" }); }
  finally { showPublic("login"); }
});

(async () => {
  try {
    const identity = await api("/api/saas/auth/me");
    showAccount(identity);
  } catch {
    showPublic("apply");
  }
})();