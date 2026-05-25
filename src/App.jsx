import { useState, useRef, useEffect, useCallback } from "react";

/* ─────────────────────────────────────────
   TRANSLATIONS
───────────────────────────────────────── */
const LANG = {
  zh: {
    appName:"MEMENTO", appSub:"多模型对话网关",
    newChat:"新建对话", chat:"对话", apis:"接口", settings:"设置",
    addApi:"添加接口", editApi:"编辑接口",
    apiName:"名称", apiEndpoint:"地址", apiKey:"密钥",
    apiType:"协议", modelList:"模型列表（每行一个）",
    save:"保存", cancel:"取消", delete:"删除",
    delApiConfirm:"确认删除此接口？",
    delConvConfirm:"删除此对话？",
    noApi:"尚未配置接口", addFirst:"点击「添加接口」开始配置",
    noConv:"暂无历史对话",
    msgPlaceholder:"输入消息 — Enter 发送，Shift+Enter 换行",
    namePlaceholder:"例：本地 Ollama",
    endpointPlaceholder:"https://api.anthropic.com 或 http://localhost:11434",
    keyPlaceholder:"无需密钥则留空",
    modelPlaceholder:"claude-sonnet-4-20250514\ngpt-4o\nllama3",
    defaultModelLabel:"默认模型",
    upload:"附件", send:"发送", thinking:"处理中",
    errFailed:"请求失败", errNoApi:"请先配置接口",
    typeOpenAI:"OpenAI 兼容", typeAnthropic:"Anthropic", typeGemini:"Gemini",
    themeLabel:"外观模式", langLabel:"显示语言",
    thLight:"浅色", thDark:"深色", thSystem:"跟随系统",
    langZh:"中文", langEn:"English",
    keyHint:"密钥仅存储于本地浏览器，不经过任何服务器中转",
    convTitle:"新对话", clearAll:"清空全部对话",
    aboutDesc:"支持 Anthropic、OpenAI 兼容及 Gemini 接口，并可接入本地 Ollama 等自托管模型。",
    dropHint:"拖拽文件至此处上传",
    dataLabel:"本地数据",
    convStored:"条对话已存储于本地",
  },
  en: {
    appName:"MEMENTO", appSub:"Multi-Model Chat Gateway",
    newChat:"New Chat", chat:"Chat", apis:"APIs", settings:"Settings",
    addApi:"Add API", editApi:"Edit API",
    apiName:"Name", apiEndpoint:"Endpoint", apiKey:"API Key",
    apiType:"Type", modelList:"Models (one per line)",
    save:"Save", cancel:"Cancel", delete:"Delete",
    delApiConfirm:"Delete this API?",
    delConvConfirm:"Delete this conversation?",
    noApi:"No APIs configured", addFirst:"Click 'Add API' to begin",
    noConv:"No conversation history",
    msgPlaceholder:"Type a message — Enter to send, Shift+Enter for newline",
    namePlaceholder:"e.g. Local Ollama",
    endpointPlaceholder:"https://api.anthropic.com or http://localhost:11434",
    keyPlaceholder:"Leave blank if not required",
    modelPlaceholder:"claude-sonnet-4-20250514\ngpt-4o\nllama3",
    defaultModelLabel:"Default model",
    upload:"Attach", send:"Send", thinking:"Processing",
    errFailed:"Request failed", errNoApi:"Please configure an API first",
    typeOpenAI:"OpenAI Compatible", typeAnthropic:"Anthropic", typeGemini:"Gemini",
    themeLabel:"Appearance", langLabel:"Language",
    thLight:"Light", thDark:"Dark", thSystem:"System",
    langZh:"中文", langEn:"English",
    keyHint:"Keys stored locally only — never sent to any server",
    convTitle:"New Chat", clearAll:"Clear all conversations",
    aboutDesc:"Supports Anthropic, OpenAI-compatible, and Gemini APIs. Also works with local models via Ollama.",
    dropHint:"Drop files here to attach",
    dataLabel:"Local Data",
    convStored:"conversations stored locally",
  },
};

/* ─────────────────────────────────────────
   SWISS INTERNATIONAL STYLE TOKENS
   Palette: black / white / red — nothing else
   Form: zero radius, hard edges, strong rules
───────────────────────────────────────── */
const RED   = "#D0021B";
const RED_D = "#FF2D3A";   // brighter red for dark mode

const THEMES = {
  light: {
    bg:          "#F2F2F0",
    surface:     "#FFFFFF",
    surfaceAlt:  "#EBEBEA",
    rule:        "#C8C8C6",
    ruleStrong:  "#1A1A1A",
    text:        "#1A1A1A",
    textSub:     "#5A5A58",
    textMuted:   "#9A9A98",
    accent:      RED,
    accentFg:    "#FFFFFF",
    accentLight: "#D0021B14",
    userBg:      "#1A1A1A",
    userFg:      "#FFFFFF",
    aiBg:        "#EBEBEA",
    aiFg:        "#1A1A1A",
    dangerFg:    RED,
    dangerBg:    "#D0021B0F",
    inv:         "#1A1A1A",
    invFg:       "#FFFFFF",
  },
  dark: {
    bg:          "#0E0E0E",
    surface:     "#161616",
    surfaceAlt:  "#1F1F1F",
    rule:        "#2E2E2E",
    ruleStrong:  "#E8E8E6",
    text:        "#E8E8E6",
    textSub:     "#7A7A78",
    textMuted:   "#3E3E3C",
    accent:      RED_D,
    accentFg:    "#FFFFFF",
    accentLight: "#FF2D3A14",
    userBg:      "#E8E8E6",
    userFg:      "#0E0E0E",
    aiBg:        "#1F1F1F",
    aiFg:        "#E8E8E6",
    dangerFg:    RED_D,
    dangerBg:    "#FF2D3A10",
    inv:         "#E8E8E6",
    invFg:       "#0E0E0E",
  },
};

function useTheme(pref) {
  const [sysDark, setSysDark] = useState(false);
  useEffect(() => {
    try {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      setSysDark(mq.matches);
      const h = (e) => setSysDark(e.matches);
      mq.addEventListener("change", h);
      return () => mq.removeEventListener("change", h);
    } catch (_) {}
  }, []);
  const dark = pref === "dark" ? true : pref === "light" ? false : sysDark;
  return dark ? THEMES.dark : THEMES.light;
}

