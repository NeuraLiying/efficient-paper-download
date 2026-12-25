import {filename} from "./names.js";

// Match only the byline, never the abstract, references or acknowledgements.
const aliases = [
  ["nus", "National University of Singapore|NUS"],
  ["ntu", "Nanyang Technological University"],
  ["hkust", "(?:The )?Hong Kong University of Science and Technology|HKUST"],
  ["hku", "(?:The )?University of Hong Kong|HKU"],
  ["cuhk", "(?:The )?Chinese University of Hong Kong|CUHK"],
  ["tsinghua", "Tsinghua University|清华大学"], ["pku","Peking University|北京大学"],
  ["sjtu","Shanghai Jiao Tong University|Shanghai Jiaotong University|SJTU"],
  ["zju","Zhejiang University|浙江大学"], ["ustc","University of Science and Technology of China|USTC"],
  ["fudan","Fudan University"], ["nju","Nanjing University"],
  ["sustech","Southern University of Science and Technology"],
  ["berkeley","University of California,? Berkeley|UC Berkeley|UCB"],
  ["ucla","University of California,? Los Angeles|UCLA"], ["ucsd","University of California,? San Diego|UCSD"],
  ["cmu","Carnegie Mellon University|CMU"], ["mit","Massachusetts Institute of Technology|MIT"],
  ["stanford","Stanford University|Stanford AI Lab|Stanford"], ["harvard","Harvard University"],
  ["princeton","Princeton University"], ["cornell","Cornell University"], ["nyu","New York University|NYU"],
  ["uiuc","University of Illinois (?:at )?Urbana[- ]Champaign|UIUC"],
  ["oxford","University of Oxford|Oxford University"], ["cambridge","University of Cambridge"],
  ["eth-zurich","ETH Z[uü]rich"], ["epfl","EPFL"], ["mila","Mila"],
  ["uw","University of Washington"], ["umich","University of Michigan"],
  ["klingai","Kling ?AI(?: Research)?"], ["bytedance","ByteDance(?: Seed)?"], ["kuaishou","Kuaishou(?: Technology)?"],
  ["deepmind","(?:Google )?DeepMind"], ["google","Google(?: Research| Brain| AI)?"], ["meta","Meta (?:AI|FAIR|Platforms|Superintelligence Labs)|Facebook AI Research"],
  ["openai","OpenAI"], ["anthropic","Anthropic"], ["microsoft","Microsoft(?: Research)?"],
  ["minimax","MiniMax(?:[- ]AI| Code)?"], ["deepseek","DeepSeek(?:[- ]AI)?"], ["moonshot","Moonshot AI"],
  ["alibaba","Alibaba(?: Group| Cloud)?"], ["tencent","Tencent(?: AI Lab)?"], ["huawei","Huawei"],
  ["baidu","Baidu"], ["nvidia","NVIDIA"], ["apple","Apple(?: Inc\\.?)?"], ["adobe","Adobe(?: Research)?"],
  ["amazon","Amazon(?: Web Services)?"], ["ibm","IBM(?: Research)?"], ["xai","xAI"]
];
const orgPatterns = aliases.map(([key,re])=>[key,new RegExp("(?<![a-z])(?:"+re+")(?![a-z])","ig")]);
const slug = s => (s.normalize("NFKC").toLowerCase().replace(/[’']/g,"").match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu)||[]).join("-");

export function firstInstitution(text) {
  const header = text.normalize("NFKC").split(/\b(?:abstract|introduction|corresponding authors?|keywords)\b/i)[0].slice(0,4200);
  const found = [];
  // Isolate the first numbered affiliation before looking up aliases.
  const numbered = header.match(/(?:^|[\s,;])(?:\[?1[.)\]:]?\s*)(?=[A-Z\u4e00-\u9fff])([^\n]{2,240}?)(?=\s+\[?2[.)\]:]?\s*[A-Z\u4e00-\u9fff]|\n|$)/m);
  const line = (numbered?.[1] || header).replace(/\s+/g," ");
  if (!numbered && /(?:^|\s)2[.\]:]?\s*(?:[A-Z][A-Za-z]{2,})/.test(line) &&
    !/(?:^|\s)1[.\]:]?\s*(?:[A-Z][A-Za-z]{2,})/.test(line)) return "";
  for (const [key,re] of orgPatterns) {
    for(const m of line.matchAll(re)) {
      const before = line[m.index-1] || "";
      const after = line.slice(m.index + m[0].length);
      if (/[.@/]/.test(before) || /^\.(?:com|org|edu|ai|sg|cn)/i.test(after)) continue;
      if (/^[a-z]+$/.test(m[0]) && m[0].length <= 4) continue;
      found.push({index:m.index,end:m.index+m[0].length,key});
    }
  }
  // Keep unlisted universities and research labs as readable short names.
  const proper = "[A-Z][\\p{L}’'-]+";
  const org = new RegExp('(?:University of (?:'+proper+' ){0,2}'+proper+'|(?:'+proper+' ){1,3}(?:University|Institute of Technology|Research Labs?))(?=[$ ,;•0-9.]|$)',"gu");
  for(const m of line.matchAll(org)) {
    if (/\b(?:University|Research) University\b/.test(m[0])) continue;
    if (found.some(x => x.index < m.index + m[0].length && x.end > m.index)) continue;
    const key = slug(m[0].replace(/^University of | University$|^The /g,""));
    if (key && key.length <= 36) found.push({index:m.index,end:m.index+m[0].length,key});
  }
  const first = found.sort((a,b)=>a.index-b.index || b.end-a.end)[0];
  if (!numbered && first && /\b(?:University|Research|Institute|Laboratories|College)\b[^;|]*[;|]/.test(line.slice(0,first.index))) return "";
  if (first) return first.key;
  if (numbered && /(?:University|Research|Institute|Laborator|Academy|College|\bAI\b)/.test(line)) {
    const org = line.split(/[,;|]/)[0].trim();
    if (org.length<48 && !/@/.test(org)) return slug(org).split("-").slice(0,3).join("-");
  }
  return "";
}

