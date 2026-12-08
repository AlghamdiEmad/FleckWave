import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://jwmtojxklrrqbdjuett.supabase.co";
const SUPABASE_KEY = "sb_publishable_fX7IDFnf2IwsTco4XzO3dA_RSsmyjr4";
const db = createClient(SUPABASE_URL, SUPABASE_KEY);

const S = {
  name: "najd_name",
  color: "najd_color",
  bid: "najd_bid"
};

const getBid = () => {
  let id = localStorage.getItem(S.bid);
  if (!id) {
    id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    localStorage.setItem(S.bid, id);
  }
  return id;
};

const getPrefs = () => ({
  name: (localStorage.getItem(S.name) || "مجهول").trim().slice(0, 30) || "مجهول",
  color: /^#[0-9a-fA-F]{6}$/.test(localStorage.getItem(S.color) || "") ? localStorage.getItem(S.color) : "#ffffff"
});

const esc = (t) => String(t ?? "")
  .replace(/&/g, "&")
  .replace(/</g, "<")
  .replace(/>/g, ">")
  .replace(/"/g, """);

const fmtDate = (d) => new Date(d).toLocaleString("ar-SA", { dateStyle: "short", timeStyle: "short" });

function renderPostCard(p, box) {
  const el = document.createElement("div");
  el.className = "card";
  el.dataset.id = p.id;
  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px;font-size:.85rem">
      <strong style="color:${esc(p.user_color)}">${esc(p.user_name)}</strong>
      <span style="color:#a0a0a0">${fmtDate(p.created_at)}</span>
    </div>
    <p style="line-height:1.6;white-space:pre-line;overflow-wrap:anywhere">${esc(p.content)}</p>
  `;
  box.appendChild(el);
}

async function initFeed() {
  const box = document.getElementById("feed");
  if (!box) return;

  box.innerHTML = "<p style='color:#a0a0a0'>جاري التحميل...</p>";
  const { data, error } = await db
    .from("posts")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    box.innerHTML = `<p style="color:#ef4444">تعذر تحميل المنشورات: ${esc(error.message)}</p>`;
    return;
  }

  box.innerHTML = "";
  if (!data?.length) {
    box.innerHTML = "<p style='color:#a0a0a0'>لا توجد منشورات بعد.</p>";
  } else {
    data.forEach((p) => renderPostCard(p, box));
  }

  db.channel("posts-live")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "posts" }, ({ new: p }) => {
      if (box.querySelector(`[data-id="${CSS.escape(p.id)}"]`)) return;
      if (box.querySelector("p")) box.innerHTML = "";
      const temp = document.createElement("div");
      renderPostCard(p, temp);
      box.prepend(temp.firstElementChild);
    })
    .subscribe();
}

function initPostForm() {
  const form = document.getElementById("post-form");
  if (!form) return;

  const area = document.getElementById("content");
  const counter = document.getElementById("counter");
  const msg = document.getElementById("msg");
  const btn = form.querySelector("button[type='submit']");

  const syncCount = () => {
    const len = area.value.trim().length;
    if (counter) counter.textContent = `${len} / 60`;
  };
  area.addEventListener("input", syncCount);
  syncCount();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const content = area.value.trim();
    if (!content || content.length > 60) {
      msg.textContent = "النص مطلوب ويجب ألا يتجاوز 60 حرفاً.";
      return;
    }

    btn.disabled = true;
    msg.textContent = "جاري النشر...";
    const prefs = getPrefs();

    const { error } = await db.from("posts").insert({
      content,
      user_name: prefs.name,
      user_color: prefs.color,
      browser_id: getBid()
    });

    if (error) {
      msg.textContent = `فشل النشر: ${error.message}`;
      btn.disabled = false;
      return;
    }

    location.href = "index.html";
  });
}

function initSettings() {
  const form = document.getElementById("settings-form");
  if (!form) return;

  const nameIn = document.getElementById("user-name");
  const colorIn = document.getElementById("user-color");
  const msg = document.getElementById("msg");
  const prefs = getPrefs();

  if (nameIn) nameIn.value = prefs.name;
  if (colorIn) colorIn.value = prefs.color;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = (nameIn?.value || "").trim().slice(0, 30) || "مجهول";
    const color = /^#[0-9a-fA-F]{6}$/.test(colorIn?.value || "") ? colorIn.value : "#ffffff";
    localStorage.setItem(S.name, name);
    localStorage.setItem(S.color, color);
    if (msg) msg.textContent = "تم حفظ الإعدادات.";
  });
}

initFeed();
initPostForm();
initSettings();
