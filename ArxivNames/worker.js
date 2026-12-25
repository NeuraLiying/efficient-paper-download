import {readFolder, savePdf} from "./folders.js";
import {paperFromUrl, pdfFromItem, metadata, filename} from "./names.js";

import {firstInstitution, researchName, htmlHeader} from "./research.js";
import {firstPage} from "./header.js";

const pending = new Map();
function metaFor(id) {
  if (!pending.has(id)) {
    const task = (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      try {
        const response = await fetch("https://arxiv.org/abs/" + id, {
          credentials: "omit", signal: controller.signal, redirect: "error"
        });
        if (!response.ok) return null;
        return metadata(await response.text());
      } finally {
        clearTimeout(timeout);
        pending.delete(id);
      }
    })();
    pending.set(id, task.catch(()=>null));
  }
  return pending.get(id);
}

const preferences = () => chrome.storage.local.get({
  style: "research", includeId: false
});

async function onlineHeader(id) {
  try {
    const response = await fetch("https://arxiv.org/html/" + id, {
      credentials:"omit", redirect:"follow", signal:AbortSignal.timeout(3800)
    });
    if (!response.ok || new URL(response.url).hostname !== "arxiv.org") return "";
    const reader=response.body.getReader();
    const decoder=new TextDecoder();
    let text="";
    try {
      while(text.length<192000) {
        const {value,done}=await reader.read();
        if(done) break;
        text+=decoder.decode(value,{stream:true});
        if (text.includes('class="ltx_abstract') || text.includes("<section ")) break;
      }
    } finally {
      reader.cancel().catch(()=>{});
    }
    return htmlHeader(text);
  } catch { return ""; }
}

async function nameFor(id, settings, blob=null, metaPromise=metaFor(id)) {
  const info = await metaPromise;
  if (!info?.title) return null;
  if (settings.style==="full" || settings.style==="brief") return filename(info.title,id,settings);
  try {
    let header="";
    if (!info.institutions.length) {
      if (blob) {
        const text = await firstPage(blob);
        const flat = text.replace(/\s+/g," ").trim();
        const title = info.title.replace(/\s+/g," ").trim();
        header = flat.toLowerCase().startsWith(title.toLowerCase()) ? flat.slice(title.length) : text;
        // Prefer the byline after the author list, not model names in the paper title.
        const last = info.authors.at(-1);
        const pos = last ? text.indexOf(last) : -1;
        if (pos>=0 && pos<1600 && !/\babstract\b/i.test(text.slice(0,pos))) {
          const after = text.slice(pos+last.length);
          if (/\b(?:University|Institute|School|College|Lab|Research)\b|(?:^|\s)1\s*[A-Z]/.test(after.split(/\bAbstract\b/i)[0]) || firstInstitution(after)) header=after;
        }
      }
      if (!firstInstitution(header)) header=await onlineHeader(id);
    }
    return researchName(info,id,settings,header);
  } catch {
    return filename(info.title,id,settings);
  }
}

const originalName = id => id.replace("/", "-") + ".pdf";

// Register during worker startup. Chrome requires a synchronous true for async suggestions.
chrome.downloads.onDeterminingFilename.addListener((item, suggest) => {
  const paper = pdfFromItem(item);
  if (!paper) {
    suggest();
    return;
  }
  preferences().then(settings => nameFor(paper.id, settings)).then(name => {
    if (name) suggest({filename: name, conflictAction: "uniquify"});
    else suggest();
  }, () => suggest());
  return true;
});

async function status(tabId, text, title, color) {
  await Promise.all([
    chrome.action.setBadgeBackgroundColor({tabId, color}),
    chrome.action.setBadgeText({tabId, text}),
    chrome.action.setTitle({tabId, title})
  ]).catch(() => {});
}

const busy = new Set();
chrome.action.onClicked.addListener(async tab => {
  const paper = paperFromUrl(tab.url);
  if (!paper) {
    await chrome.runtime.openOptionsPage();
    return;
  }
  const tabId = tab.id;
  if (busy.has(tabId)) return;
  busy.add(tabId);
  try {
    await status(tabId, "…", "正在发起下载", "#475569");
    const {enabled, dir} = await readFolder();
    const url = "https://arxiv.org/pdf/" + paper.id;
    if (enabled) {
      const settings = await preferences();
      if (!dir || await dir.queryPermission({mode:"readwrite"}) !== "granted") {
        await status(tabId, "!", "请在选项中重新授权文件夹后再下载", "#ab3641");
        await chrome.runtime.openOptionsPage();
        return;
      }
      await status(tabId, "…", "正在保存到 " + dir.name, "#475569");
      const [response, info] = await Promise.all([
        fetch(url, {credentials:"omit", redirect:"error", signal:AbortSignal.timeout(120000)}),
        metaFor(paper.id)
      ]);
      if (!response.ok || response.status === 206) throw new Error("PDF unavailable");
      const blob = await response.blob();
      const name = await nameFor(paper.id, settings, blob, info);
      const saved = await savePdf(dir, name || originalName(paper.id), blob);
      await status(tabId, "✓", "已保存到 " + dir.name + "/" + saved, "#11695f");
      return;
    }
    await chrome.downloads.download({url, conflictAction: "uniquify"});
    await status(tabId, "", "下载并命名 arXiv PDF", "#11695f");
  } catch {
    await status(tabId, "!", "未能保存，请检查网络、文件夹及写入权限后重试", "#ab3641");
  } finally {
    busy.delete(tabId);
  }
});
