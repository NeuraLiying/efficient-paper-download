import {researchName} from "./research.js";
import {filename} from "./names.js";
import {readFolder, writeFolder} from "./folders.js";

const $ = id => document.getElementById(id);
const access = {mode:"readwrite"};
const prefs = await chrome.storage.local.get({style:"research", includeId:false});
const mode = ["full","brief"].includes(prefs.style) ? prefs.style : "research";
document.querySelector('[value="'+mode+'"]').checked = true;
const example = {
  title:"Supercharging Visual Generation: Observations, Insights, and Recipes for Scaling Diffusion Reinforcement Learning",
  authors:["Yang You"], institutions:["National University of Singapore"],
  abstract:"Scaling diffusion RL. Diffusion RL for visual generation."
};
$("includeId").checked = prefs.includeId;

let dir = null, enabled = false, granted = false, busy = false;

function message(text = "") {
  $("error").textContent = text;
  $("error").hidden = !text;
}
function preview() {
  const settings = {
    style: document.querySelector("[name=style]:checked").value,
    includeId: $("includeId").checked
  };
  const prefix = enabled && dir ? dir.name : "Chrome 默认下载目录";
  const id = "2612.26994v2";
  const name = settings.style==="research" ? researchName(example,id,settings) : filename(example.title,id,settings);
  $("preview").textContent = prefix + "/" + name;
  return settings;
}
function render() {
  $("enabled").checked = enabled;
  $("custom").hidden = !dir;
  $("folder").textContent = dir?.name || "";
  $("pick").textContent = enabled ? "更换文件夹…" : "更换并开启…";
  $("grant").hidden = !enabled || granted;
  $("hint").textContent = enabled
    ? "用插件图标下载时保存到下方文件夹。浏览器自带的下载按钮仍沿用 Chrome 设置。"
    : dir ? "当前使用 Chrome 默认下载目录。再次开启可沿用下方文件夹。"
          : "开启后可选择已有的论文文件夹。其他下载仍使用 Chrome 默认目录。";
  message(enabled && !granted ? "请重新授权文件夹，然后回到论文页再点一次插件图标。" : "");
  preview();
}
function disable(state) {
  for (const key of ["enabled","grant","pick","forget"]) $(key).disabled = state;
}
async function refresh() {
  if (busy) return;
  busy = true;
  disable(true);
  try {
    ({enabled, dir} = await readFolder());
    granted = enabled && dir && await dir.queryPermission(access).catch(() => "denied") === "granted";
    render();
  } catch {
    message("无法读取文件夹设置，请刷新后重试。");
  } finally {
    busy = false;
    disable(false);
  }
}
async function changeFolder(op) {
  if (busy) return;
  busy = true;
  disable(true);
  try {
    let next = dir;
    const enable = op !== "off" && op !== "forget";
    if (op === "forget") next = null;
    if (op === "pick" || (enable && !next)) {
      next = await window.showDirectoryPicker({id:"arxiv-papers", ...access});
    }
    if (enable && await next.requestPermission(access) !== "granted") throw new Error("permission");
    await writeFolder(next, enable);
    dir = next;
    enabled = enable;
    granted = enable;
    render();
    $("save").textContent = op === "forget" ? "已清除设置，文件未改动" : "保存位置已更新";
  } catch (error) {
    render();
    if (error.name !== "AbortError") message("更改未生效。请允许读写，或重新选择一个可用的文件夹。");
  } finally {
    disable(false);
    busy = false;
  }
}
$("enabled").onchange = () => changeFolder($("enabled").checked ? "on" : "off");
$("pick").onclick = () => changeFolder("pick");
$("forget").onclick = () => changeFolder("forget");
$("grant").onclick = () => changeFolder("on");
for (const input of document.querySelectorAll("[name=style],#includeId")) {
  input.onchange = async () => {
    try {
      await chrome.storage.local.set(preview());
      $("save").textContent = "命名设置已保存";
    } catch {
      $("save").textContent = "保存失败，请刷新后重试";
    }
  };
}
await refresh();
window.addEventListener("focus", refresh);
