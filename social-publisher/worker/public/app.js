const $ = (id) => document.getElementById(id);
const publicView = $("public-view");
const accountView = $("account-view");
const adminPanel = $("admin-panel");
const customerPanel = $("customer-panel");
const invitationToken = () => new URLSearchParams(window.location.hash.slice(1)).get("invite");
const billingPanel = $("billing-panel");
const plansPanel = $("plans-panel");
let currentIdentity = null;
let cachedPlans = [];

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
  $("invite-panel").hidden = tab !== "invite";
  $("tab-apply").classList.toggle("active", tab === "apply");
  $("tab-login").classList.toggle("active", tab === "login");
  $("tab-apply").setAttribute("aria-selected", String(tab === "apply"));
  $("tab-login").setAttribute("aria-selected", String(tab === "login"));
  $("tab-apply").hidden = tab === "invite";
  $("tab-login").hidden = tab === "invite";
}

function showAccount(identity) {
  publicView.hidden = true;
  accountView.hidden = false;
  currentIdentity = identity;
  const roles = identity.platform_roles || [];
  const isSuperAdmin = roles.includes("super_admin");
  const canReview = isSuperAdmin || roles.includes("support_admin");
  const canBill = isSuperAdmin || roles.includes("billing_admin");
  const isPlatformAdmin = canReview || canBill;
  $("account-heading").textContent = "Welcome, " + (identity.user?.full_name || "account holder");
  $("account-subtitle").textContent = identity.user?.email || "";
  adminPanel.hidden = !canReview;
  billingPanel.hidden = !canBill;
  plansPanel.hidden = !canBill;
  customerPanel.hidden = isPlatformAdmin;
  if (!isPlatformAdmin) {
    const list = $("workspace-list");
    list.replaceChildren();
    const workspaces = identity.workspaces || [];
    if (!workspaces.length) {
      const empty = document.createElement("p"); empty.className = "muted";
      empty.textContent = "No workspace has been provisioned for this account yet. Submit an application or wait for Grobaltech to review it.";
      list.append(empty);
    }
    for (const workspace of workspaces) {
      const card = document.createElement("article"); card.className = "workspace-card";
      const heading = document.createElement("h3"); heading.textContent = workspace.workspace_name;
      const info = document.createElement("p"); info.className = "muted compact";
      info.textContent = "Workspace: " + workspace.workspace_status.replaceAll("_"," ") +
        " · Subscription: " + (workspace.subscription_status || "not assigned").replaceAll("_"," ") +
        " · Plan: " + (workspace.plan_name || "pending");
      const role = document.createElement("span"); role.className = "status"; role.textContent = workspace.role;
      card.append(heading, info, role);
      if (workspace.workspace_status !== "active" || workspace.subscription_status !== "active") {
        const notice = document.createElement("p"); notice.className = "notice";
        notice.textContent = workspace.payment_status === "pending"
          ? "Your workspace has been created. Publishing will be enabled after Grobaltech confirms your subscription payment."
          : "Your workspace is not yet enabled for publishing.";
        card.append(notice);
      }
      list.append(card);
    }
  }
  if (canReview) loadApplications().catch(showQueueError);
  if (canBill) {
    loadSubscriptions().catch(showSubscriptionError);
    loadPlans().then(() => { if (canReview) loadApplications().catch(showQueueError); }).catch((error) => { $("plan-list").textContent = error.message; });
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
    if ((currentIdentity?.platform_roles || []).includes("super_admin") && item.status === "approved" && item.workspace_id && !item.owner_user_id) {
      const reissue = document.createElement("button");
      reissue.type = "button"; reissue.className = "secondary small";
      reissue.textContent = "Generate new owner invitation";
      reissue.addEventListener("click", async () => {
        reissue.disabled = true;
        try {
          const result = await api("/api/saas/admin/workspaces/" + encodeURIComponent(item.workspace_id) + "/owner-invitation", { method: "POST", body: "{}" });
          const invitation = document.createElement("div"); invitation.className = "invite-result";
          const message = document.createElement("p"); message.textContent = "New invitation for " + result.email + ". Expires " + new Date(result.expires_at).toLocaleString() + ".";
          const link = document.createElement("input"); link.readOnly = true; link.value = result.url;
          const copy = document.createElement("button"); copy.type = "button"; copy.className = "secondary small"; copy.textContent = "Copy invitation link";
          copy.addEventListener("click", async () => { await navigator.clipboard.writeText(link.value); copy.textContent = "Copied"; });
          invitation.append(message, link, copy); card.append(invitation);
          reissue.textContent = "Invitation generated";
        } catch (error) { window.alert(error.message); reissue.disabled = false; }
      });
      actions.append(reissue);
    }
    card.append(head, details, notesLabel, notes, actions);
    if ((currentIdentity?.platform_roles || []).includes("super_admin") && ["pending","under_review","more_information"].includes(item.status)) {
      const provision = document.createElement("div");
      provision.className = "provision-row";
      const planSelect = document.createElement("select");
      planSelect.setAttribute("aria-label", "Subscription plan");
      for (const plan of cachedPlans.filter((entry) => entry.is_active)) {
        const option = document.createElement("option");
        option.value = plan.id;
        option.textContent = plan.name + " — " + plan.currency + " " + plan.price_minor + " / " + plan.duration_days + " days";
        planSelect.append(option);
      }
      const approve = document.createElement("button");
      approve.type = "button"; approve.className = "primary approve-button";
      approve.textContent = "Approve & create workspace";
      approve.disabled = !planSelect.options.length;
      approve.addEventListener("click", async () => {
        if (!planSelect.value) return;
        if (!window.confirm("Approve this application, create its workspace and prepare an owner invitation?")) return;
        approve.disabled = true;
        try {
          const result = await api("/api/saas/admin/applications/" + encodeURIComponent(item.id) + "/approve", {
            method: "POST", body: JSON.stringify({ plan_id: planSelect.value })
          });
          const invitation = document.createElement("div");
          invitation.className = "invite-result";
          const message = document.createElement("p");
          message.textContent = "Workspace created. Payment is pending. Copy this owner invitation link and send it securely to " + result.invitation.email + ". It expires " + new Date(result.invitation.expires_at).toLocaleString() + ".";
          const link = document.createElement("input");
          link.readOnly = true; link.value = result.invitation.url;
          const copy = document.createElement("button");
          copy.type = "button"; copy.className = "secondary small"; copy.textContent = "Copy invitation link";
          copy.addEventListener("click", async () => { await navigator.clipboard.writeText(link.value); copy.textContent = "Copied"; });
          invitation.append(message, link, copy);
          card.append(invitation);
          approve.textContent = "Workspace provisioned";
        } catch (error) {
          window.alert(error.message);
          approve.disabled = false;
        }
      });
      provision.append(planSelect, approve);
      card.append(provision);
    }

    queue.append(card);
  }
}


