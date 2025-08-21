// Подключение Supabase
const SUPABASE_URL = "https://lnplybzjcgqrjbmdrqqm.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxucGx5YnpqY2dxcmpibWRycXFtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU3NjI1MTQsImV4cCI6MjA3MTMzODUxNH0.4YZeW6u68N0rDkQUfYgX0GBuoTy_ax3wmFGxwo7uCqA";
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Элементы
const loginBtn = document.getElementById("login-btn");
const signupBtn = document.getElementById("signup-btn");
const logoutBtn = document.getElementById("logout-btn");
const authSection = document.getElementById("auth-section");
const authForm = document.getElementById("auth-form");
const authTitle = document.getElementById("auth-title");
const closeAuth = document.getElementById("close-auth");

const postSection = document.getElementById("post-section");
const postForm = document.getElementById("post-form");
const feed = document.getElementById("feed");

let authMode = "login"; // login | signup

// Открыть окна входа/регистрации
loginBtn.onclick = () => openAuth("login");
signupBtn.onclick = () => openAuth("signup");
closeAuth.onclick = () => authSection.classList.add("hidden");

function openAuth(mode) {
  authMode = mode;
  authTitle.textContent = mode === "login" ? "Вход" : "Регистрация";
  authSection.classList.remove("hidden");
}

// Обработка формы входа/регистрации
authForm.onsubmit = async (e) => {
  e.preventDefault();
  const email = document.getElementById("auth-email").value;
  const password = document.getElementById("auth-password").value;

  let result;
  if (authMode === "login") {
    result = await supabase.auth.signInWithPassword({ email, password });
  } else {
    result = await supabase.auth.signUp({ email, password });
  }

  if (result.error) {
    alert("Ошибка: " + result.error.message);
  } else {
    authSection.classList.add("hidden");
    checkAuth();
  }
};

// Проверка авторизации
async function checkAuth() {
  const { data } = await supabase.auth.getUser();
  if (data.user) {
    loginBtn.style.display = "none";
    signupBtn.style.display = "none";
    logoutBtn.style.display = "inline-block";
    postSection.style.display = "block";
    loadFeed();
  } else {
    loginBtn.style.display = "inline-block";
    signupBtn.style.display = "inline-block";
    logoutBtn.style.display = "none";
    postSection.style.display = "none";
    feed.innerHTML = "";
  }
}

// Выход
logoutBtn.onclick = async () => {
  await supabase.auth.signOut();
  checkAuth();
};

// Публикация поста
postForm.onsubmit = async (e) => {
  e.preventDefault();
  const user = (await supabase.auth.getUser()).data.user;
  if (!user) return alert("Войдите сначала");

  const file = document.getElementById("post-video").files[0];
  const content = document.getElementById("post-content").value;
  const fileName = `${user.id}_${Date.now()}_${file.name}`;

  // Загрузка видео
  const { error: uploadError } = await supabase.storage.from("videos").upload(fileName, file);
  if (uploadError) return alert("Ошибка загрузки: " + uploadError.message);

  const { data: publicUrl } = supabase.storage.from("videos").getPublicUrl(fileName);

  // Сохраняем пост
  const { error: insertError } = await supabase.from("posts").insert({
    user_id: user.id,
    content: content,
    video_url: publicUrl.publicUrl
  });

  if (insertError) {
    alert("Ошибка сохранения поста: " + insertError.message);
  } else {
    document.getElementById("post-form").reset();
    loadFeed();
  }
};

// Загрузка ленты
async function loadFeed() {
  const { data: posts, error } = await supabase
    .from("posts")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    feed.innerHTML = "Ошибка загрузки ленты";
    return;
  }

  feed.innerHTML = "";
  posts.forEach(post => {
    const div = document.createElement("div");
    div.className = "post";
    div.innerHTML = `
      <p>${post.content}</p>
      <video controls src="${post.video_url}"></video>
    `;
    feed.appendChild(div);
  });
}

// При загрузке
checkAuth();