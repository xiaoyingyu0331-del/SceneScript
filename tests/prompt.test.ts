import { describe, expect, it } from "vitest";
import { buildDemoScript } from "../lib/demo";
import { buildDeterministicScript, formatGeneratedScript, generatedScriptSchema, parseCompactScript } from "../lib/generated-script";
import { buildUserPrompt, MODEL_ID, SYSTEM_PROMPT } from "../lib/prompt";
import { scriptRequestSchema, type ScriptRequest } from "../lib/schema";

const request: ScriptRequest = {
  topic: "社区图书馆在世界读书日开展免费借阅活动",
  platform: "抖音",
  goal: "公益倡导",
  audience: "城市青年和亲子家庭",
  duration: "30秒",
  tone: "真诚温暖",
  context: "社区图书馆",
  mustInclude: "免费借阅",
  avoid: "夸大数据",
};

describe("agent contract", () => {
  it("pins the required free SiliconFlow model", () => {
    expect(MODEL_ID).toBe("Qwen/Qwen2.5-7B-Instruct");
    expect(MODEL_ID.startsWith("Pro/")).toBe(false);
  });

  it("builds a platform-aware prompt without losing constraints", () => {
    const prompt = buildUserPrompt(request);
    expect(prompt).toContain("前3秒");
    expect(prompt).toContain("城市青年和亲子家庭");
    expect(prompt).toContain("夸大数据");
    expect(SYSTEM_PROMPT).toContain("事实核查");
  });

  it("rejects incomplete briefs", () => {
    const result = scriptRequestSchema.safeParse({ ...request, topic: "太短" });
    expect(result.success).toBe(false);
  });

  it("provides a complete offline demo for UI acceptance", () => {
    const demo = buildDemoScript(request);
    expect(demo).toContain("## 分镜脚本");
    expect(demo).toContain("## 创作自检");
    expect(demo).toContain("演示模式");
  });

  it("asks for a complete rewritten draft during revision", () => {
    const prompt = buildUserPrompt({
      ...request,
      previousDraft: "旧脚本",
      revision: "语言更口语化",
    });
    expect(prompt).toContain("语言更口语化");
    expect(prompt).toContain("重新输出一份完整脚本");
  });

  it("validates structured model output and renders a stable table", () => {
    const structured = generatedScriptSchema.parse({
      sceneAnalysis: "从社区日常切入，建立阅读与个人生活的联系。",
      strategy: { coreAngle: "一座图书馆", opening: "细节特写", emotionalArc: "好奇到行动", platformFit: "短句快切" },
      titles: { main: "让阅读发生", alternatives: ["书页之间", "社区的一天"] },
      shots: [1, 2, 3].map((shot) => ({ shot, duration: `${shot}—${shot + 1}秒`, visual: "真实画面", voiceover: "真实台词", subtitle: "字幕", audio: "环境音" })),
      publishCopy: "从社区出发，让阅读发生。",
      hashtags: ["世界读书日", "社区图书馆"],
      review: { pacing: "节奏合理", facts: "核实活动信息", risks: "无夸大", suggestion: "使用真实素材" },
    });
    const markdown = formatGeneratedScript(structured, request);
    expect(markdown).toContain("面向**城市青年和亲子家庭**");
    expect(markdown).toContain("| 1 | 1—2秒 | 真实画面 |");
  });

  it("parses the compact protocol used for the free 7B model", () => {
    const compact = `SCENE:: 从真实阅读场景建立连接
CORE:: 一座社区图书馆
OPENING:: 旧书特写
EMOTION:: 好奇到行动
PLATFORM:: 短句快切
TITLE:: 让阅读发生
ALT:: 书页之间
ALT:: 社区的一天
SHOT: 01
DURATION: 0—3秒
VISUAL: 志愿者整理旧书
VOICE: 一本旧书会去哪里
SUBTITLE: 让书继续旅行
AUDIO: 环境音
SHOT:: 02
DURATION:: 3—8秒
VISUAL:: 孩子翻开绘本
VOICE:: 答案就在这一页
SUBTITLE:: 免费借阅
AUDIO:: 轻快转场
SHOT:: 03
DURATION:: 8—15秒
VISUAL:: 老人与孩子同框
VOICE:: 阅读让我们坐在一起
SUBTITLE:: 阅读没有年龄
AUDIO:: 音乐转暖
COPY:: 让每一本书遇见下一位读者。
TAGS:: 世界读书日,社区图书馆
PACING:: 15秒三镜头
SUGGESTION:: 使用真实同期声
END`;
    const parsed = parseCompactScript(compact);
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.shots).toHaveLength(3);
    expect(parseCompactScript(compact.replace(/\n/g, " ")).success).toBe(true);
  });

  it("builds a safe complete fallback when the free model returns partial output", () => {
    const fallback = buildDeterministicScript(request);
    expect(fallback.shots.length).toBeGreaterThanOrEqual(4);
    expect(fallback.review.facts).toContain("核实");
    expect(formatGeneratedScript(fallback, request)).toContain("## 分镜脚本");
  });
});
