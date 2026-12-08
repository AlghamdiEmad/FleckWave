import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const db = createClient(
  "https://jwmtojxklrrqbdjuett.supabase.co",
  "sb_publishable_fX7IDFnf2IwsTco4XzO3dA_RSsmyjr4"
);

function esc(t) {
  return String(t ?? "")
    .split("&").join("&")
    .split("<").join("<")
    .split(">").join(">")
    .split('"').join(""");
}

async function initFeed() {
  const box = document.getElementById("feed");
  if (!box) return;

  box.innerHTML = "<p>جاري التحميل...</p>";
  const { data, error } = await db
    .from("posts")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    box.innerHTML = `<p style="color:#ef4444">${esc(error.message)}</p>`;
    return;
  }

  box.innerHTML = data?.length ? "" : "<p>لا توجد منشورات بعد.</p>";
  data?.forEach((p) => {
    const el = document.createElement("div");
    el.className = "card";
    el.innerHTML = `<strong>${esc(p.user_name || "مجهول")}</strong><p style="margin-top:6px;white-space:pre-line">${esc(p.content)}</p>`;
    box.appendChild(el);
  });
}

function initPostForm() {
  const form = document.getElementById("post-form");
  if (!form) return;

  const area = document.getElementById("content");
  const counter = document.getElementById("counter");
  const msg = document.getElementById("msg");

  const updateCount = () => {
    if (counter) counter.textContent = `${area.value.length} / 60`;
  };
  area.addEventListener("input", updateCount);
  updateCount();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const content = area.value.trim();
    if (!content) {
      if (msg) msg.textContent = "اكتب نصاً أولاً.";
      return;
    }

    const { error } = await db.from("posts").insert({
      content,
      user_name: localStorage.getItem("najd_name") || "مجهول",
      user_color: localStorage.getItem("najd_color") || "#ffffff",
      browser_id: localStorage.getItem("najd_bid") || "web"
    });

    if (error) {
      if (msg) msg.textContent = error.message;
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

  if (nameIn) nameIn.value = localStorage.getItem("najd_name") || "";
  if (colorIn) colorIn.value = localStorage.getItem("najd_color") || "#ffffff";

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    localStorage.setItem("najd_name", (nameIn?.value || "").trim() || "مجهول");
    localStorage.setItem("najd_color", colorIn?.value || "#ffffff");
    if (msg) msg.textContent = "تم الحفظ.";
  });
}

initFeed();
initPostForm();
initSettings();
