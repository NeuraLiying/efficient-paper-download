import {getDocument, GlobalWorkerOptions} from "./vendor/pdf.min.mjs";
GlobalWorkerOptions.workerSrc = chrome.runtime.getURL("vendor/pdf.worker.min.mjs");

async function byline(blob) {
  const task = getDocument({data:await blob.arrayBuffer(), isEvalSupported:false,
    useWasm:false, disableFontFace:true, useSystemFonts:false, verbosity:0});
  try {
    const page = await (await task.promise).getPage(1);
    const items = (await page.getTextContent()).items;
    let header = "", y;
    for (const item of items) {
      if (!item.str || Math.abs(item.transform[1]) > Math.abs(item.transform[0])) continue;
      const next = item.transform[5];
      if (y != null && Math.abs(next-y)>7) header+="\n";
      header+=item.str+" ";
      y=next;
      if(header.length>5000) break;
    }
    return header;
  } finally {
    await task.destroy();
  }
}

navigator.serviceWorker.addEventListener("message", event => {
  if (event.data?.type !== "paper-header" || !event.ports[0]) return;
  const port = event.ports[0];
  byline(event.data.blob).then(header=>port.postMessage(header),()=>port.postMessage(""));
});
