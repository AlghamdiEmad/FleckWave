import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const db = createClient(
  "https://jwmtojxklrrqbdjuett.supabase.co",
  "sb_publishable_fX7IDFnf2IwsTco4XzO3dA_RSsmyjr4"
);

function setText(el, txt) {
  el.textContent = txt ?? "";
}

async function initFeed() {
  const box = document.getElementById("feed");
  if (!box) return;

  box.textContent = "جاري التحميل...";
  const { data, error } = await db
    .from("posts")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  box.textContent = "";
  if (error) {
    const p = document.createElement("p");
    p.style.color = "#ef4444";
    setText(p, error.message);
    box.appendChild(p);
    return;
  }

  if (!data || !data.length) {
    const p = document.createElement("p");
    setText(p, "لا توجد منشورات بعد.");
    box.appendChild(p);
    return;
  }

  data.forEach((post) => {
    const card = document.createElement("div");
    card.className = "card";

    const author = document.createElement("strong");
    setText(author, post.user_name || "مجهول");
    if (post.user_color) author.style.color = post.user_color;

    const body = document.createElement("p");
    body.style.marginTop = "6px";
    body.style.whiteSpace = "pre-line";
    setText(body, post.content);

    card.appendChild(author);
    card.appendChild(body);
    box.appendChild(card);
  });
}

function initPostForm() {
  const form = document.getElementById("post-form");
  if (!form) return;

  const area = document.getElementById("content");
  const counter = document.getElementById("counter");
  const msg = document.getElementById("msg");

  function syncCounter() {
    if (counter && area) {
      setText(counter, area.value.length + " / 60");
    }
  }

  area.addEventListener("input", syncCounter);
  syncCounter();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const content = area.value.trim();
    if (!content) {
      if (msg) setText(msg, "اكتب نصاً أولاً.");
      return;
    }

    const { error } = await db.from("posts").insert({
      content: content,
      user_name: localStorage.getItem("najd_name") || "مجهول",
      user_color: localStorage.getItem("najd_color") || "#ffffff",
      browser_id: localStorage.getItem("najd_bid") || "web"
    });

    if (error) {
      if (msg) setText(msg, error.message);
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
    if (msg) setText(msg, "تم الحفظ.");
  });
}

initFeed();
initPostForm();
initSettings();
