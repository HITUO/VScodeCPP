// client/js/markdown.js
export function renderMarkdown(text) {
  if (!text) return "";
  if (typeof window.marked === "undefined") {
    // marked CDN 加载失败时的降级
    return escapeHTML(text).replace(/\n/g, "<br>");
  }
  // marked 默认允许 HTML，但我们的内容都来自用户本地，风险可控
  // 如果你做多用户协作，务必配置 DOMPurify 净化
  return window.marked.parse(text, { breaks: true });
}

function escapeHTML(str) {
  return String(str ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );
}
