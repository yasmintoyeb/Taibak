const cfg = window.CMS_CONFIG, fields = window.CMS_FIELDS, BUCKET = cfg.BUCKET;
const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
const $ = id => document.getElementById(id);

// ---------- helpers ----------
const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  kids.flat().filter(x => x != null && x !== false).forEach(x => e.append(x));
  return e;
};

let toastTimer;
const toast = (msg, isErr) => {
  const t = $("toast");
  t.textContent = msg; t.className = isErr ? "err" : ""; t.style.display = "block";
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.style.display = "none"), 3500);
};

const busy = async (btn, fn) => {
  btn.disabled = true;
  try { await fn(); } catch (e) { toast(e.message || String(e), true); }
  finally { btn.disabled = false; }
};

async function upload(file, prefix) {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Image must be under 5 MB.");
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${prefix}-${Date.now()}.${ext}`;
  const { error } = await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type, cacheControl: "3600" });
  if (error) throw error;
  return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

async function removeByUrl(url) {
  try {
    const marker = `/${BUCKET}/`, i = (url || "").indexOf(marker);
    if (i < 0) return;
    await sb.storage.from(BUCKET).remove([decodeURIComponent(url.slice(i + marker.length))]);
  } catch (_) {}
}

// original text/images read from the live index.html so admins see current values
let defaults = { text: {}, images: {} };
async function loadDefaults() {
  try {
    const html = await (await fetch("index.html", { cache: "no-store" })).text();
    const doc = new DOMParser().parseFromString(html, "text/html");
    fields.text.forEach(f => { const el = doc.querySelector(f.sel); defaults.text[f.key] = el ? el.textContent.trim().replace(/\s+/g, " ") : ""; });
    fields.images.forEach(f => { const el = doc.querySelector(f.sel); defaults.images[f.key] = el ? el.getAttribute("src") : ""; });
  } catch (_) {}
}

async function loadContent() {
  const { data, error } = await sb.from("site_content").select("key,value");
  if (error) throw error;
  return Object.fromEntries((data || []).map(r => [r.key, r.value]));
}

// ---------- auth ----------
async function showForSession() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return showLogin();
  const { data: row } = await sb.from("admins").select("user_id").eq("user_id", session.user.id).maybeSingle();
  if (!row) {
    await sb.auth.signOut();
    showLogin();
    return toast("This account is not an admin.", true);
  }
  $("loginView").hidden = true; $("dashView").hidden = false; $("logout").hidden = false;
  await loadDefaults();
  openTab("posts");
}
function showLogin() { $("loginView").hidden = false; $("dashView").hidden = true; $("logout").hidden = true; }

$("loginBtn").addEventListener("click", e => busy(e.target, async () => {
  const { error } = await sb.auth.signInWithPassword({ email: $("email").value.trim().toLowerCase(), password: $("password").value });
  if (error) {
    // show the real reason instead of always saying "wrong password"
    if (/invalid login credentials/i.test(error.message)) throw new Error("Wrong email or password.");
    throw new Error(error.message);
  }
  $("password").value = "";
  await showForSession();
}));
$("password").addEventListener("keydown", e => { if (e.key === "Enter") $("loginBtn").click(); });
$("logout").addEventListener("click", async () => { await sb.auth.signOut(); showLogin(); });

// ---------- tabs ----------
if (!$("tabs").querySelector('[data-tab="password"]')) $("tabs").append(h("button", { "data-tab": "password" }, "Password"));
$("tabs").addEventListener("click", e => { const t = e.target.dataset.tab; if (t) openTab(t); });
function openTab(name) {
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("active", b.dataset.tab === name));
  $("panel").replaceChildren();
  ({ posts: renderPosts, text: renderText, images: renderImages, password: renderPassword })[name]().catch(e => toast(e.message, true));
}

// ---------- text ----------
async function renderText() {
  const map = await loadContent();
  const panel = $("panel");
  fields.text.forEach(f => {
    const input = h(f.multiline ? "textarea" : "input", f.multiline ? {} : { type: "text" });
    input.value = map[f.key] ?? defaults.text[f.key] ?? "";
    const save = h("button", { onclick: e => busy(e.target, async () => {
      const { error } = await sb.from("site_content").upsert({ key: f.key, value: input.value, updated_at: new Date().toISOString() });
      if (error) throw error; toast("Saved.");
    }) }, "Save");
    const reset = h("button", { class: "secondary", onclick: e => busy(e.target, async () => {
      const { error } = await sb.from("site_content").delete().eq("key", f.key);
      if (error) throw error; input.value = defaults.text[f.key] ?? ""; toast("Reset to original.");
    }) }, "Reset to original");
    panel.append(h("div", { class: "card" }, h("label", {}, f.label), input, h("div", { class: "row" }, save, reset)));
  });
}

// ---------- images ----------
async function renderImages() {
  const map = await loadContent();
  const panel = $("panel");
  fields.images.forEach(f => {
    const img = h("img", { class: "preview", alt: "" });
    img.src = map[f.key] || defaults.images[f.key] || "";
    const file = h("input", { type: "file", accept: "image/*" });
    const up = h("button", { onclick: e => busy(e.target, async () => {
      if (!file.files[0]) throw new Error("Choose an image first.");
      const url = await upload(file.files[0], f.key);
      const old = map[f.key];
      const { error } = await sb.from("site_content").upsert({ key: f.key, value: url, updated_at: new Date().toISOString() });
      if (error) throw error;
      if (old) removeByUrl(old);
      map[f.key] = url; img.src = url; file.value = ""; toast("Image updated.");
    }) }, "Replace image");
    const reset = h("button", { class: "secondary", onclick: e => busy(e.target, async () => {
      const { error } = await sb.from("site_content").delete().eq("key", f.key);
      if (error) throw error;
      if (map[f.key]) removeByUrl(map[f.key]);
      delete map[f.key]; img.src = defaults.images[f.key] || ""; toast("Reset to original.");
    }) }, "Reset to original");
    panel.append(h("div", { class: "card item" }, img, h("div", {}, h("label", {}, f.label), file, h("div", { class: "row" }, up, reset))));
  });
}

// ---------- password ----------
async function renderPassword() {
  const { data: { user } } = await sb.auth.getUser();
  const cur = h("input", { type: "password", autocomplete: "current-password" });
  const n1 = h("input", { type: "password", autocomplete: "new-password" });
  const n2 = h("input", { type: "password", autocomplete: "new-password" });
  const btn = h("button", { onclick: e => busy(e.target, async () => {
    if (!cur.value) throw new Error("Enter your current password.");
    if (n1.value.length < 10) throw new Error("New password must be at least 10 characters.");
    if (n1.value !== n2.value) throw new Error("The new passwords do not match.");
    const { error: e1 } = await sb.auth.signInWithPassword({ email: user.email, password: cur.value });
    if (e1) throw new Error("Current password is wrong.");
    const { error: e2 } = await sb.auth.updateUser({ password: n1.value });
    if (e2) throw e2;
    cur.value = n1.value = n2.value = "";
    toast("Password changed.");
  }) }, "Change password");
  $("panel").append(h("div", { class: "card" },
    h("h3", { style: "margin-top:0" }, "Change password"),
    h("p", {}, "Logged in as " + user.email),
    h("label", {}, "Current password"), cur,
    h("label", {}, "New password (at least 10 characters)"), n1,
    h("label", {}, "Confirm new password"), n2,
    btn));
}

// ---------- posts ----------
async function renderPosts() {
  const panel = $("panel");

  // new post form
  const title = h("input", { type: "text" }), body = h("textarea"), file = h("input", { type: "file", accept: "image/*" });
  const create = h("button", { onclick: e => busy(e.target, async () => {
    if (!title.value.trim()) throw new Error("Title is required.");
    const image_url = file.files[0] ? await upload(file.files[0], "post") : null;
    const { error } = await sb.from("posts").insert({ title: title.value.trim(), body: body.value, image_url });
    if (error) throw error;
    toast("Post published."); renderPostsAgain();
  }) }, "Publish post");
  panel.append(h("div", { class: "card" }, h("h3", { style: "margin-top:0" }, "New post"),
    h("label", {}, "Title"), title, h("label", {}, "Text"), body, h("label", {}, "Image (optional)"), file, create));

  const { data: posts, error } = await sb.from("posts").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  if (!posts.length) panel.append(h("p", {}, "No posts yet."));

  posts.forEach(p => {
    const t = h("input", { type: "text" }); t.value = p.title;
    const b = h("textarea"); b.value = p.body || "";
    const img = h("img", { class: "preview", alt: "" }); if (p.image_url) img.src = p.image_url;
    const f = h("input", { type: "file", accept: "image/*" });
    const save = h("button", { onclick: e => busy(e.target, async () => {
      let image_url = p.image_url;
      if (f.files[0]) { image_url = await upload(f.files[0], "post"); if (p.image_url) removeByUrl(p.image_url); }
      const { error } = await sb.from("posts").update({ title: t.value.trim(), body: b.value, image_url }).eq("id", p.id);
      if (error) throw error;
      p.image_url = image_url; if (image_url) img.src = image_url; f.value = ""; toast("Post updated.");
    }) }, "Save changes");
    const del = h("button", { class: "danger", onclick: e => busy(e.target, async () => {
      if (!confirm("Delete this post?")) return;
      const { error } = await sb.from("posts").delete().eq("id", p.id);
      if (error) throw error;
      if (p.image_url) removeByUrl(p.image_url);
      toast("Post deleted."); renderPostsAgain();
    }) }, "Delete");
    panel.append(h("div", { class: "card item" }, img,
      h("div", {}, h("label", {}, "Title"), t, h("label", {}, "Text"), b, h("label", {}, "Replace image"), f, h("div", { class: "row" }, save, del))));
  });
}
const renderPostsAgain = () => { $("panel").replaceChildren(); renderPosts().catch(e => toast(e.message, true)); };

showForSession();