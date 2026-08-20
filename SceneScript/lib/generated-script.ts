import { z } from "zod";
import type { ScriptRequest } from "./schema";

const text = (max = 1000) => z.preprocess(
  (value) => typeof value === "number" ? String(value) : value,
  z.string().trim().min(1).max(max),
);

export const generatedScriptSchema = z.object({
  sceneAnalysis: text(800),
  strategy: z.object({
    coreAngle: text(300),
    opening: text(300),
    emotionalArc: text(300),
    platformFit: text(300),
  }),
  titles: z.object({
    main: text(100),
    alternatives: z.array(text(100)).min(1).max(3),
  }),
  shots: z.array(z.object({
    shot: text(20),
    duration: text(30),
    visual: text(500),
    voiceover: text(700),
    subtitle: text(200),
    audio: text(200),
  })).min(3).max(8),
  publishCopy: text(1500),
  hashtags: z.array(text(50)).min(2).max(8),
  review: z.object({
    pacing: text(300),
    facts: text(400),
    risks: text(400),
    suggestion: text(400),
  }),
});

export type GeneratedScript = z.infer<typeof generatedScriptSchema>;

export function buildDeterministicScript(input: ScriptRequest): GeneratedScript {
  const topic = input.topic.replace(/\s+/g, " ").slice(0, 42);
  const scene = input.context || "与目标受众日常生活相关的真实场景";
  const required = input.mustInclude || "主题中的关键信息";
  const timing: Record<ScriptRequest["duration"], string[]> = {
    "15秒": ["0—3秒", "3—7秒", "7—11秒", "11—15秒"],
    "30秒": ["0—3秒", "3—9秒", "9—17秒", "17—25秒", "25—30秒"],
    "60秒": ["0—5秒", "5—15秒", "15—30秒", "30—45秒", "45—60秒"],
    "90秒": ["0—6秒", "6—22秒", "22—45秒", "45—68秒", "68—90秒"],
    "图文长稿": ["导语", "第一部分", "第二部分", "第三部分", "结语"],
  };
  const time = timing[input.duration];
  const shotIdeas = [
    { visual: "主题相关的细节特写，人物动作突然停顿", voiceover: `“关于${topic}，有一个细节常被我们忽略。”`, subtitle: "先看见这个细节", audio: "环境音收紧，轻提示音" },
    { visual: `${scene.slice(0, 45)}，用两个真实细节交代环境`, voiceover: "“答案不在口号里，而在每天都会发生的真实场景中。”", subtitle: "从真实场景开始", audio: "两次干净切镜" },
    { visual: "关键信息依次出现，主体与细节同框", voiceover: `“记住这几个关键词：${required.slice(0, 45)}。”`, subtitle: required.slice(0, 18), audio: "关键词随节奏出现" },
    { visual: "人物采取一个具体行动，画面由静到动", voiceover: "“改变不必轰轰烈烈，一个今天就能做到的行动，也会让事情向前一步。”", subtitle: "从一个行动开始", audio: "音乐转暖，慢推镜头" },
    { visual: "回到人物正面，主题文字与行动提示定格", voiceover: `“关于${topic}，你最想了解哪一点？留言告诉我们。”`, subtitle: "收藏 · 关注 · 留下问题", audio: "音乐收束，片尾标识" },
  ];

  return {
    sceneAnalysis: `应从具体生活细节进入，先建立“这与我有关”的感受，再传递${input.goal}所需的核心信息。表达保持${input.tone}，对未经素材确认的数据不作推断。`,
    strategy: {
      coreAngle: `把“${topic}”转化为一个可感知的日常瞬间`,
      opening: "前3秒使用细节特写和问题式旁白建立注意力",
      emotionalArc: "好奇 → 看见 → 理解 → 采取行动",
      platformFit: `${input.platform}语境下使用短句、清晰信息点和自然互动`,
    },
    titles: {
      main: `从一个真实场景，看见${topic.slice(0, 16)}`,
      alternatives: [`这件小事，可能正与你有关`, `关于${topic.slice(0, 14)}，先记住这几点`],
    },
    shots: shotIdeas.slice(0, time.length).map((shot, index) => ({ shot: String(index + 1).padStart(2, "0"), duration: time[index], ...shot })),
    publishCopy: `很多重要的改变，都始于一次认真看见。今天从一个真实场景出发，重新认识“${topic}”。如果它也与你有关，欢迎收藏并留下你的问题。`,
    hashtags: [input.goal, `${input.platform}脚本`, "新媒体创作", "内容表达"],
    review: {
      pacing: `按${input.duration}设计，开场、信息、行动和互动结构完整`,
      facts: "发布前核实活动时间、地点、主体信息与素材来源",
      risks: `避免出现：${input.avoid || "夸大数据、绝对化结论及未经授权的素材"}`,
      suggestion: "优先使用真实同期声，并补充一个可核验的场景细节",
    },
  };
}

