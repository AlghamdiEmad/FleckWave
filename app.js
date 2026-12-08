import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const db = createClient(
  "https://jwmtojxjklrrqbdjuett.supabase.co",
  "sb_publishable_fX7IDFnf2IwsTco4XzO3dA_RSsmyjr4"
);

function getBrowserId() {
  let id = localStorage.getItem("najd_bid");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("najd_bid", id);
  }
  return id;
}

function createPostCard(post) {
  const card = document.createElement("div");
  card.className = "card";
  card.dataset.postId = post.id;

  const name = document.createElement("strong");
  name.textContent = post.user_name || "مجهول";
  if (post.user_color) name.style.color = post.user_color;

  const text = document.createElement("p");
  text.textContent = post.content || "";

  card.appendChild(name);
  card.appendChild(text);
  return card;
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
    p.textContent = error.message;
    box.appendChild(p);
    return;
  }

  if (!data || data.length === 0) {
    const p = document.createElement("p");
    p.textContent = "لا توجد منشورات بعد.";
    box.appendChild(p);
    return;
  }

  for (const post of data) {
    box.appendChild(createPostCard(post));
  }

  db.channel("posts-realtime")
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "posts" },
      (payload) => {
        const emptyMsg = Array.from(box.querySelectorAll("p")).find(
          (p) => p.textContent === "لا توجد منشورات بعد."
        );
        if (emptyMsg) emptyMsg.remove();

        if (!box.querySelector(`[data-post-id="${payload.new.id}"]`)) {
          box.prepend(createPostCard(payload.new));
        }
      }
    )
    .subscribe();
}

function initPostForm() {
  const form = document.getElementById("post-form");
  if (!form) return;

  const area = document.getElementById("content");
  const counter = document.getElementById("counter");
  const msg = document.getElementById("msg");

  function updateCounter() {
    if (counter && area) {
      counter.textContent = `${area.value.length} / 60`;
    }
  }

  area.addEventListener("input", updateCounter);
  updateCounter();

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
      browser_id: getBrowserId()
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

function initAuth() {
  const reqForm = document.getElementById("otp-request-form");
  const verForm = document.getElementById("otp-verify-form");
  if (!reqForm || !verForm) return;

  const emailIn = document.getElementById("auth-email");
  const tokenIn = document.getElementById("auth-token");
  const msg = document.getElementById("auth-msg");
  let currentEmail = "";

  reqForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    currentEmail = (emailIn?.value || "").trim();
    if (!currentEmail) return;

    if (msg) msg.textContent = "جاري إرسال الرمز...";
    const { error } = await db.auth.signInWithOtp({
      email: currentEmail,
      options: {
        emailRedirectTo: "https://alghandiemad.github.io/FleckWave/"
      }
    });

    if (error) {
      if (msg) msg.textContent = error.message;
      return;
    }

    verForm.style.display = "block";
    if (msg) msg.textContent = "تم إرسال الرمز إلى بريدك الإلكتروني.";
  });

  verForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const token = (tokenIn?.value || "").trim();
    if (!currentEmail || !token) return;

    if (msg) msg.textContent = "جاري التحقق...";
    const { error } = await db.auth.verifyOtp({
      email: currentEmail,
      token,
      type: "email"
    });

    if (error) {
      if (msg) msg.textContent = error.message;
      return;
    }

    location.href = "index.html";
  });
}

initFeed();
initPostForm();
initSettings();
initAuth();
