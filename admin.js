(() => {
  "use strict";

  const $ = selector => document.querySelector(selector);
  const cfg = window.CMS_CONFIG || {};
  const tables = Object.assign({
    profiles: "profiles",
    posts: "posts",
    messages: "messages"
  }, window.TCAC_TABLES || {});
  const state = {
    supabase: null,
    users: [],
    posts: [],
    messages: [],
    images: [],
    counts: {},
    errors: {}
  };
  const titles = {
    overview: "Overview",
    users: "Users",
    posts: "Posts",
    messages: "Messages",
    images: "Images",
    analytics: "Analytics"
  };

  function showToast(message, error = false) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.className = `toast${error ? " error" : ""}`;
    toast.hidden = false;
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => { toast.hidden = true; }, 3500);
  }

  function setNotice(message, error = false) {
    const notice = $("#notice");
    notice.textContent = message;
    notice.classList.toggle("error", error);
    notice.hidden = !message;
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  function firstValue(row, keys, fallback = "—") {
    for (const key of keys) {
      if (row?.[key] !== undefined && row[key] !== null && row[key] !== "") return row[key];
    }
    return fallback;
  }

  function formatDate(value) {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
  }

  function initials(name) {
    return String(name || "?").trim().split(/\s+/).slice(0, 2)
      .map(part => part[0] || "").join("").toUpperCase();
  }

  async function fetchRows(table, orderColumn = "created_at") {
    const { data, error } = await state.supabase.from(table)
      .select("*").order(orderColumn, { ascending: false }).limit(1000);
    if (error) throw error;
    return data || [];
  }

  async function fetchCount(table) {
    const { count, error } = await state.supabase.from(table)
      .select("*", { count: "exact", head: true });
    if (error) throw error;
    return count;
  }

  async function fetchImages() {
    const bucket = cfg.BUCKET;
    if (!bucket) throw new Error("The storage bucket is not configured in config.js.");

    const images = [];
    const limit = 1000;
    for (let offset = 0; ; offset += limit) {
      const { data, error } = await state.supabase.storage.from(bucket)
        .list("", { limit, offset, sortBy: { column: "name", order: "asc" } });
      if (error) throw error;
      const files = (data || []).filter(file => file.id);
      images.push(...files);
      if (!data || data.length < limit) return images;
    }
  }

  function tableError(key) {
    return state.errors[key]
      ? `<p class="empty">Could not load records: ${escapeHTML(state.errors[key])}</p>`
      : "";
  }

  async function loadAll() {
    setNotice("");
    state.errors = {};
    const jobs = [
      ["users", tables.profiles],
      ["posts", tables.posts],
      ["messages", tables.messages]
    ];
    const requests = jobs.flatMap(([key, table]) => [
      { key, kind: "rows", promise: fetchRows(table) },
      { key, kind: "count", promise: fetchCount(table) }
    ]);
    requests.push({ key: "images", kind: "rows", promise: fetchImages() });

    const results = await Promise.allSettled(requests.map(request => request.promise));
    results.forEach((result, index) => {
      const { key, kind } = requests[index];
      if (result.status === "fulfilled") {
        if (kind === "rows") state[key] = result.value;
        else state.counts[key] = result.value;
      } else {
        state.errors[key] = result.reason?.message || String(result.reason);
        if (kind === "rows") state[key] = [];
        else state.counts[key] = null;
        console.error(`Could not load ${key} ${kind}:`, result.reason);
      }
    });
    if (!state.errors.images) state.counts.images = state.images.length;

    const failures = [...new Set(Object.keys(state.errors))];
    if (failures.length) {
      setNotice(`Some dashboard data could not be loaded (${failures.join(", ")}). Check the Supabase tables, policies, and storage bucket.`, true);
    }
    renderAll();
  }

  function countText(key) {
    const count = state.counts[key];
    return Number.isInteger(count) ? count.toLocaleString() : "—";
  }

  function renderStats() {
    $("#statUsers").textContent = countText("users");
    $("#statPosts").textContent = countText("posts");
    $("#statMessages").textContent = countText("messages");
    $("#statImages").textContent = countText("images");
    $("#analyticsUsers").textContent = countText("users");
    $("#analyticsPosts").textContent = countText("posts");
    $("#analyticsMessages").textContent = countText("messages");
    $("#analyticsImages").textContent = countText("images");
  }

  function renderRecentUsers() {
    const target = $("#recentUsers");
    if (state.errors.users) {
      target.innerHTML = tableError("users");
      return;
    }
    const rows = state.users.slice(0, 5);
    target.innerHTML = rows.length ? `<table><thead><tr><th>User</th><th>Joined</th><th>Role</th></tr></thead><tbody>${rows.map(user => {
      const name = firstValue(user, ["full_name", "name", "display_name"], "Unnamed user");
      return `<tr><td><div class="user-cell"><span class="mini-avatar">${escapeHTML(initials(name))}</span><span>${escapeHTML(name)}</span></div></td><td>${escapeHTML(formatDate(user.created_at))}</td><td>${escapeHTML(firstValue(user, ["role"]))}</td></tr>`;
    }).join("")}</tbody></table>` : `<p class="empty">No user profiles found yet.</p>`;
  }

  function renderUsers() {
    if (state.errors.users) {
      $("#userCount").textContent = "";
      $("#usersTable").innerHTML = tableError("users");
      return;
    }
    const query = ($("#userSearch").value || "").trim().toLowerCase();
    const filtered = state.users.filter(user => {
      const name = firstValue(user, ["full_name", "name", "display_name"], "");
      const email = firstValue(user, ["email"], "");
      return `${name} ${email}`.toLowerCase().includes(query);
    });
    const total = state.counts.users;
    const limitNote = Number.isInteger(total) && total > state.users.length
      ? ` (showing latest ${state.users.length} of ${total.toLocaleString()})`
      : "";
    $("#userCount").textContent = `${filtered.length} shown${limitNote}`;
    $("#usersTable").innerHTML = filtered.length ? `<table><thead><tr><th>User</th><th>Email</th><th>Role</th><th>Joined</th><th>Status</th></tr></thead><tbody>${filtered.map(user => {
      const name = firstValue(user, ["full_name", "name", "display_name"], "Unnamed user");
      const role = firstValue(user, ["role"], "user");
      const status = firstValue(user, ["status"]);
      return `<tr><td><div class="user-cell"><span class="mini-avatar">${escapeHTML(initials(name))}</span><b>${escapeHTML(name)}</b></div></td><td>${escapeHTML(firstValue(user, ["email"]))}</td><td>${escapeHTML(role)}</td><td>${escapeHTML(formatDate(user.created_at))}</td><td><span class="pill ${status === "active" ? "" : "inactive"}">${escapeHTML(status)}</span></td></tr>`;
    }).join("")}</tbody></table>` : `<p class="empty">No matching users found.</p>`;
  }

  function renderTable(key, target, columns) {
    const element = $(target);
    if (state.errors[key]) {
      element.innerHTML = tableError(key);
      return;
    }
    const rows = state[key];
    element.innerHTML = rows.length ? `<table><thead><tr>${columns.map(column => `<th>${escapeHTML(column.label)}</th>`).join("")}</tr></thead><tbody>${rows.slice(0, 100).map(row => `<tr>${columns.map(column => `<td>${escapeHTML(column.render ? column.render(row) : firstValue(row, column.keys || []))}</td>`).join("")}</tr>`).join("")}</tbody></table>` : `<p class="empty">No records found.</p>`;
  }

  function renderAll() {
    renderStats();
    renderRecentUsers();
    renderUsers();
    renderTable("posts", "#postsTable", [
      { label: "Title", keys: ["title", "name"] },
      { label: "Content", keys: ["body", "content"] },
      { label: "Status", keys: ["status", "published"] },
      { label: "Created", render: row => formatDate(row.created_at) }
    ]);
    renderTable("messages", "#messagesTable", [
      { label: "Name", keys: ["name", "full_name", "sender_name"] },
      { label: "Email", keys: ["email", "sender_email"] },
      { label: "Message", keys: ["message", "content", "body"] },
      { label: "Date", render: row => formatDate(row.created_at) }
    ]);
    renderTable("images", "#imagesTable", [
      { label: "File", keys: ["name"] },
      { label: "Type", render: row => row.metadata?.mimetype || row.mimetype || "—" },
      { label: "Uploaded", render: row => formatDate(row.created_at) }
    ]);
  }

  async function enterDashboard(session) {
    const { data: admin, error } = await state.supabase.from("admins")
      .select("user_id").eq("user_id", session.user.id).maybeSingle();
    if (error) throw new Error(`Could not verify admin access: ${error.message}`);
    if (!admin) {
      const { error: signOutError } = await state.supabase.auth.signOut();
      if (signOutError) throw signOutError;
      $("#app").hidden = true;
      $("#loginScreen").hidden = false;
      $("#loginError").textContent = "This account is not authorized to use the admin dashboard.";
      return;
    }

    $("#loginScreen").hidden = true;
    $("#app").hidden = false;
    $("#loginError").textContent = "";
    $("#adminEmail").textContent = session.user.email || "Administrator";
    $("#todayDate").textContent = new Date().toLocaleDateString(undefined, {
      weekday: "short", month: "short", day: "numeric", year: "numeric"
    });
    await loadAll();
  }

  async function handleLogin(event) {
    event.preventDefault();
    const button = $("#loginBtn");
    button.disabled = true;
    button.textContent = "Signing in…";
    $("#loginError").textContent = "";
    try {
      const { data, error } = await state.supabase.auth.signInWithPassword({
        email: $("#email").value.trim(),
        password: $("#password").value
      });
      if (error) throw error;
      $("#password").value = "";
      await enterDashboard(data.session);
    } catch (error) {
      $("#loginError").textContent = error.message || "Unable to sign in.";
    } finally {
      button.disabled = false;
      button.textContent = "Sign in";
    }
  }

  function navigate(view) {
    document.querySelectorAll(".view").forEach(section => {
      section.classList.toggle("active", section.id === `view-${view}`);
    });
    document.querySelectorAll("[data-view]").forEach(button => {
      button.classList.toggle("active", button.dataset.view === view);
    });
    $("#pageTitle").textContent = titles[view] || "Dashboard";
    $("#sidebar").classList.remove("open");
  }

  function bindEvents() {
    $("#loginForm").addEventListener("submit", handleLogin);
    $("#logoutBtn").addEventListener("click", async () => {
      const { error } = await state.supabase.auth.signOut();
      if (error) {
        showToast(error.message, true);
        return;
      }
      $("#app").hidden = true;
      $("#loginScreen").hidden = false;
      $("#password").value = "";
    });
    $("#userSearch").addEventListener("input", renderUsers);
    ["refreshUsers", "refreshPosts", "refreshMessages", "refreshImages"].forEach(id => {
      $(`#${id}`).addEventListener("click", () => loadAll().catch(error => showToast(error.message, true)));
    });
    document.querySelectorAll("[data-view]").forEach(button => {
      button.addEventListener("click", () => navigate(button.dataset.view));
    });
    document.querySelectorAll("[data-go]").forEach(button => {
      button.addEventListener("click", () => navigate(button.dataset.go));
    });
    $("#menuBtn").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
    state.supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        $("#app").hidden = true;
        $("#loginScreen").hidden = false;
      }
    });
  }

  async function init() {
    const url = cfg.SUPABASE_URL || window.SUPABASE_URL || window.SUPABASE_CONFIG?.url;
    const key = cfg.SUPABASE_ANON_KEY || window.SUPABASE_ANON_KEY || window.SUPABASE_CONFIG?.anonKey;
    if (!window.supabase || !url || !key) {
      $("#loginError").textContent = "Supabase configuration is missing. Check config.js.";
      $("#loginBtn").disabled = true;
      return;
    }

    state.supabase = window.supabase.createClient(url, key);
    bindEvents();
    const { data, error } = await state.supabase.auth.getSession();
    if (error) throw error;
    if (data.session) await enterDashboard(data.session);
  }

  document.addEventListener("DOMContentLoaded", () => {
    init().catch(error => {
      console.error("Could not initialize the admin dashboard:", error);
      $("#loginError").textContent = error.message || "Could not initialize the admin dashboard.";
    });
  });
})();
