// Send an already-downloaded Blob via structured clone. No PDF bytes leave the browser.
export async function firstPage(blob) {
  if (!blob || blob.size>64000000 || !chrome.offscreen) return "";
  return navigator.locks.request("arxiv-read-header", async () => {
    const url = chrome.runtime.getURL("parser.html");
    const {port1,port2} = new MessageChannel();
    let timeout;
    try {
      if (!(await chrome.runtime.getContexts({documentUrls:[url]})).length) {
        await chrome.offscreen.createDocument({
          url, reasons:["WORKERS","BLOBS"], justification:"在本机用 PDF.js 读取已下载论文的首页机构署名"
        });
      }
      const pages = await self.clients.matchAll({type:"window",includeUncontrolled:true});
      const page = pages.find(p=>p.url===url);
      if (!page) return "";
      return await new Promise(resolve=>{
        timeout=setTimeout(()=>resolve(""),4000);
        port1.onmessage=e=>resolve(e.data);
        page.postMessage({type:"paper-header",blob},[port2]);
      });
    } finally {
      clearTimeout(timeout);
      port1.close();
      await chrome.offscreen.closeDocument().catch(()=>{});
    }
  }).catch(()=>"");
}