export function htmlHeader(html) {
  const source = html.match(/<article\b[^>]*>([\s\S]{0,60000})/i)?.[1] || "";
  return source.split(/class=["']ltx_abstract|<section\b/i)[0]
    .replace(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi," ")
    .replace(/<(?:svg|math|script|style)\b[^>]*>[\s\S]*?<\/(?:svg|math|script|style)>/gi," ")
    .replace(/<[^>]*>/g," ").replace(/&(?:nbsp|amp|#\d+);/g," ").replace(/\s+/g," ");
}

const terms = [
  [/\breinforcement learning (?:from|with) human feedback\b/gi,"RLHF"],
  [/\breinforcement learning (?:from|with) verifiable rewards\b/gi,"RLVR"],
  [/\breinforcement learning\b/gi,"RL"], [/\blarge language models?\b/gi,"LLM"],
  [/\bvision[- ]language models?\b/gi,"VLM"], [/\bchain[- ]of[- ]thought\b/gi,"CoT"],
  [/\bretrieval[- ]augmented generation\b/gi,"RAG"], [/\bmixture[- ]of[- ]experts\b/gi,"MoE"],
  [/\bdirect preference optimization\b/gi,"DPO"], [/\bgroup relative policy optimization\b/gi,"GRPO"],
  [/\btext[- ]to[- ]image\b/gi,"T2I"], [/\btext[- ]to[- ]video\b/gi,"T2V"]
];
function abbreviate(s) {
  for(const [pattern,replacement] of terms) s=s.replace(pattern,replacement);
  return s.replace(/\b([a-z]+)\s*\(\1s?\)/ig,"$1");
}
const generic = new Set(("a an the of for on with is are in to by from and or into beyond towards toward through via using how what why when can we do does as at this that our its all your you need about new more than high based " +
  "supercharging unlocking empowering understanding improving rethinking revisiting exploring unifying enhancing advancing observations insights recipes challenges opportunities lessons learned empirical study analysis survey review perspective overview comprehensive approach framework simple effective novel method methods leveraging enabling incentivizing eliciting elicits capability capabilities beat").split(" "));

// Prefer concise method names, repeated noun phrases, and terms that recur in the abstract.
export function keywords(title, abstract = "") {
  const body=slug(abbreviate(abstract)).split("-");
  const counts=new Map();
  for(const w of body) counts.set(w,(counts.get(w)||0)+1);
  const short = abbreviate(title);
  const chunks = short.split(/[:：,;!?]|\s[–—-]\s/).map(part=>part.trim()).filter(Boolean);
  const prefix = chunks[0] || "";
  const isName = chunks.length>1 && prefix.split(/\s+/).length<=3 &&
    (/\b(?:[A-Z]{2,}|\w+[a-z][A-Z]|\w+[-\d])/.test(prefix) || (prefix.split(/\s+/).length===1 && !generic.has(slug(prefix))));
  const candidates=[];
  for (const part of chunks.slice(isName ? 1 : 0)) {
    for (const phrase of part.split(/\b(?:for|with|via|using|from|through|on|towards?)\b/i)) {
    const raw = phrase.match(/[\p{L}\p{N}]+(?:[-.][\p{L}\p{N}]+)*/gu) || [];
    const tokens = raw.filter(t=>!generic.has(slug(t)));
    for(let i=0;i<tokens.length;i++) {
      const slice = tokens.slice(i,i+(isName ? 2 : 4));
      const keys = slice.map(slug);
      let score = i === 0 ? 0.6 : 0;
      for(let j=0;j<slice.length;j++) {
        const k = keys[j];
        score += Math.min(counts.get(k)||0,4)*0.65 + (/^[A-Z]{2,}|[a-z][A-Z]|[0-9]/.test(slice[j])?2:0);
        if (j && body.some((w,n)=>w===keys[j-1] && body[n+1]===k)) score+=2;
        if (!j && /^(scaling|training|alignment|reasoning|inference|distillation|compression|optimization)$/.test(k)) score+=1.6;
      }
      candidates.push({score,keys});
    }
    }
  }
  const ranked = candidates.sort((a,b)=>b.score-a.score)[0]?.keys || [];
  const key = isName ? [slug(prefix), ...ranked.slice(0,2)] : ranked;
  if (!isName && ranked.length===1 && !/^[a-z0-9-]{2,6}$/.test(ranked[0])) {
    const repeated = [...counts].filter(([w,n])=>n>=3 && w.length>3 && !generic.has(w) &&
      !/^(?:paper|model|models|results|propose|show|task|tasks|across|based|these|their|they|such|which|work|both|existing|experiments)$/.test(w))
      .sort((a,b)=>b[1]-a[1]).map(([w])=>w).find(w=>!ranked.includes(w));
    if (repeated) key.push(repeated);
  }
  return [...new Set(key)].join("-") || slug(title).split("-").slice(0,5).join("-");
}

export function researchName(meta,id,settings,header="") {
  if (!meta.title) return null;
  const last = meta.authors.at(-1) || "";
  const author = slug(last.replace(/\s*\([^)]*\)\s*$/,"")).split("-").slice(0,6).join("-");
  const org = firstInstitution(meta.institutions?.[0] || header);
  let topic = keywords(meta.title, meta.abstract);
  if (org && topic.startsWith(org+"-")) topic=topic.slice(org.length+1);
  if (org && topic===org) topic="";
  topic = topic.split("-").slice(0,4).join("-");
  const limit = (str,n) => {
    let out="";
    for (const c of str) {
      if(new TextEncoder().encode(out+c).length>n) break;
      out+=c;
    }
    return out.replace(/-+$/,"");
  };
  const fields = [limit(org,36),limit(topic,72),limit(author,48)].filter(Boolean);
  return filename(fields.join("-"),id,{style:"full",includeId:settings.includeId});
}
