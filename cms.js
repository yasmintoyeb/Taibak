// Loaded on index.html. Fetches admin edits from Supabase and applies them.
// If Supabase is unreachable, the page simply keeps its original content.
(async () => {
  const cfg = window.CMS_CONFIG, fields = window.CMS_FIELDS;
  if (!cfg || !window.supabase || cfg.SUPABASE_URL.includes("YOUR-PROJECT")) return;
  const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);

  try {
    const { data } = await sb.from("site_content").select("key,value");
    const map = Object.fromEntries((data || []).map(r => [r.key, r.value]));
    fields.text.forEach(f => {
      const el = document.querySelector(f.sel);
      if (el && map[f.key] != null) el.textContent = map[f.key];
    });
    fields.images.forEach(f => {
      const el = document.querySelector(f.sel);
      if (el && map[f.key]) el.src = map[f.key];
    });
  } catch (_) {}

  try {
    const { data: posts } = await sb.from("posts").select("*").order("created_at", { ascending: false });
    const anchor = document.getElementById("reports");
    if (!posts || !posts.length || !anchor) return;

    const section = document.createElement("section");
    section.className = "section cms-posts";
    section.id = "posts";
    const wrap = document.createElement("div");
    wrap.className = "container";
    const h2 = document.createElement("h2");
    h2.textContent = "News & Updates";
    const grid = document.createElement("div");
    grid.className = "cms-posts-grid";

    posts.forEach(p => {
      const card = document.createElement("article");
      card.className = "cms-post";
      if (p.image_url) {
        const img = document.createElement("img");
        img.src = p.image_url; img.alt = p.title; img.loading = "lazy";
        card.append(img);
      }
      const body = document.createElement("div");
      body.className = "cms-post-body";
      const t = document.createElement("h3"); t.textContent = p.title;
      const d = document.createElement("small"); d.textContent = new Date(p.created_at).toLocaleDateString();
      const txt = document.createElement("p"); txt.textContent = p.body || "";
      body.append(t, d, txt);
      card.append(body);
      grid.append(card);
    });

    wrap.append(h2, grid);
    section.append(wrap);
    anchor.before(section);
  } catch (_) {}
})();
