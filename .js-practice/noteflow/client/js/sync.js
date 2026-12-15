// client/js/sync.js
import { pullNotes, pushNotes } from "./api.js";
import { dbGetAll, dbPut } from "./db.js";

let syncing = false; // 防止并发同步
let pending = false; // 同步中又有新请求 → 结束后再跑一次

/**
 * 双向同步
 * 返回 { pushed, pulled, total }
 */
export async function sync() {
  if (syncing) {
    pending = true;
    return null;
  }
  syncing = true;
  try {
    const localNotes = await dbGetAll();

    // 1. 推送：全部本地笔记提交。服务端会拒绝过期的。
    if (localNotes.length > 0) {
      await pushNotes(localNotes);
    }

    // 2. 拉取：全量拉回。个人笔记量级下完全没问题。
    const remoteNotes = await pullNotes(0);

    // 3. 合并：本地没有的、或服务端更新的 → 写入本地
    const localMap = new Map(localNotes.map((n) => [n.id, n]));
    for (const remote of remoteNotes) {
      const local = localMap.get(remote.id);
      if (!local || remote.updatedAt > local.updatedAt) {
        await dbPut(remote);
      }
    }

    const merged = await dbGetAll();
    return {
      pushed: localNotes.length,
      pulled: remoteNotes.length,
      total: merged.length,
    };
  } finally {
    syncing = false;
    if (pending) {
      pending = false;
      queueMicrotask(() => sync()); // 下一帧再跑一次
    }
  }
}