export function parseCompactScript(raw: string) {
  const values = new Map<string, string[]>();
  const shots: Array<{ shot: string; duration: string; visual: string; voiceover: string; subtitle: string; audio: string }> = [];
  let currentShot: (typeof shots)[number] | null = null;
  const fieldPattern = /(SCENE|CORE|OPENING|EMOTION|PLATFORM|TITLE|ALT|SHOT|DURATION|VISUAL|VOICE|SUBTITLE|AUDIO|COPY|TAGS|PACING|FACTS|RISKS|SUGGESTIONN?)\**\s*(?:::|:|：)\s*/g;
  const matches = Array.from(raw.matchAll(fieldPattern));

  const finishShot = () => {
    if (currentShot) shots.push(currentShot);
    currentShot = null;
  };

  for (let index = 0; index < matches.length; index += 1) {
    const match = matches[index];
    const key = match[1] === "SUGGESTIONN" ? "SUGGESTION" : match[1];
    const start = (match.index || 0) + match[0].length;
    const end = matches[index + 1]?.index ?? raw.length;
    const value = raw.slice(start, end)
      .replace(/\s*END\s*$/i, "")
      .replace(/^[\s|>*#-]+|[\s|>*#-]+$/g, "")
      .trim();
    if (!value) continue;

    if (key === "SHOT") {
      finishShot();
      const parts = value.split(/\s*\|{1,2}\s*/).map((part) => part.trim()).filter(Boolean);
      currentShot = {
        shot: parts[0] || "",
        duration: parts[1] || "",
        visual: parts[2] || "",
        voiceover: parts[3] || "",
        subtitle: parts[4] || "",
        audio: parts[5] || "",
      };
      continue;
    }

    if (currentShot && ["DURATION", "VISUAL", "VOICE", "SUBTITLE", "AUDIO"].includes(key)) {
      if (key === "DURATION") currentShot.duration = value;
      if (key === "VISUAL") currentShot.visual = value;
      if (key === "VOICE") currentShot.voiceover = value;
      if (key === "SUBTITLE") currentShot.subtitle = value;
      if (key === "AUDIO") currentShot.audio = value;
      continue;
    }

    const current = values.get(key) || [];
    current.push(value);
    values.set(key, current);
  }
  finishShot();

  const one = (key: string) => values.get(key)?.[0] || "";

  return generatedScriptSchema.safeParse({
    sceneAnalysis: one("SCENE"),
    strategy: {
      coreAngle: one("CORE"),
      opening: one("OPENING"),
      emotionalArc: one("EMOTION"),
      platformFit: one("PLATFORM"),
    },
    titles: { main: one("TITLE"), alternatives: values.get("ALT") || [] },
    shots,
    publishCopy: one("COPY"),
    hashtags: one("TAGS").split(/[，,、]/).map((tag) => tag.trim()).filter(Boolean),
    review: {
      pacing: one("PACING"),
      facts: one("FACTS") || "发布前核实活动时间、地点、主体信息与素材来源",
      risks: one("RISKS") || "避免夸大数据、绝对化结论及使用未经授权的人物素材",
      suggestion: one("SUGGESTION") || "优先使用真实同期声与可核验的场景细节",
    },
  });
}

function cell(value: string) {
  return value.replace(/\|/g, "｜").replace(/\r?\n/g, "<br>");
}

export function formatGeneratedScript(script: GeneratedScript, input: ScriptRequest) {
  const alternatives = script.titles.alternatives
    .map((title, index) => `${index + 1}. ${title}`)
    .join("\n");
  const rows = script.shots
    .map((shot) => `| ${cell(shot.shot)} | ${cell(shot.duration)} | ${cell(shot.visual)} | ${cell(shot.voiceover)} | ${cell(shot.subtitle)} | ${cell(shot.audio)} |`)
    .join("\n");
  const hashtags = script.hashtags
    .map((tag) => `#${tag.replace(/^#+/, "").replace(/\s+/g, "")}`)
    .join(" ");

  return `# 场景研判

面向**${input.audience}**。${script.sceneAnalysis}

## 创作策略

- **核心切口：** ${script.strategy.coreAngle}
- **开场方式：** ${script.strategy.opening}
- **情绪路径：** ${script.strategy.emotionalArc}
- **平台适配：** ${script.strategy.platformFit}

## 成片标题

**主标题：** ${script.titles.main}

备选标题：
${alternatives}

## 分镜脚本

| 镜头 | 时长 | 画面 | 旁白/台词 | 字幕 | 声音/转场 |
|---|---:|---|---|---|---|
${rows}

## 发布文案

${script.publishCopy}

${hashtags}

## 创作自检

- **时长与节奏：** ${script.review.pacing}
- **事实核查：** ${script.review.facts}
- **表达风险：** ${script.review.risks}
- **优化建议：** ${script.review.suggestion}`;
}
