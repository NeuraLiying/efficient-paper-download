// A directory handle is structured-cloneable in IndexedDB, not in chrome.storage.
async function directoryRecord(mode, operation) {
  const db = await new Promise((resolve, reject) => {
    const open = indexedDB.open("arxiv-folders", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("folders");
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("folders", mode);
      const req = operation(tx.objectStore("folders"));
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function readFolder() {
  return (await directoryRecord("readonly", store => store.get("papers"))) ||
    {enabled:false, dir:null};
}
export const writeFolder = (dir, enabled) => directoryRecord("readwrite", store =>
  dir ? store.put({dir, enabled}, "papers") : store.delete("papers"));

// Serialize concurrent saves across tabs. Never open an existing paper for writing.
export async function savePdf(dir, name, blob) {
  const header = await blob.slice(0, 1024).text();
  if (!header.includes("%PDF-")) throw new Error("Invalid PDF");
  return navigator.locks.request("arxiv-pdf-save", async () => {
    for (let n = 0; n < 10000; n++) {
      const candidate = n ? name.slice(0,-4) + " (" + n + ").pdf" : name;
      try {
        await dir.getFileHandle(candidate);
        continue;
      } catch (err) {
        if (err.name === "TypeMismatchError") continue;
        if (err.name !== "NotFoundError") throw err;
      }
      const file = await dir.getFileHandle(candidate, {create: true});
      const stream = await file.createWritable({mode: "exclusive"});
      try {
        if ((await file.getFile()).size !== 0) {
          await stream.abort();
          continue;
        }
        await stream.write(blob);
        await stream.close();
        return candidate;
      } catch (error) {
        await stream.abort().catch(() => {});
        throw error;
      }
    }
    throw new Error("Too many duplicates");
  });
}
