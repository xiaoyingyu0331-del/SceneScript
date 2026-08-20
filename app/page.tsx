"use client";

import {
  ArrowRight,
  Check,
  ChevronDown,
  Clipboard,
  Download,
  FileText,
  Film,
  Lightbulb,
  LoaderCircle,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  WandSparkles,
  Zap,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { durations, goals, platforms, tones, type ScriptRequest } from "@/lib/schema";

type FormData = Omit<ScriptRequest, "previousDraft" | "revision">;

const initialForm: FormData = {
  topic: "以世界读书日为主题，讲述一座社区图书馆如何让不同年龄的人重新爱上阅读",
  platform: "抖音",
  goal: "公益倡导",
  audience: "18—35岁的城市青年与亲子家庭",
  duration: "30秒",
  tone: "真诚温暖",
  context: "世界读书日前夕，社区图书馆有志愿者整理旧书、孩子阅读、老人借书的真实画面",
  mustInclude: "社区图书馆、免费借阅、世界读书日",
  avoid: "夸大数据、说教感、贬低电子阅读",
};

const examples: Array<{ title: string; meta: string; form: FormData }> = [
  {
    title: "社区图书馆的一天",
    meta: "抖音 · 公益倡导 · 30秒",
    form: initialForm,
  },
  {
    title: "毕业季旧物循环计划",
    meta: "小红书 · 活动宣传 · 60秒",
    form: {
      topic: "高校毕业季旧物循环活动，毕业生可以把书籍、小家电和生活用品留给学弟学妹",
      platform: "小红书",
      goal: "活动宣传",
      audience: "在校大学生和应届毕业生",
      duration: "60秒",
      tone: "轻松活泼",
      context: "校园毕业季，宿舍楼下设置旧物接收点",
      mustInclude: "活动时间待核实、参与地点待核实、环保与互助",
      avoid: "浪费羞辱、虚构参与人数",
    },
  },
  {
    title: "防范AI换脸诈骗",
    meta: "视频号 · 知识科普 · 60秒",
    form: {
      topic: "帮助中老年人识别AI换脸和拟声诈骗，给出接到亲友紧急转账电话时的核验步骤",
      platform: "视频号",
      goal: "知识科普",
      audience: "中老年人及其家庭成员",
      duration: "60秒",
      tone: "专业可信",
      context: "社区反诈宣传，模拟一通要求紧急转账的视频电话",
      mustInclude: "先挂断、用原号码回拨、与另一位家人核实、不立即转账",
      avoid: "制造恐慌、保证绝对安全、虚构案件数据",
    },
  },
];

const workflow = [
  { label: "理解场景", icon: Lightbulb },
  { label: "匹配平台", icon: Zap },
  { label: "生成脚本", icon: Film },
  { label: "表达自检", icon: ShieldCheck },
];

export default function Home() {
  const [form, setForm] = useState<FormData>(initialForm);
  const [output, setOutput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [stage, setStage] = useState(0);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"demo" | "live" | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isGenerating) return;
    const timer = window.setInterval(() => {
      setStage((current) => Math.min(current + 1, 3));
    }, 650);
    return () => window.clearInterval(timer);
  }, [isGenerating]);

  const inputLength = useMemo(() => form.topic.length, [form.topic]);

  function update<K extends keyof FormData>(key: K, value: FormData[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function generate(revision?: string) {
    if (form.topic.trim().length < 5 || form.audience.trim().length < 2) {
      setError("请先填写至少5个字的主题和明确的目标受众。 ");
      return;
    }

    setError("");
    setIsGenerating(true);
    setStage(0);
    if (!revision) setOutput("");

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          ...(revision && output ? { previousDraft: output, revision } : {}),
        }),
      });

      if (!response.ok || !response.body) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.error || "生成失败，请稍后再试");
      }

      setMode(response.headers.get("X-Agent-Mode") === "live" ? "live" : "demo");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let result = "";
      setOutput("");

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        result += decoder.decode(value, { stream: true });
        setOutput(result);
      }
      setStage(3);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "生成失败，请稍后再试");
    } finally {
      setIsGenerating(false);
    }
  }

  async function copyOutput() {
    await navigator.clipboard.writeText(output);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  function downloadOutput() {
    const blob = new Blob([output], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `镜策-${form.platform}-脚本.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function reset() {
    setOutput("");
    setMode(null);
    setError("");
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-wrap">
          <div className="brand-mark"><Film size={20} strokeWidth={2.3} /></div>
          <div>
            <div className="brand-name">镜策 <span>SceneScript</span></div>
          </div>
        </div>
      </header>

      <section className="hero-strip">
        <div>
          <div className="eyebrow"><Sparkles size={14} /> 不只写文案，更理解发布场景</div>
          <h1>把一个想法，变成<span>真正能拍的脚本</span></h1>
        </div>
        <div className="hero-stat"><strong>5</strong><span>主流平台<br />精准适配</span></div>
        <div className="hero-stat"><strong>4</strong><span>阶段工作流<br />透明可见</span></div>
      </section>

      <div className="workspace">
        <aside className="brief-panel">
          <div className="panel-heading">
            <div><span className="step-num">01</span><h2>创作简报</h2></div>
          </div>

          <form onSubmit={(event: FormEvent) => { event.preventDefault(); void generate(); }}>
            <label className="field-label" htmlFor="topic">主题与核心素材 <em>必填</em></label>
            <div className="textarea-wrap">
              <textarea
                id="topic"
                value={form.topic}
                onChange={(event) => update("topic", event.target.value)}
                placeholder="粘贴报道、活动简介，或描述你想表达的主题……"
                rows={5}
                maxLength={3000}
              />
              <span>{inputLength}/3000</span>
            </div>

            <fieldset>
              <legend className="field-label">发布平台</legend>
              <div className="platform-grid">
                {platforms.map((platform) => (
                  <button
                    type="button"
                    className={form.platform === platform ? "choice active" : "choice"}
                    onClick={() => update("platform", platform)}
                    key={platform}
                  >
                    {platform}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="field-row">
              <SelectField label="传播目标" value={form.goal} values={goals} onChange={(value) => update("goal", value)} />
              <SelectField label="视频/稿件长度" value={form.duration} values={durations} onChange={(value) => update("duration", value)} />
            </div>

            <label className="field-label" htmlFor="audience">目标受众 <em>必填</em></label>
            <input id="audience" value={form.audience} onChange={(event) => update("audience", event.target.value)} />

            <fieldset>
              <legend className="field-label">内容语气</legend>
              <div className="tone-grid">
                {tones.map((tone) => (
                  <button
                    type="button"
                    className={form.tone === tone ? "tone active" : "tone"}
                    onClick={() => update("tone", tone)}
                    key={tone}
                  >{tone}</button>
                ))}
              </div>
            </fieldset>

            <details className="advanced" open>
              <summary>场景约束 <span>让结果更准确</span><ChevronDown size={16} /></summary>
              <label className="mini-label" htmlFor="context">场景背景</label>
              <textarea id="context" rows={2} value={form.context} onChange={(event) => update("context", event.target.value)} />
              <div className="field-row compact">
                <div><label className="mini-label" htmlFor="include">必须包含</label><input id="include" value={form.mustInclude} onChange={(event) => update("mustInclude", event.target.value)} /></div>
                <div><label className="mini-label" htmlFor="avoid">避免出现</label><input id="avoid" value={form.avoid} onChange={(event) => update("avoid", event.target.value)} /></div>
              </div>
            </details>

            {error && <div className="error-message">{error}</div>}
            <button className="generate-button" type="submit" disabled={isGenerating}>
              {isGenerating ? <><LoaderCircle className="spin" size={18} /> 正在创作脚本…</> : <><WandSparkles size={18} /> 开始智能创作 <ArrowRight size={18} /></>}
            </button>
            <p className="form-note"><ShieldCheck size={13} /> 内容由 AI 生成，发布前请核验事实与授权</p>
          </form>
        </aside>

        <section className="result-panel">
          <div className="result-top">
            <div className="panel-heading result-heading">
              <div><span className="step-num">02</span><h2>脚本工作台</h2></div>
              {mode && <span className={mode === "live" ? "mode-badge live" : "mode-badge"}>{mode === "live" ? "实时模型" : "演示模式"}</span>}
            </div>
            <div className="workflow-bar">
              {workflow.map(({ label, icon: Icon }, index) => (
                <div className={`workflow-step ${output || isGenerating ? (index <= stage ? "done" : "") : ""}`} key={label}>
                  <div>{index < stage || (!isGenerating && output) ? <Check size={14} /> : <Icon size={14} />}</div>
                  <span>{label}</span>
                  {index < workflow.length - 1 && <i />}
                </div>
              ))}
            </div>
          </div>

          {!output && !isGenerating ? (
            <div className="empty-state">
              <div className="empty-visual">
                <div className="paper paper-back" />
                <div className="paper paper-front"><Sparkles size={28} /><span /><span /><span /></div>
                <div className="orbit orbit-one" />
                <div className="orbit orbit-two" />
              </div>
              <h3>从一个真实场景开始</h3>
              <p>选择左侧参数，镜策会先理解传播语境，再给出可以直接拍摄的完整分镜。</p>
              <div className="example-heading"><span /> 或试试这些场景 <span /></div>
              <div className="examples">
                {examples.map((example) => (
                  <button key={example.title} type="button" onClick={() => setForm(example.form)}>
                    <FileText size={17} /><div><strong>{example.title}</strong><span>{example.meta}</span></div><ArrowRight size={15} />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="output-wrap">
              <div className="output-meta">
                <div><span>{form.platform}</span><span>{form.duration}</span><span>{form.tone}</span></div>
                <div className="output-actions">
                  <button type="button" onClick={copyOutput} disabled={!output}>{copied ? <Check size={15} /> : <Clipboard size={15} />}{copied ? "已复制" : "复制"}</button>
                  <button type="button" onClick={downloadOutput} disabled={!output}><Download size={15} />下载</button>
                  <button type="button" onClick={reset}><RefreshCcw size={15} />重置</button>
                </div>
              </div>
              <article className="markdown-body" aria-live="polite">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{output || "正在理解你的创作场景……"}</ReactMarkdown>
                {isGenerating && <span className="typing-cursor" />}
              </article>
              {!isGenerating && output && (
                <div className="revision-box">
                  <div><Sparkles size={17} /><span><strong>继续打磨</strong> 保持事实不变，快速调整表达</span></div>
                  <div>
                    {["增强前3秒吸引力", "语言更口语化", "压缩整体篇幅", "表达更克制可信"].map((item) => (
                      <button type="button" onClick={() => void generate(item)} key={item}>{item}</button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
      <footer><span>镜策 SceneScript</span><span>场景先于表达 · 事实重于流量</span></footer>
    </main>
  );
}

function SelectField<T extends string>({ label, value, values, onChange }: { label: string; value: T; values: readonly T[]; onChange: (value: T) => void }) {
  return (
    <label className="select-field">
      <span className="field-label">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value as T)}>
        {values.map((item) => <option key={item}>{item}</option>)}
      </select>
      <ChevronDown size={16} />
    </label>
  );
}
