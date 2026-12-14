// api.js

// 缓存：{ url -> { data, time } }
const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 分钟

/**
 * 带缓存和取消的 JSON 请求
 * @param {string} url
 * @param {{ signal?: AbortSignal }} options
 */
async function fetchJSON(url, { signal } = {}) {
  // 1. 命中缓存直接返回，不发请求
  const cached = cache.get(url);
  if (cached && Date.now() - cached.time < CACHE_TTL) {
    return cached.data;
  }

  // 2. 发请求（signal 用于外部取消）
  const res = await fetch(url, { signal });

  // 3. 错误分类：GitHub 会返回 JSON 错误信息，但一般网络错误没有 body
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      if (body.message) message = body.message;
    } catch {
      // 忽略 JSON 解析失败
    }
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }

  const data = await res.json();
  cache.set(url, { data, time: Date.now() });
  return data;
}

export function fetchUser(username, { signal } = {}) {
  return fetchJSON(
    `https://api.github.com/users/${encodeURIComponent(username)}`,
    { signal },
  );
}

export function fetchRepos(username, { signal } = {}) {
  return fetchJSON(
    `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=6`,
    { signal },
  );
}
