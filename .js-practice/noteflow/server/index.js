// server/index.js
import express from "express";
import cors from "cors";
import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ---------- 1. 数据库初始化 ----------
const dataDir = path.join(__dirname, "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, "noteflow.db"));
db.pragma("journal_mode = WAL"); // 写入时读不阻塞，性能更好
db.pragma("synchronous = NORMAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    tags TEXT NOT NULL DEFAULT '[]',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS idx_notes_updated ON notes(updated_at);
`);

// ---------- 2. 行 <-> 对象 ----------
function rowToNote(row) {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    tags: JSON.parse(row.tags),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deleted: !!row.deleted,
  };
}
function noteToRow(note) {
  return {
    id: note.id,
    title: note.title || "",
    content: note.content || "",
    tags: JSON.stringify(note.tags || []),
    created_at: note.createdAt || Date.now(),
    updated_at: note.updatedAt || Date.now(),
    deleted: note.deleted ? 1 : 0,
  };
}

// ---------- 3. API ----------
const app = express();
app.use(cors());
app.use(express.json({ limit: "20mb" }));
app.use(express.static(path.join(__dirname, "..", "client")));

// 拉取自 since 之后的所有变更
app.get("/api/notes", (req, res) => {
  const since = Number(req.query.since || 0);
  const rows = db
    .prepare("SELECT * FROM notes WHERE updated_at > ? ORDER BY updated_at ASC")
    .all(since);
  res.json(rows.map(rowToNote));
});

// 批量 upsert：服务端会拒绝 updatedAt 比数据库更旧的行（LWW）
app.post("/api/notes", (req, res) => {
  const notes = Array.isArray(req.body?.notes) ? req.body.notes : [];
  const upsert = db.prepare(`
    INSERT INTO notes (id, title, content, tags, created_at, updated_at, deleted)
    VALUES (@id, @title, @content, @tags, @created_at, @updated_at, @deleted)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      content = excluded.content,
      tags = excluded.tags,
      updated_at = excluded.updated_at,
      deleted = excluded.deleted
    WHERE excluded.updated_at > notes.updated_at
  `);

  const tx = db.transaction((list) => {
    for (const note of list) {
      if (!note || !note.id) continue;
      upsert.run(noteToRow(note));
    }
  });
  tx(notes);

  res.json({ ok: true, count: notes.length });
});

// 搜索：标题 + 正文，LIKE 匹配（中文友好）
app.get("/api/search", (req, res) => {
  const q = (req.query.q || "").trim();
  if (!q) return res.json([]);
  const pattern = `%${q}%`;
  const rows = db
    .prepare(
      `SELECT * FROM notes
       WHERE deleted = 0 AND (title LIKE ? OR content LIKE ?)
       ORDER BY updated_at DESC LIMIT 50`,
    )
    .all(pattern, pattern);
  res.json(rows.map(rowToNote));
});

// ---------- 4. 启动 ----------
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n  🚀 NoteFlow 已启动 →  http://localhost:${PORT}\n`);
});
