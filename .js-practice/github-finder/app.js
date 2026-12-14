// app.js
import { fetchUser, fetchRepos } from "./api.js";

// ===== 1. 全局状态 =====
const state = {
  query: "",
  user: null,
  repos: [],
  loading: false,
  error: null,
  favorites: JSON.parse(localStorage.getItem("gh-favorites") || "[]"),
};

// ===== 2. 元素引用 =====
const input = document.getElementById("search-input");
const resultEl = document.getElementById("result");
const favoritesEl = document.getElementById("favorites-list");
const themeBtn = document.getElementById("theme-toggle");

// ===== 3. 防抖 =====
function debounce(fn, delay) {
  let timer = null;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

// ===== 4. 竞态控制：用递增序号标记请求 =====
let currentController = null;
let requestSeq = 0;

async function searchUser(username) {
  // 4.1 取消上一个请求
  currentController?.abort();
  currentController = new AbortController();
  const { signal } = currentController;
  const seq = ++requestSeq;

  // 4.2 空查询：清空结果
  if (!username.trim()) {
    state.query = "";
    state.user = null;
    state.repos = [];
    state.loading = false;
    state.error = null;
    render();
    return;
  }

  state.query = username;
  state.loading = true;
  state.error = null;
  state.user = null;
  state.repos = [];
  render();

  try {
    // 4.3 并发请求：用户信息 + 仓库
    const [user, repos] = await Promise.all([
      fetchUser(username, { signal }),
      fetchRepos(username, { signal }),
    ]);

    // 4.4 竞态检查：如果这已不是最新请求，忽略结果
    if (seq !== requestSeq) return;

    state.user = user;
    state.repos = repos;
    state.loading = false;
    render();
  } catch (err) {
    // 4.5 主动取消的请求不算错误
    if (err.name === "AbortError") return;
    if (seq !== requestSeq) return;

    state.loading = false;
    state.user = null;
    state.repos = [];

    if (err.status === 404) {
      state.error = `找不到用户 "${username}"`;
    } else if (err.status === 403) {
      state.error = "请求过于频繁，请稍后再试";
    } else {
      state.error = `加载失败：${err.message}`;
    }
    render();
  }
}

// 输入防抖：用户停止输入 400ms 后才真正搜索
const debouncedSearch = debounce((value) => searchUser(value), 400);

input.addEventListener("input", (event) => {
  debouncedSearch(event.target.value);
});

// ===== 5. 转义 HTML：防止用户数据中的特殊字符破坏结构 =====
function escapeHTML(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ===== 6. 骨架屏 =====
function renderSkeleton() {
  return `
    <div class="card skeleton-card">
      <div class="skeleton skeleton-avatar"></div>
      <div style="flex:1">
        <div class="skeleton skeleton-line" style="width:50%"></div>
        <div class="skeleton skeleton-line" style="width:30%"></div>
        <div class="skeleton skeleton-line" style="width:90%"></div>
        <div class="skeleton skeleton-line" style="width:70%"></div>
      </div>
    </div>
  `;
}

// ===== 7. 用户卡片 =====
function renderUserCard(user) {
  const isFav = state.favorites.includes(user.login);
  const bio = user.bio ? `<p class="bio">${escapeHTML(user.bio)}</p>` : "";
  return `
    <div class="card user-card">
      <img src="${escapeHTML(user.avatar_url)}" alt="${escapeHTML(user.login)}" />
      <div class="info">
        <p class="name">${escapeHTML(user.name || user.login)}</p>
        <p class="login">@${escapeHTML(user.login)}</p>
        ${bio}
        <div class="stats">
          <span><strong>${user.public_repos}</strong> 仓库</span>
          <span><strong>${user.followers}</strong> 关注者</span>
          <span><strong>${user.following}</strong> 关注中</span>
        </div>
      </div>
      <button class="fav-btn ${isFav ? "active" : ""}" data-login="${escapeHTML(user.login)}">
        ${isFav ? "已收藏" : "收藏"}
      </button>
    </div>
  `;
}

// ===== 8. 仓库列表 =====
function renderRepos(repos) {
  if (!repos.length) return "";
  const items = repos
    .map(
      (repo) => `
        <a class="repo" href="${escapeHTML(repo.html_url)}" target="_blank" rel="noopener">
          <div class="title">${escapeHTML(repo.name)}</div>
          ${repo.description ? `<p class="desc">${escapeHTML(repo.description)}</p>` : ""}
          <div class="meta">⭐ ${repo.stargazers_count} · ${escapeHTML(repo.language || "未标注")}</div>
        </a>
      `,
    )
    .join("");
  return `<div class="card"><h2>最近更新的仓库</h2>${items}</div>`;
}

// ===== 9. 主渲染函数 =====
function render() {
  // 9.1 结果区
  if (state.loading) {
    resultEl.innerHTML = renderSkeleton();
  } else if (state.error) {
    resultEl.innerHTML = `<div class="state error">${escapeHTML(state.error)}</div>`;
  } else if (state.user) {
    resultEl.innerHTML = renderUserCard(state.user) + renderRepos(state.repos);
  } else if (state.query) {
    // 有查询但无结果（比如刚输入完，等待防抖）
    resultEl.innerHTML = "";
  } else {
    resultEl.innerHTML = `<div class="state">输入用户名开始搜索</div>`;
  }

  // 9.2 收藏区
  if (state.favorites.length === 0) {
    favoritesEl.innerHTML = `<div class="state" style="padding:8px 0">还没有收藏</div>`;
  } else {
    favoritesEl.innerHTML = state.favorites
      .map(
        (login) => `
          <span class="fav-chip" data-login="${escapeHTML(login)}">
            ${escapeHTML(login)}
            <span class="remove" data-remove="${escapeHTML(login)}">×</span>
          </span>
        `,
      )
      .join("");
  }
}

// ===== 10. 收藏按钮（事件委托） =====
resultEl.addEventListener("click", (event) => {
  const btn = event.target.closest(".fav-btn");
  if (!btn) return;
  const login = btn.dataset.login;
  toggleFavorite(login);
});

function toggleFavorite(login) {
  const idx = state.favorites.indexOf(login);
  if (idx >= 0) {
    state.favorites.splice(idx, 1);
  } else {
    state.favorites.push(login);
  }
  localStorage.setItem("gh-favorites", JSON.stringify(state.favorites));
  render();
}

// ===== 11. 收藏区：点击查看 / 点击删除 =====
favoritesEl.addEventListener("click", (event) => {
  // 删除
  const removeEl = event.target.closest("[data-remove]");
  if (removeEl) {
    event.stopPropagation(); // 阻止冒泡到 chip
    toggleFavorite(removeEl.dataset.remove);
    return;
  }
  // 点击 chip 直接搜索
  const chip = event.target.closest(".fav-chip");
  if (chip) {
    const login = chip.dataset.login;
    input.value = login;
    searchUser(login);
  }
});

// ===== 12. 主题切换 =====
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeBtn.textContent = theme === "dark" ? "☀️" : "🌙";
  localStorage.setItem("gh-theme", theme);
}

themeBtn.addEventListener("click", () => {
  const current =
    document.documentElement.getAttribute("data-theme") || "light";
  applyTheme(current === "dark" ? "light" : "dark");
});

// ===== 13. 启动 =====
applyTheme(localStorage.getItem("gh-theme") || "light");
render();
