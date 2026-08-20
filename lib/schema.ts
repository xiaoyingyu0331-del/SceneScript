import { z } from "zod";

export const platforms = ["抖音", "小红书", "视频号", "B站", "公众号"] as const;
export const goals = ["知识科普", "品牌传播", "活动宣传", "公益倡导", "产品种草"] as const;
export const tones = ["真诚温暖", "轻松活泼", "专业可信", "克制有力", "故事感"] as const;
export const durations = ["15秒", "30秒", "60秒", "90秒", "图文长稿"] as const;

export const scriptRequestSchema = z.object({
  topic: z.string().trim().min(5, "主题至少需要 5 个字").max(3000, "主题不能超过 3000 字"),
  platform: z.enum(platforms),
  goal: z.enum(goals),
  audience: z.string().trim().min(2, "请填写目标受众").max(100),
  duration: z.enum(durations),
  tone: z.enum(tones),
  context: z.string().trim().max(500).default(""),
  mustInclude: z.string().trim().max(500).default(""),
  avoid: z.string().trim().max(500).default(""),
  previousDraft: z.string().max(20000).optional(),
  revision: z.string().max(100).optional(),
});

export type ScriptRequest = z.infer<typeof scriptRequestSchema>;
