// client/js/api.js
async function request(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function pullNotes(since = 0) {
  return request(`/api/notes?since=${since}`);
}

export function pushNotes(notes) {
  return request("/api/notes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ notes }),
  });
}

export function searchRemote(q) {
  return request(`/api/search?q=${encodeURIComponent(q)}`);
}