/* ─────────────────────────────────────────
   CONSTANTS & HELPERS
───────────────────────────────────────── */
const TYPE_TAG = { anthropic:"ANTHROPIC", openai:"OPENAI", gemini:"GEMINI" };
const TYPE_HUE = { anthropic:"#C0790A", openai:"#0F9E6E", gemini:"#2563EB" };

const DEFAULT_APIS = [
  { id:"anth-0", name:"Anthropic Claude", endpoint:"https://api.anthropic.com", key:"", type:"anthropic", models:["claude-sonnet-4-20250514","claude-haiku-4-5-20251001"], defaultModel:"claude-sonnet-4-20250514" },
  { id:"oai-0",  name:"OpenAI",           endpoint:"https://api.openai.com",    key:"", type:"openai",    models:["gpt-4o","gpt-4o-mini"],                                  defaultModel:"gpt-4o" },
];

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function fileToBase64(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result.split(",")[1]);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}
const safeLS  = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } };
const saveLS  = (k, v)  => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
const trunc   = (s, n = 36) => !s ? "" : s.length > n ? s.slice(0, n) + "…" : s;

/* ─────────────────────────────────────────
   API CALLERS  (logic unchanged)
───────────────────────────────────────── */
async function callOpenAI(api, model, history, text, payloads) {
  const content = [];
  if (text) content.push({ type:"text", text });
  for (const { file, base64, mime } of payloads)
    file.type.startsWith("image/")
      ? content.push({ type:"image_url", image_url:{ url:`data:${mime};base64,${base64}` } })
      : content.push({ type:"text", text:`[Attached: ${file.name}]` });
  const msgs = history.map((m) => ({ role:m.role, content:m.content }));
  msgs.push({ role:"user", content });
  const r = await fetch(`${api.endpoint.replace(/\/$/,"")}/v1/chat/completions`, {
    method:"POST",
    headers:{ "Content-Type":"application/json", Authorization:`Bearer ${api.key}` },
    body:JSON.stringify({ model, messages:msgs, max_tokens:2048 }),
  });
  const d = await r.json();
  if (d.error) throw new Error(d.error.message);
  return d.choices?.[0]?.message?.content || "";
}

async function callAnthropic(api, model, history, text, payloads) {
  const content = [];
  for (const { file, base64, mime } of payloads)
    file.type.startsWith("image/")
      ? content.push({ type:"image", source:{ type:"base64", media_type:mime, data:base64 } })
      : content.push({ type:"document", source:{ type:"base64", media_type:"application/pdf", data:base64 } });
  if (text) content.push({ type:"text", text });
  const msgs = history.map((m) => ({ role:m.role, content:m.content }));
  msgs.push({ role:"user", content });
  const r = await fetch(`${api.endpoint.replace(/\/$/,"")}/v1/messages`, {
    method:"POST",
    headers:{ "Content-Type":"application/json", "x-api-key":api.key, "anthropic-version":"2023-06-01", "anthropic-dangerous-direct-browser-access":"true" },
    body:JSON.stringify({ model, max_tokens:2048, messages:msgs }),
  });
  const d = await r.json();
  if (d.error) throw new Error(d.error.message);
  return d.content?.[0]?.text || "";
}

async function callGemini(api, model, history, text, payloads) {
  const parts = [];
  if (text) parts.push({ text });
  for (const { base64, mime } of payloads) parts.push({ inlineData:{ mimeType:mime, data:base64 } });
  const r = await fetch(`${api.endpoint.replace(/\/$/,"")}/v1beta/models/${model}:generateContent?key=${api.key}`, {
    method:"POST", headers:{ "Content-Type":"application/json" },
    body:JSON.stringify({ contents:[{ parts }] }),
  });
  const d = await r.json();
  if (d.error) throw new Error(d.error.message);
  return d.candidates?.[0]?.content?.parts?.[0]?.text || "";
}

const dispatchCall = (api, model, history, text, payloads) =>
  api.type === "anthropic" ? callAnthropic(api, model, history, text, payloads)
  : api.type === "gemini"  ? callGemini(api, model, history, text, payloads)
  : callOpenAI(api, model, history, text, payloads);

/* ─────────────────────────────────────────
   SWISS PRIMITIVES
   No border-radius. Hard edges. Red accent.
   All-caps labels. Strict grid.
───────────────────────────────────────── */

// Thin rule line used as separator
const Rule = ({ th, vertical, size = 1, color }) => (
  <div style={vertical
    ? { width:size, alignSelf:"stretch", background:color || th.rule, flexShrink:0 }
    : { height:size, background:color || th.rule, flexShrink:0 }}
  />
);

// Uppercase label — the Swiss typographic workhorse
const Label = ({ children, th, size=10, color, spacing="0.12em", style={} }) => (
  <span style={{ fontSize:size, letterSpacing:spacing, textTransform:"uppercase",
    color:color||th.textMuted, fontWeight:400, ...style }}>{children}</span>
);

// Primary action button — solid red fill
function Btn({ children, onClick, disabled, style={}, th }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      fontFamily:"inherit", cursor:disabled?"not-allowed":"pointer",
      background:th.accent, color:th.accentFg,
      border:"none", padding:"8px 20px", fontSize:12,
      letterSpacing:"0.08em", textTransform:"uppercase",
      fontWeight:700, opacity:disabled?0.35:1,
      transition:"opacity 0.1s", ...style,
    }}>{children}</button>
  );
}

// Ghost button — bordered, no fill
function GBtn({ children, onClick, disabled, danger, style={}, th, title }) {
  return (
    <button onClick={onClick} disabled={disabled} title={title} style={{
      fontFamily:"inherit", cursor:disabled?"not-allowed":"pointer",
      background:"transparent",
      border:`1px solid ${danger ? th.dangerFg : th.rule}`,
      color:danger ? th.dangerFg : th.textSub,
      padding:"6px 14px", fontSize:11,
      letterSpacing:"0.08em", textTransform:"uppercase",
      opacity:disabled?0.35:1, transition:"all 0.1s",
      display:"inline-flex", alignItems:"center", gap:5, ...style,
    }}>{children}</button>
  );
}

// Select element Swiss-styled
function SwissSelect({ value, onChange, children, th, style={} }) {
  return (
    <select value={value} onChange={onChange} style={{
      fontFamily:"inherit", background:th.surfaceAlt,
      border:`1px solid ${th.rule}`, color:th.text,
      padding:"5px 8px", fontSize:11,
      letterSpacing:"0.06em", cursor:"pointer",
      outline:"none", ...style,
    }}>{children}</select>
  );
}

