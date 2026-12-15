// 注册 Service Worker（忽略失败）
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch((err) => {
    console.warn("SW 注册失败", err);
  });
}

// client/js/main.js
import { dbGetAll, dbPut, dbDelete } from "./db.js";
import { sync } from "./sync.js";
import { searchRemote } from "./api.js";
import { renderMarkdown } from "./markdown.js";

// ============== 1. 状态 ==============
const state = {
  notes: [], // 全部笔记（含已删除的，只在渲染列表时过滤）
  activeId: null, // 当前打开的笔记 id
  filter: "", // 本地搜索关键词
};

// ============== 2. 元素引用 ==============
const $ = (id) => document.getElementById(id);
const noteListEl = $("note-list");
const titleInput = $("note-title");
const contentInput = $("note-content");
const previewEl = $("note-preview");
const searchInput = $("search-input");
const newBtn = $("new-note");
const deleteBtn = $("delete-note");
const syncEl = $("sync-status");
const exportBtn = $("export-btn");
const importBtn = $("import-btn");
const importFile = $("import-file");

// ============== 3. 初始化 ==============
async function init() {
  state.notes = await dbGetAll();
  renderList();
  if (state.notes.length > 0) {
    selectNote(state.notes[0].id);
  }
  doSync();
}

// ============== 4. 工具 ==============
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

function debounce(fn, ms) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

// ============== 5. 渲染 ==============
function renderList() {
  let notes = state.notes.filter((n) => !n.deleted);
  if (state.filter) {
    const q = state.filter.toLowerCase();
    notes = notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q),
    );
  }
  notes.sort((a, b) => b.updatedAt - a.updatedAt);

  if (notes.length === 0) {
    noteListEl.innerHTML =
      '<div style="padding:20px;text-align:center;color:#9aa2ad;font-size:13px">没有笔记</div>';
    return;
  }

  noteListEl.innerHTML = notes
    .map((note) => {
      const title = note.title || "无标题";
      const preview = (note.content || "").slice(0, 60).replace(/\n/g, " ");
      const active = note.id === state.activeId ? "active" : "";
      return `
        <div class="note-item ${active}" data-id="${note.id}">
          <div class="note-title">${escapeHTML(title)}</div>
          <div class="note-preview">${escapeHTML(preview) || "空笔记"}</div>
        </div>
      `;
    })
    .join("");
}

function renderPreview() {
  previewEl.innerHTML = renderMarkdown(contentInput.value);
}

// ============== 6. 笔记操作 ==============
function newNote() {
  const now = Date.now();
  const note = {
    id: crypto.randomUUID(),
    title: "",
    content: "",
    tags: [],
    createdAt: now,
    updatedAt: now,
    deleted: false,
  };
  state.notes.unshift(note);
  dbPut(note);
  renderList();
  selectNote(note.id);
  titleInput.focus();
}

function selectNote(id) {
  const note = state.notes.find((n) => n.id === id && !n.deleted);
  if (!note) return;
  state.activeId = id;
  titleInput.value = note.title;
  contentInput.value = note.content;
  renderPreview();
  renderList();
}

async function deleteActiveNote() {
  if (!state.activeId) return;
  const note = state.notes.find((n) => n.id === state.activeId);
  if (!note) return;
  if (!confirm(`删除「${note.title || "无标题"}」？`)) return;

  // 软删除：标记 deleted=1，然后同步
  note.deleted = true;
  note.updatedAt = Date.now();
  await dbPut(note);

  // 切换到下一条笔记
  const next = state.notes
    .filter((n) => !n.deleted)
    .sort((a, b) => b.updatedAt - a.updatedAt)[0];

  if (next) {
    selectNote(next.id);
  } else {
    state.activeId = null;
    titleInput.value = "";
    contentInput.value = "";
    previewEl.innerHTML = "";
  }
  renderList();
  doSync();
}

// 保存当前笔记（防抖触发）
async function saveActive() {
  const note = state.notes.find((n) => n.id === state.activeId);
  if (!note) return;
  note.title = titleInput.value;
  note.content = contentInput.value;
  note.updatedAt = Date.now();
  await dbPut(note);
  renderList();
  doSync();
}

// ============== 7. 同步 ==============
async function doSync() {
  if (syncEl.textContent === "⏳") return;
  syncEl.textContent = "⏳";
  syncEl.title = "同步中…";
  try {
    await sync();
    syncEl.textContent = "✓";
    syncEl.title = `已同步 ${new Date().toLocaleTimeString()}`;
    state.notes = await dbGetAll();
    renderList();
  } catch (err) {
    syncEl.textContent = "⚠";
    syncEl.title = `同步失败：${err.message}`;
    console.error(err);
  }
}

// ============== 8. 事件绑定 ==============
newBtn.addEventListener("click", newNote);
deleteBtn.addEventListener("click", deleteActiveNote);

// 列表点击切换
noteListEl.addEventListener("click", (event) => {
  const item = event.target.closest(".note-item");
  if (!item) return;
  selectNote(item.dataset.id);
});

// 编辑 → 防抖保存
const saveDebounced = debounce(saveActive, 400);
titleInput.addEventListener("input", saveDebounced);
contentInput.addEventListener("input", () => {
  renderPreview(); // 预览立即更新（不防抖，保证手感）
  saveDebounced();
});

// 搜索：本地立即过滤 + 远程搜索（可选）
searchInput.addEventListener("input", (event) => {
  state.filter = event.target.value;
  renderList();
  // 如果输入 ≥ 2 字且本地无结果，尝试远程搜索
  if (
    state.filter.length >= 2 &&
    state.notes.filter(
      (n) =>
        !n.deleted &&
        (n.title.includes(state.filter) || n.content.includes(state.filter)),
    ).length === 0
  ) {
    searchRemote(state.filter)
      .then((remote) => {
        if (remote.length > 0) {
          // 简单展示：直接把远程结果合并进状态（实际项目应分开展示）
          state.notes = state.notes.concat(
            remote.filter((r) => !state.notes.some((n) => n.id === r.id)),
          );
          renderList();
        }
      })
      .catch(() => {});
  }
});

// 导出
exportBtn.addEventListener("click", async () => {
  const notes = await dbGetAll();
  const blob = new Blob([JSON.stringify(notes, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `noteflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

// 导入
importBtn.addEventListener("click", () => importFile.click());
importFile.addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    const imported = JSON.parse(text);
    if (!Array.isArray(imported)) throw new Error("文件格式不正确");

    let added = 0;
    for (const note of imported) {
      if (!note?.id) continue;
      const exists = state.notes.find((n) => n.id === note.id);
      if (!exists || (note.updatedAt || 0) > (exists.updatedAt || 0)) {
        await dbPut(note);
        added++;
      }
    }
    state.notes = await dbGetAll();
    renderList();
    if (state.notes.length > 0) selectNote(state.notes[0].id);
    doSync();
    alert(`导入成功，共合并 ${added} 条笔记`);
  } catch (err) {
    alert(`导入失败：${err.message}`);
  }
  importFile.value = "";
});

// 快捷键
document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "n") {
    event.preventDefault();
    newNote();
  }
  if ((event.ctrlKey || event.metaKey) && event.key === "s") {
    event.preventDefault();
    saveActive();
  }
});

// ============== 9. 启动 ==============
init();