async function loadPlans() {
  cachedPlans = await api("/api/saas/admin/plans");
  const list = $("plan-list");
  list.replaceChildren();
  if (!cachedPlans.length) {
    const empty = document.createElement("p"); empty.className = "muted";
    empty.textContent = "No subscription plans have been created yet.";
    list.append(empty); return;
  }
  for (const plan of cachedPlans) {
    const item = document.createElement("div"); item.className = "plan-item";
    const name = document.createElement("strong"); name.textContent = plan.name + " (" + plan.code + ")";
    const detail = document.createElement("span");
    detail.textContent = plan.currency + " " + plan.price_minor + " · " + plan.duration_days + " days · " + plan.max_social_accounts + " social accounts · " + plan.max_team_members + " team members";
    item.append(name, detail); list.append(item);
  }
}

function showSubscriptionError(error) {
  $("subscription-queue").textContent = error.message;
}

async function loadSubscriptions() {
  const status = $("subscription-status").value;
  const rows = await api("/api/saas/admin/subscriptions?status=" + encodeURIComponent(status));
  const queue = $("subscription-queue"); queue.replaceChildren();
  if (!rows.length) {
    const empty = document.createElement("p"); empty.className = "muted";
    empty.textContent = "No subscriptions in this queue."; queue.append(empty); return;
  }
  for (const row of rows) {
    const card = document.createElement("article"); card.className = "application-card";
    const title = document.createElement("h3"); title.textContent = row.workspace_name;
    const details = document.createElement("p"); details.className = "muted compact";
    details.textContent = row.plan_name + " · " + row.currency + " " + row.price_minor + " · " + row.status.replaceAll("_"," ");
    card.append(title, details);
    if (row.status === "pending_payment" && row.payment_status === "pending") {
      const reference = document.createElement("input"); reference.placeholder = "Payment reference (optional)";
      const provider = document.createElement("input"); provider.placeholder = "Payment provider (e.g. Pesapal)"; provider.value = "manual";
      const confirm = document.createElement("button"); confirm.type = "button"; confirm.className = "secondary small"; confirm.textContent = "Confirm payment & activate";
      confirm.addEventListener("click", async () => {
        if (!window.confirm("Confirm that payment has actually been received?")) return;
        confirm.disabled = true;
        try {
          await api("/api/saas/admin/subscriptions/" + encodeURIComponent(row.subscription_id) + "/confirm-payment", {
            method: "POST", body: JSON.stringify({ provider: provider.value.trim(), provider_reference: reference.value.trim() })
          });
          await loadSubscriptions();
        } catch (error) { window.alert(error.message); confirm.disabled = false; }
      });
      card.append(provider, reference, confirm);
    }
    queue.append(card);
  }
}