// Input field — flat, no radius
function SInput({ value, onChange, placeholder, type="text", th, style={} }) {
  return (
    <input value={value} onChange={onChange} placeholder={placeholder} type={type} style={{
      fontFamily:"inherit", width:"100%", boxSizing:"border-box",
      padding:"8px 10px", border:`1px solid ${th.rule}`,
      background:th.surfaceAlt, color:th.text, fontSize:12,
      outline:"none", letterSpacing:"0.02em", ...style,
    }} />
  );
}

// Textarea — flat
function STextarea({ value, onChange, placeholder, rows=4, th }) {
  return (
    <textarea value={value} onChange={onChange} placeholder={placeholder} rows={rows} style={{
      fontFamily:"inherit", width:"100%", boxSizing:"border-box",
      padding:"8px 10px", border:`1px solid ${th.rule}`,
      background:th.surfaceAlt, color:th.text, fontSize:12,
      outline:"none", resize:"vertical", letterSpacing:"0.02em",
    }} />
  );
}

/* ─────────────────────────────────────────
   MODAL  — full-bleed overlay, sharp panel
───────────────────────────────────────── */
function Modal({ children, onClose, th }) {
  useEffect(() => {
    const h = (e) => { if (e.key==="Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div onClick={onClose} style={{
      position:"fixed", inset:0, zIndex:300,
      background:th.bg+"CC", backdropFilter:"blur(4px)",
      display:"flex", alignItems:"center", justifyContent:"center", padding:24,
    }}>
      <div onClick={(e)=>e.stopPropagation()} style={{
        background:th.surface,
        borderTop:`3px solid ${th.accent}`,
        border:`1px solid ${th.rule}`,
        padding:28, width:520, maxWidth:"100%",
        maxHeight:"88vh", overflowY:"auto",
      }}>{children}</div>
    </div>
  );
}

/* ─────────────────────────────────────────
   FORM FIELD
───────────────────────────────────────── */
function Field({ label, hint, children, th }) {
  return (
    <div style={{ marginBottom:16 }}>
      <Label th={th} size={10} style={{ display:"block", marginBottom:6 }}>{label}</Label>
      {children}
      {hint && <div style={{ fontSize:10, color:th.textMuted, marginTop:5, letterSpacing:"0.04em" }}>{hint}</div>}
    </div>
  );
}

/* ─────────────────────────────────────────
   API EDITOR MODAL CONTENT
───────────────────────────────────────── */
const BLANK_API = { id:"", name:"", endpoint:"", key:"", type:"openai", models:[], defaultModel:"" };

function ApiEditor({ initial, onSave, onClose, t, th }) {
  const [form, setForm]       = useState(() => initial ? { ...initial } : { ...BLANK_API, id:uid() });
  const [modelsStr, setModels] = useState(() => (initial?.models||[]).join("\n"));
  const set = (k,v) => setForm((f) => ({ ...f, [k]:v }));
  const types = [["openai",t.typeOpenAI],["anthropic",t.typeAnthropic],["gemini",t.typeGemini]];
  const save = () => {
    if (!form.name.trim() || !form.endpoint.trim()) return;
    const models = modelsStr.split("\n").map((s)=>s.trim()).filter(Boolean);
    onSave({ ...form, models, defaultModel:form.defaultModel||models[0]||"" });
  };
  return (
    <>
      {/* Modal header */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:24, paddingBottom:14, borderBottom:`1px solid ${th.rule}` }}>
        <div>
          <Label th={th} size={9} color={th.accent}>{initial?"EDIT":"NEW"} — API CONFIG</Label>
          <div style={{ fontSize:15, fontWeight:700, color:th.text, marginTop:4, letterSpacing:"0.04em" }}>{initial?t.editApi:t.addApi}</div>
        </div>
        <GBtn onClick={onClose} th={th}>{t.cancel}</GBtn>
      </div>

      <Field label={t.apiName} th={th}>
        <SInput value={form.name} onChange={(e)=>set("name",e.target.value)} placeholder={t.namePlaceholder} th={th} />
      </Field>

      <Field label={t.apiType} th={th}>
        <div style={{ display:"flex", gap:0 }}>
          {types.map(([v,l]) => (
            <button key={v} onClick={()=>set("type",v)} style={{
              fontFamily:"inherit", cursor:"pointer",
              background:form.type===v ? th.accent : "transparent",
              border:`1px solid ${form.type===v ? th.accent : th.rule}`,
              color:form.type===v ? th.accentFg : th.textSub,
              padding:"6px 14px", fontSize:11,
              letterSpacing:"0.08em", textTransform:"uppercase",
              marginRight:-1, position:"relative", zIndex:form.type===v?1:0,
            }}>{l}</button>
          ))}
        </div>
      </Field>

      <Field label={t.apiEndpoint} th={th}>
        <SInput value={form.endpoint} onChange={(e)=>set("endpoint",e.target.value)} placeholder={t.endpointPlaceholder} th={th} />
      </Field>

      <Field label={t.apiKey} hint={t.keyHint} th={th}>
        <SInput value={form.key} onChange={(e)=>set("key",e.target.value)} placeholder={t.keyPlaceholder} type="password" th={th} />
      </Field>

      <Field label={t.modelList} th={th}>
        <STextarea value={modelsStr} onChange={(e)=>setModels(e.target.value)} placeholder={t.modelPlaceholder} th={th} />
      </Field>

      <Field label={t.defaultModelLabel} th={th}>
        <SInput value={form.defaultModel} onChange={(e)=>set("defaultModel",e.target.value)} placeholder={t.defaultModelLabel} th={th} />
      </Field>

      <div style={{ display:"flex", gap:8, justifyContent:"flex-end", paddingTop:16, borderTop:`1px solid ${th.rule}` }}>
        <GBtn onClick={onClose} th={th}>{t.cancel}</GBtn>
        <Btn onClick={save} disabled={!form.name.trim()||!form.endpoint.trim()} th={th}>{t.save}</Btn>
      </div>
    </>
  );
}

/* ─────────────────────────────────────────
   FILE CHIP
───────────────────────────────────────── */
function FileChip({ file, onRemove, th }) {
  const isImg = file.type.startsWith("image/");
  const [prev, setPrev] = useState(null);
  useEffect(() => {
    if (!isImg) return;
    const u = URL.createObjectURL(file); setPrev(u);
    return () => URL.revokeObjectURL(u);
  }, [file, isImg]);
  return (
    <span style={{
      display:"inline-flex", alignItems:"center", gap:5,
      background:th.surfaceAlt, border:`1px solid ${th.rule}`,
      padding:"3px 6px 3px 4px", fontSize:11, color:th.textSub, maxWidth:160,
    }}>
      {isImg && prev
        ? <img src={prev} alt="" style={{ width:14, height:14, objectFit:"cover" }} />
        : <span style={{ fontSize:10 }}>DOC</span>}
      <span style={{ overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", letterSpacing:"0.03em" }}>{file.name}</span>
      <button onClick={onRemove} style={{ background:"none", border:"none", cursor:"pointer", color:th.textMuted, padding:0, fontSize:12, lineHeight:1 }}>×</button>
    </span>
  );
}

/* ─────────────────────────────────────────
   CHAT MESSAGE
   User: dark fill block, right-aligned
   AI:   light fill block, left-aligned, with source label
───────────────────────────────────────── */
function Msg({ m, th }) {
  const isUser = m.role === "user";
  const hue = TYPE_HUE[m.apiType] || th.textMuted;
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:isUser?"flex-end":"flex-start", marginBottom:20, gap:5 }}>
      {/* Attribution row */}
      <div style={{ display:"flex", alignItems:"center", gap:8 }}>
        {!isUser && (
          <>
            <span style={{ width:8, height:2, background:hue, display:"inline-block" }} />
            <Label th={th} size={9} color={hue}>{m.apiName || "AI"}</Label>
            {m.model && <Label th={th} size={9} spacing="0.06em">/ {m.model}</Label>}
          </>
        )}
        {isUser && <Label th={th} size={9}>YOU</Label>}
      </div>

      {/* Attached files */}
      {m.files?.map((f, i) =>
        f.isImg
          ? <img key={i} src={f.url} alt={f.name} style={{ maxWidth:200, maxHeight:140, objectFit:"cover", border:`1px solid ${th.rule}` }} />
          : <span key={i} style={{ fontSize:10, color:th.textSub, background:th.surfaceAlt, border:`1px solid ${th.rule}`, padding:"2px 7px", letterSpacing:"0.06em" }}>DOC — {f.name}</span>
      )}

      {/* Message body */}
      <div style={{
        maxWidth:"70%", padding:"12px 15px",
        background:isUser ? th.userBg : th.aiBg,
        color:isUser ? th.userFg : th.aiFg,
        borderLeft:!isUser ? `3px solid ${hue}` : "none",
        fontSize:13, lineHeight:1.7, whiteSpace:"pre-wrap", wordBreak:"break-word",
        letterSpacing:"0.01em",
      }}>
        {m.content || (
          <span style={{ opacity:0.4, fontStyle:"italic", letterSpacing:"0.08em" }}>
            {m.pending || "—"}
          </span>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   SIDEBAR CONVERSATION ITEM
───────────────────────────────────────── */
function ConvItem({ conv, active, apis, onSelect, onDelete, th, lang }) {
  const api  = apis.find((a) => a.id === conv.apiId);
  const hue  = TYPE_HUE[api?.type] || th.textMuted;
  const last = conv.messages[conv.messages.length - 1];
  const date = new Date(conv.updatedAt).toLocaleDateString(lang === "zh" ? "zh-CN" : "en-US", { month:"short", day:"numeric" });
  return (
    <div onClick={onSelect} style={{
      padding:"10px 12px 10px 14px", cursor:"pointer", position:"relative",
      borderBottom:`1px solid ${th.rule}`,
      background:active ? th.surfaceAlt : "transparent",
      borderLeft:active ? `3px solid ${th.accent}` : "3px solid transparent",
      transition:"background 0.1s",
    }}>
      {/* Title + delete */}
      <div style={{ display:"flex", alignItems:"flex-start", gap:4, marginBottom:4 }}>
        <span style={{ flex:1, fontSize:12, fontWeight:active?700:400, color:th.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", letterSpacing:"0.02em" }}>
          {conv.title}
        </span>
        <button onClick={(e)=>{ e.stopPropagation(); onDelete(); }} style={{
          background:"none", border:"none", cursor:"pointer", color:th.textMuted,
          fontSize:14, padding:"0 2px", lineHeight:1, flexShrink:0,
        }}>×</button>
      </div>
      {/* API tag + model */}
      <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:3 }}>
        <span style={{ fontSize:9, letterSpacing:"0.1em", color:hue, textTransform:"uppercase" }}>
          {TYPE_TAG[api?.type] || "API"}
        </span>
        <span style={{ fontSize:9, color:th.textMuted, letterSpacing:"0.04em" }}>/ {conv.model}</span>
      </div>
      {/* Preview + date */}
      <div style={{ display:"flex", justifyContent:"space-between", gap:6 }}>
        <span style={{ fontSize:10, color:th.textMuted, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", flex:1, letterSpacing:"0.02em" }}>
          {trunc(last?.content, 38) || "—"}
        </span>
        <span style={{ fontSize:9, color:th.textMuted, flexShrink:0, letterSpacing:"0.04em" }}>{date}</span>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   ROOT APP
───────────────────────────────────────── */
export default function App() {
  const [apis,      setApis]      = useState(() => safeLS("mem_apis",  DEFAULT_APIS));
  const [convs,     setConvs]     = useState(() => safeLS("mem_convs", []));
  const [themePref, setThemePref] = useState(() => safeLS("mem_theme", "system") || "system");
  const [lang,      setLang]      = useState(() => safeLS("mem_lang",  "zh") || "zh");
  const [activeConvId, setActiveConvId] = useState(() => { const c = safeLS("mem_convs",[]); return c[0]?.id||null; });
  const [tab,        setTab]       = useState("chat");
  const [input,      setInput]     = useState("");
  const [files,      setFiles]     = useState([]);
  const [loading,    setLoading]   = useState(false);
  const [editApi,    setEditApi]   = useState(null);
  const [delApiId,   setDelApiId]  = useState(null);
  const [delConvId,  setDelConvId] = useState(null);
  const [dragOver,   setDragOver]  = useState(false);
  const [convSels,   setConvSels]  = useState({});

  const th = useTheme(themePref);
  const t  = LANG[lang];

  useEffect(() => { saveLS("mem_apis",  apis);      }, [apis]);
  useEffect(() => { saveLS("mem_convs", convs);     }, [convs]);
  useEffect(() => { saveLS("mem_theme", themePref); }, [themePref]);
  useEffect(() => { saveLS("mem_lang",  lang);      }, [lang]);

  const bottomRef = useRef(null);
  const fileRef   = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:"smooth" }); }, [convs, activeConvId]);

  const activeConv = convs.find((c) => c.id === activeConvId) || null;

  const getSel = (convId) => {
    if (convSels[convId]) return convSels[convId];
    const c = convs.find((x) => x.id === convId);
    if (c) return { apiId:c.apiId, model:c.model };
    return { apiId:apis[0]?.id||"", model:apis[0]?.defaultModel||"" };
  };
  const sel    = getSel(activeConvId);
  const selApi = apis.find((a) => a.id === sel.apiId) || apis[0] || null;

  const updateSel = (convId, apiId, model) => {
    setConvSels((p) => ({ ...p, [convId]:{ apiId, model } }));
    setConvs((p) => p.map((c) => c.id===convId ? { ...c, apiId, model } : c));
  };

  /* ── API CRUD ── */
  const saveApi  = (api) => { setApis((p) => { const i = p.findIndex((a)=>a.id===api.id); return i===-1?[...p,api]:p.map((a)=>a.id===api.id?api:a); }); setEditApi(null); };
  const deleteApi = (id) => { setApis((p)=>p.filter((a)=>a.id!==id)); setDelApiId(null); };

  /* ── Conversation CRUD ── */
  const newConv = () => {
    if (!selApi) return;
    const model = sel.model || selApi.defaultModel || selApi.models?.[0] || "";
    const id = uid();
    setConvs((p) => [{ id, title:t.convTitle, apiId:selApi.id, model, messages:[], createdAt:Date.now(), updatedAt:Date.now() }, ...p]);
    setActiveConvId(id);
    setInput(""); setFiles([]);
  };
  const deleteConv = (id) => {
    setConvs((p) => p.filter((c)=>c.id!==id));
    if (activeConvId===id) { const r = convs.filter((c)=>c.id!==id); setActiveConvId(r[0]?.id||null); }
    setDelConvId(null);
  };

  /* ── File handling ── */
  const addFiles = useCallback((fl) => setFiles((p) => [...p, ...Array.from(fl)]), []);

  /* ── Send ── */
  const send = async () => {
    if ((!input.trim() && !files.length) || loading || !selApi) return;
    let convId = activeConvId;
    let currentConvs = convs;
    if (!convId) {
      const model = sel.model || selApi.defaultModel || selApi.models?.[0] || "";
      const id = uid();
      const nc = { id, title:trunc(input.trim(),28)||t.convTitle, apiId:selApi.id, model, messages:[], createdAt:Date.now(), updatedAt:Date.now() };
      currentConvs = [nc, ...convs];
      setConvs(currentConvs);
      setActiveConvId(id);
      convId = id;
    }
    const filePreviews = files.map((f) => ({ name:f.name, isImg:f.type.startsWith("image/"), url:f.type.startsWith("image/")?URL.createObjectURL(f):null }));
    const userMsg = { id:uid(), role:"user", content:input.trim(), files:filePreviews };
    const aiId    = uid();
    const aiMsg   = { id:aiId, role:"assistant", content:"", pending:t.thinking, apiName:selApi.name, apiType:selApi.type, model:sel.model };

    setConvs((prev) => prev.map((c) => {
      if (c.id!==convId) return c;
      const title = c.title===t.convTitle && input.trim() ? trunc(input.trim(),28) : c.title;
      return { ...c, title, messages:[...c.messages, userMsg, aiMsg], updatedAt:Date.now() };
    }));
    const capturedText  = input.trim();
    const capturedFiles = [...files];
    setInput(""); setFiles([]); setLoading(true);

    try {
      const payloads = await Promise.all(capturedFiles.map(async (f) => ({ file:f, base64:await fileToBase64(f), mime:f.type||"application/octet-stream" })));
      const conv = currentConvs.find((c) => c.id===convId);
      const history = (conv?.messages||[]).filter((m)=>m.content&&m.id!==aiId).slice(-18).map((m)=>({ role:m.role, content:m.content }));
      const reply = await dispatchCall(selApi, sel.model, history, capturedText, payloads);
      setConvs((prev) => prev.map((c) => c.id!==convId?c:{ ...c, messages:c.messages.map((m)=>m.id===aiId?{ ...m, content:reply, pending:undefined }:m), updatedAt:Date.now() }));
    } catch (err) {
      setConvs((prev) => prev.map((c) => c.id!==convId?c:{ ...c, messages:c.messages.map((m)=>m.id===aiId?{ ...m, content:`${t.errFailed}: ${err.message}`, pending:undefined }:m) }));
    } finally { setLoading(false); }
  };

  /* ─────────────────────────────────────────
     RENDER
  ───────────────────────────────────────── */
  return (
    <div
      style={{ height:"100vh", display:"flex", flexDirection:"column", background:th.bg, color:th.text, fontFamily:"'Courier Prime','Courier New',monospace", overflow:"hidden" }}
      onDrop={(e)=>{ e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
      onDragOver={(e)=>{ e.preventDefault(); setDragOver(true); }}
      onDragLeave={()=>setDragOver(false)}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Courier+Prime:ital,wght@0,400;0,700;1,400&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        ::-webkit-scrollbar{width:3px;height:3px;}
        ::-webkit-scrollbar-thumb{background:${th.rule};}
        ::-webkit-scrollbar-track{background:transparent;}
        input,textarea,select{font-family:'Courier Prime','Courier New',monospace!important;}
        ::placeholder{letter-spacing:0.03em;}
      `}</style>

      {/* ════════════════════════════════════
          TOPBAR — Swiss grid header
          3 columns: logo | nav | controls
      ════════════════════════════════════ */}
      <div style={{
        flexShrink:0, height:48,
        display:"grid", gridTemplateColumns:"220px 1fr auto",
        borderBottom:`2px solid ${th.ruleStrong}`,
        background:th.surface,
      }}>
        {/* Col 1 — Logotype */}
        <div style={{ display:"flex", alignItems:"center", paddingLeft:16, gap:0, borderRight:`1px solid ${th.rule}` }}>
          <span style={{ fontSize:16, fontWeight:700, letterSpacing:"0.22em", color:th.text }}>MEMENTO</span>
          <span style={{ width:6, height:6, background:th.accent, display:"inline-block", marginLeft:7, marginBottom:1 }} />
        </div>

        {/* Col 2 — Tab navigation */}
        <div style={{ display:"flex", alignItems:"stretch" }}>
          {[["chat",t.chat],["apis",t.apis],["settings",t.settings]].map(([v,l]) => (
            <button key={v} onClick={()=>setTab(v)} style={{
              fontFamily:"inherit", cursor:"pointer", border:"none",
              borderRight:`1px solid ${th.rule}`,
              background:"transparent",
              color:tab===v ? th.accent : th.textSub,
              padding:"0 22px", fontSize:11,
              letterSpacing:"0.12em", textTransform:"uppercase",
              fontWeight:tab===v?700:400,
              borderBottom:tab===v ? `2px solid ${th.accent}` : "2px solid transparent",
              transition:"all 0.1s",
            }}>{l}</button>
          ))}

          {/* Inline API + model selectors for chat tab */}
          {tab==="chat" && apis.length>0 && (
            <div style={{ display:"flex", alignItems:"center", gap:0, marginLeft:16 }}>
              <Label th={th} size={9} style={{ marginRight:8 }}>MODEL</Label>
              <SwissSelect value={sel.apiId} onChange={(e)=>{ const a=apis.find((x)=>x.id===e.target.value); const m=a?.defaultModel||a?.models?.[0]||""; if(activeConvId)updateSel(activeConvId,e.target.value,m); else setConvSels((p)=>({...p,_new:{apiId:e.target.value,model:m}})); }} th={th}>
                {apis.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </SwissSelect>
              {selApi && (
                <SwissSelect value={sel.model} onChange={(e)=>{ if(activeConvId)updateSel(activeConvId,sel.apiId,e.target.value); else setConvSels((p)=>({...p,_new:{apiId:sel.apiId,model:e.target.value}})); }} th={th} style={{ marginLeft:-1 }}>
                  {(selApi.models?.length?selApi.models:[selApi.defaultModel]).filter(Boolean).map((m)=>(<option key={m} value={m}>{m}</option>))}
                </SwissSelect>
              )}
            </div>
          )}
        </div>

        {/* Col 3 — Utility controls */}
        <div style={{ display:"flex", alignItems:"center", paddingRight:16, gap:0, borderLeft:`1px solid ${th.rule}` }}>
          {/* Theme toggle */}
          {[["light","○"],["dark","●"],["system","◑"]].map(([v,ico]) => (
            <button key={v} onClick={()=>setThemePref(v)} title={v} style={{
              fontFamily:"inherit", cursor:"pointer", border:"none",
              background:themePref===v ? th.accentLight : "transparent",
              color:themePref===v ? th.accent : th.textMuted,
              padding:"0 10px", height:"100%", fontSize:14, borderLeft:`1px solid ${th.rule}`,
            }}>{ico}</button>
          ))}
          {/* Language */}
          {[["zh","ZH"],["en","EN"]].map(([v,l]) => (
            <button key={v} onClick={()=>setLang(v)} style={{
              fontFamily:"inherit", cursor:"pointer", border:"none",
              background:lang===v ? th.accentLight : "transparent",
              color:lang===v ? th.accent : th.textMuted,
              padding:"0 12px", height:"100%", fontSize:10,
              letterSpacing:"0.1em", borderLeft:`1px solid ${th.rule}`,
            }}>{l}</button>
          ))}
        </div>
      </div>

      {/* ════════════════════════════════════
          BODY
      ════════════════════════════════════ */}
      <div style={{ flex:1, display:"flex", overflow:"hidden" }}>

        {/* ──── CHAT TAB ──── */}
        {tab==="chat" && (
          <>
            {/* SIDEBAR */}
            <div style={{ width:220, flexShrink:0, borderRight:`1px solid ${th.rule}`, display:"flex", flexDirection:"column", background:th.surface }}>
              {/* New chat button — full-width, flat */}
              <button onClick={newConv} disabled={!selApi} style={{
                fontFamily:"inherit", width:"100%", padding:"12px 14px",
                background:th.accent, color:th.accentFg, border:"none",
                fontSize:10, letterSpacing:"0.15em", textTransform:"uppercase",
                fontWeight:700, cursor:selApi?"pointer":"not-allowed",
                opacity:selApi?1:0.4, flexShrink:0,
                borderBottom:`1px solid ${th.rule}`,
              }}>+ {t.newChat}</button>

              {/* History list */}
              <div style={{ flex:1, overflowY:"auto" }}>
                {convs.length===0 && (
                  <div style={{ padding:16 }}>
                    <Label th={th} size={9} style={{ display:"block", marginBottom:6 }}>HISTORY</Label>
                    <div style={{ fontSize:11, color:th.textMuted, letterSpacing:"0.04em" }}>{t.noConv}</div>
                  </div>
                )}
                {convs.length>0 && (
                  <>
                    <div style={{ padding:"8px 14px 4px", borderBottom:`1px solid ${th.rule}` }}>
                      <Label th={th} size={9}>HISTORY — {convs.length}</Label>
                    </div>
                    {convs.map((c) => (
                      <ConvItem key={c.id} conv={c} active={c.id===activeConvId} apis={apis}
                        onSelect={()=>setActiveConvId(c.id)}
                        onDelete={()=>setDelConvId(c.id)}
                        th={th} lang={lang}
                      />
                    ))}
                  </>
                )}
              </div>
            </div>

            {/* CHAT PANEL */}
            <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>

              {/* No API state */}
              {apis.length===0 && (
                <div style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <div style={{ maxWidth:320, textAlign:"center" }}>
                    <div style={{ fontSize:11, letterSpacing:"0.18em", color:th.accent, marginBottom:16, textTransform:"uppercase" }}>— {t.noApi} —</div>
                    <div style={{ fontSize:12, color:th.textSub, marginBottom:24, letterSpacing:"0.04em", lineHeight:1.6 }}>{t.addFirst}</div>
                    <Btn onClick={()=>setTab("apis")} th={th}>{t.apis} →</Btn>
                  </div>
                </div>
              )}

              {/* Messages area */}
              {apis.length>0 && (
                <div style={{ flex:1, overflowY:"auto", padding:"24px 28px", outline:dragOver?`2px dashed ${th.accent}`:"none" }}>
                  {!activeConv && (
                    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", height:"60%", gap:12 }}>
                      <div style={{ width:32, height:2, background:th.accent }} />
                      <Label th={th} size={10} spacing="0.18em" color={th.textMuted}>{t.dropHint}</Label>
                      <div style={{ width:32, height:2, background:th.rule }} />
                    </div>
                  )}
                  {activeConv?.messages.map((m) => <Msg key={m.id} m={m} th={th} />)}
                  <div ref={bottomRef} />
                </div>
              )}

              {/* Input bar */}
              {apis.length>0 && (
                <div style={{ flexShrink:0, borderTop:`2px solid ${dragOver?th.accent:th.rule}`, background:th.surface, transition:"border-color 0.15s" }}>
                  {/* Attached files strip */}
                  {files.length>0 && (
                    <div style={{ display:"flex", gap:6, flexWrap:"wrap", padding:"8px 14px 0", borderBottom:`1px solid ${th.rule}` }}>
                      {files.map((f,i) => <FileChip key={i} file={f} onRemove={()=>setFiles((p)=>p.filter((_,j)=>j!==i))} th={th} />)}
                    </div>
                  )}
                  {/* Compose row */}
                  <div style={{ display:"flex", alignItems:"stretch" }}>
                    {/* Attach */}
                    <button onClick={()=>fileRef.current?.click()} style={{
                      fontFamily:"inherit", border:"none", background:"transparent",
                      borderRight:`1px solid ${th.rule}`,
                      color:th.textMuted, cursor:"pointer", padding:"0 16px",
                      fontSize:11, letterSpacing:"0.1em", textTransform:"uppercase", flexShrink:0,
                    }}>📎</button>
                    <input ref={fileRef} type="file" multiple accept="image/*,.pdf,.txt,.md,.csv,.json" style={{ display:"none" }} onChange={(e)=>addFiles(e.target.files)} />

                    {/* Textarea */}
                    <textarea
                      value={input}
                      onChange={(e)=>setInput(e.target.value)}
                      onKeyDown={(e)=>{ if(e.key==="Enter"&&!e.shiftKey){ e.preventDefault(); send(); } }}
                      placeholder={selApi?t.msgPlaceholder:t.errNoApi}
                      rows={1}
                      style={{
                        flex:1, background:"transparent", border:"none", outline:"none",
                        color:th.text, fontSize:13, resize:"none", lineHeight:1.6,
                        maxHeight:120, overflowY:"auto", fontFamily:"inherit",
                        padding:"12px 16px", letterSpacing:"0.02em",
                      }}
                    />

                    {/* Send */}
                    <button onClick={send} disabled={loading||(!input.trim()&&!files.length)||!selApi} style={{
                      fontFamily:"inherit", border:"none",
                      background:loading ? th.surfaceAlt : th.accent,
                      color:loading ? th.textMuted : th.accentFg,
                      padding:"0 24px", fontSize:10,
                      letterSpacing:"0.15em", textTransform:"uppercase",
                      fontWeight:700, cursor:(loading||(!input.trim()&&!files.length)||!selApi)?"not-allowed":"pointer",
                      flexShrink:0, borderLeft:`1px solid ${th.rule}`,
                      opacity:(loading||(!input.trim()&&!files.length)||!selApi)?0.5:1,
                      transition:"all 0.1s",
                    }}>{loading?"…":t.send}</button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* ──── APIS TAB ──── */}
        {tab==="apis" && (
          <div style={{ flex:1, overflowY:"auto", display:"flex", flexDirection:"column" }}>
            {/* Toolbar row */}
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"14px 20px", borderBottom:`1px solid ${th.rule}`, background:th.surface, flexShrink:0 }}>
              <div>
                <Label th={th} size={9} color={th.accent}>API REGISTRY</Label>
                <div style={{ fontSize:12, color:th.textSub, marginTop:3, letterSpacing:"0.04em" }}>
                  {apis.length} {lang==="zh"?"个接口已配置":"configured endpoints"}
                </div>
              </div>
              <Btn onClick={()=>setEditApi("new")} th={th}>+ {t.addApi}</Btn>
            </div>

            {/* Empty state */}
            {apis.length===0 && (
              <div style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center" }}>
                <div style={{ textAlign:"center" }}>
                  <div style={{ fontSize:11, letterSpacing:"0.18em", color:th.textMuted, marginBottom:12, textTransform:"uppercase" }}>— {t.noApi} —</div>
                  <div style={{ fontSize:11, color:th.textMuted, letterSpacing:"0.04em" }}>{t.addFirst}</div>
                </div>
              </div>
            )}

            {/* API grid */}
            {apis.length>0 && (
              <div style={{ padding:20, display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))", gap:1, alignContent:"start" }}>
                {apis.map((api) => {
                  const hue = TYPE_HUE[api.type] || th.textSub;
                  return (
                    <div key={api.id} style={{ background:th.surface, border:`1px solid ${th.rule}`, padding:"18px 20px", position:"relative" }}>
                      {/* Left accent bar */}
                      <div style={{ position:"absolute", top:0, left:0, bottom:0, width:3, background:hue }} />
                      <div style={{ paddingLeft:10 }}>
                        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:10 }}>
                          <div>
                            <Label th={th} size={9} color={hue} style={{ display:"block", marginBottom:5 }}>{TYPE_TAG[api.type]}</Label>
                            <div style={{ fontSize:14, fontWeight:700, color:th.text, letterSpacing:"0.04em" }}>{api.name}</div>
                          </div>
                          <div style={{ display:"flex", gap:0 }}>
                            <GBtn onClick={()=>setEditApi(api)} th={th} style={{ padding:"4px 10px", fontSize:10 }}>EDIT</GBtn>
                            <GBtn onClick={()=>setDelApiId(api.id)} danger th={th} style={{ padding:"4px 10px", fontSize:10, marginLeft:-1 }}>DEL</GBtn>
                          </div>
                        </div>
                        <Rule th={th} />
                        <div style={{ marginTop:10 }}>
                          <div style={{ fontSize:10, color:th.textMuted, letterSpacing:"0.06em", marginBottom:3 }}>{api.endpoint}</div>
                          <div style={{ fontSize:10, color:th.textSub, letterSpacing:"0.04em" }}>→ {api.defaultModel}</div>
                        </div>
                        {api.models?.length>0 && (
                          <div style={{ display:"flex", flexWrap:"wrap", gap:4, marginTop:10 }}>
                            {api.models.slice(0,5).map((m) => (
                              <span key={m} style={{ fontSize:9, letterSpacing:"0.06em", background:th.surfaceAlt, border:`1px solid ${th.rule}`, padding:"2px 7px", color:th.textSub, textTransform:"uppercase" }}>{m}</span>
                            ))}
                            {api.models.length>5 && <span style={{ fontSize:9, color:th.textMuted }}>+{api.models.length-5}</span>}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ──── SETTINGS TAB ──── */}
        {tab==="settings" && (
          <div style={{ flex:1, overflowY:"auto" }}>
            {/* Page header */}
            <div style={{ padding:"14px 20px", borderBottom:`1px solid ${th.rule}`, background:th.surface }}>
              <Label th={th} size={9} color={th.accent}>SYSTEM — SETTINGS</Label>
              <div style={{ fontSize:12, color:th.textSub, marginTop:3, letterSpacing:"0.04em" }}>
                {lang==="zh"?"外观、语言及本地数据管理":"Appearance, language and local data management"}
              </div>
            </div>

            <div style={{ padding:20, display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))", gap:1, alignContent:"start" }}>

              {/* Appearance */}
              <div style={{ background:th.surface, border:`1px solid ${th.rule}`, padding:"18px 20px" }}>
                <Label th={th} size={9} style={{ display:"block", marginBottom:14 }}>{t.themeLabel}</Label>
                {[["light","○",t.thLight],["dark","●",t.thDark],["system","◑",t.thSystem]].map(([v,ico,l]) => (
                  <button key={v} onClick={()=>setThemePref(v)} style={{
                    fontFamily:"inherit", display:"flex", width:"100%", cursor:"pointer",
                    alignItems:"center", gap:10, padding:"8px 10px", marginBottom:-1,
                    border:`1px solid ${th.rule}`,
                    background:themePref===v ? th.accentLight : "transparent",
                    color:themePref===v ? th.accent : th.textSub,
                    fontSize:11, letterSpacing:"0.06em",
                  }}>
                    <span style={{ width:14, textAlign:"center" }}>{ico}</span>
                    <span style={{ textTransform:"uppercase", letterSpacing:"0.08em" }}>{l}</span>
                    {themePref===v && <span style={{ marginLeft:"auto", fontSize:10, color:th.accent }}>✓</span>}
                  </button>
                ))}
              </div>

              {/* Language */}
              <div style={{ background:th.surface, border:`1px solid ${th.rule}`, padding:"18px 20px" }}>
                <Label th={th} size={9} style={{ display:"block", marginBottom:14 }}>{t.langLabel}</Label>
                {[["zh","文",t.langZh],["en","A",t.langEn]].map(([v,ico,l]) => (
                  <button key={v} onClick={()=>setLang(v)} style={{
                    fontFamily:"inherit", display:"flex", width:"100%", cursor:"pointer",
                    alignItems:"center", gap:10, padding:"8px 10px", marginBottom:-1,
                    border:`1px solid ${th.rule}`,
                    background:lang===v ? th.accentLight : "transparent",
                    color:lang===v ? th.accent : th.textSub,
                    fontSize:11, letterSpacing:"0.06em",
                  }}>
                    <span style={{ width:14, textAlign:"center", opacity:0.6 }}>{ico}</span>
                    <span style={{ textTransform:"uppercase", letterSpacing:"0.08em" }}>{l}</span>
                    {lang===v && <span style={{ marginLeft:"auto", fontSize:10, color:th.accent }}>✓</span>}
                  </button>
                ))}
              </div>

              {/* Data */}
              <div style={{ background:th.surface, border:`1px solid ${th.rule}`, padding:"18px 20px" }}>
                <Label th={th} size={9} style={{ display:"block", marginBottom:14 }}>{t.dataLabel}</Label>
                <div style={{ fontSize:12, color:th.textSub, letterSpacing:"0.04em", marginBottom:16, lineHeight:1.6 }}>
                  {convs.length} {t.convStored}
                </div>
                <GBtn danger th={th} style={{ width:"100%", justifyContent:"center" }}
                  onClick={()=>{ if(window.confirm(lang==="zh"?"清空所有对话记录？":"Clear all conversations?")){ setConvs([]); setActiveConvId(null); } }}
                >{t.clearAll}</GBtn>
              </div>

              {/* About */}
              <div style={{ background:th.surface, border:`1px solid ${th.rule}`, padding:"18px 20px" }}>
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
                  <span style={{ fontSize:13, fontWeight:700, letterSpacing:"0.2em", color:th.text }}>MEMENTO</span>
                  <span style={{ width:5, height:5, background:th.accent, display:"inline-block" }} />
                </div>
                <Rule th={th} />
                <div style={{ fontSize:11, color:th.textSub, lineHeight:1.8, letterSpacing:"0.03em", marginTop:12 }}>{t.aboutDesc}</div>
                <div style={{ marginTop:12, paddingTop:12, borderTop:`1px solid ${th.rule}`, fontSize:10, color:th.textMuted, letterSpacing:"0.04em", lineHeight:1.6 }}>{t.keyHint}</div>
              </div>

            </div>
          </div>
        )}
      </div>

      {/* ════════════════════════════════════
          MODALS
      ════════════════════════════════════ */}
      {editApi && (
        <Modal onClose={()=>setEditApi(null)} th={th}>
          <ApiEditor initial={editApi==="new"?null:editApi} onSave={saveApi} onClose={()=>setEditApi(null)} t={t} th={th} />
        </Modal>
      )}

      {delApiId && (
        <Modal onClose={()=>setDelApiId(null)} th={th}>
          <div style={{ textAlign:"center", padding:"16px 0 8px" }}>
            <div style={{ width:24, height:3, background:th.accent, margin:"0 auto 16px" }} />
            <div style={{ fontSize:13, color:th.text, marginBottom:20, letterSpacing:"0.04em" }}>{t.delApiConfirm}</div>
            <div style={{ display:"flex", gap:0, justifyContent:"center" }}>
              <GBtn onClick={()=>setDelApiId(null)} th={th}>{t.cancel}</GBtn>
              <GBtn onClick={()=>deleteApi(delApiId)} danger th={th} style={{ marginLeft:-1 }}>{t.delete}</GBtn>
            </div>
          </div>
        </Modal>
      )}

      {delConvId && (
        <Modal onClose={()=>setDelConvId(null)} th={th}>
          <div style={{ textAlign:"center", padding:"16px 0 8px" }}>
            <div style={{ width:24, height:3, background:th.accent, margin:"0 auto 16px" }} />
            <div style={{ fontSize:13, color:th.text, marginBottom:20, letterSpacing:"0.04em" }}>{t.delConvConfirm}</div>
            <div style={{ display:"flex", gap:0, justifyContent:"center" }}>
              <GBtn onClick={()=>setDelConvId(null)} th={th}>{t.cancel}</GBtn>
              <GBtn onClick={()=>deleteConv(delConvId)} danger th={th} style={{ marginLeft:-1 }}>{t.delete}</GBtn>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