$("subscription-status").addEventListener("change", () => loadSubscriptions().catch(showSubscriptionError));
$("plan-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("create-plan"); const feedback = $("plan-feedback");
  button.disabled = true; feedback.textContent = "";
  try {
    await api("/api/saas/admin/plans", { method: "POST", body: JSON.stringify({
      code: $("plan-code").value.trim(), name: $("plan-name").value.trim(),
      description: $("plan-description").value.trim(), price_minor: Number($("plan-price").value),
      currency: $("plan-currency").value.trim(), billing_interval: $("plan-interval").value,
      duration_days: Number($("plan-duration").value), max_social_accounts: Number($("plan-accounts").value),
      max_team_members: Number($("plan-members").value), max_scheduled_posts: Number($("plan-scheduled").value)
    })});
    $("plan-form").reset(); $("plan-currency").value = "UGX";
    $("plan-duration").value = "30"; $("plan-accounts").value = "1";
    $("plan-members").value = "1"; $("plan-scheduled").value = "0";
    feedback.className = "feedback success"; feedback.textContent = "Subscription plan created.";
    await loadPlans();
  } catch (error) { feedback.className = "feedback error"; feedback.textContent = error.message; }
  finally { button.disabled = false; }
});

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


$("invite-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("invite-submit");
  const feedback = $("invite-feedback");
  button.disabled = true; feedback.textContent = "";
  try {
    await api("/api/saas/invitations/accept", {
      method: "POST",
      body: JSON.stringify({
        token: invitationToken(),
        full_name: $("invite-name").value.trim(),
        password: $("invite-password").value
      })
    });
    $("invite-password").value = "";
    window.history.replaceState({}, "", "/");
    const identity = await api("/api/saas/auth/me");
    showAccount(identity);
  } catch (error) {
    feedback.textContent = error.message;
  } finally { button.disabled = false; }
});

$("logout").addEventListener("click", async () => {
  try { await api("/api/saas/auth/logout", { method: "POST", body: "{}" }); }
  finally { showPublic("login"); }
});

(async () => {
  try {
    const identity = await api("/api/saas/auth/me");
    if (!!invitationToken()) showPublic("invite");
    else showAccount(identity);
  } catch {
    showPublic(new URLSearchParams(window.location.search).has("invite") ? "invite" : "apply");
  }
})();