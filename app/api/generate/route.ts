import { buildDemoScript } from "@/lib/demo";
import { buildDeterministicScript, formatGeneratedScript, parseCompactScript } from "@/lib/generated-script";
import { buildUserPrompt, MODEL_ID, SYSTEM_PROMPT } from "@/lib/prompt";
import { scriptRequestSchema } from "@/lib/schema";

export const runtime = "nodejs";
export const maxDuration = 90;

function textStream(content: string) {
  const encoder = new TextEncoder();
  let position = 0;

  return new ReadableStream({
    async pull(controller) {
      if (position >= content.length) {
        controller.close();
        return;
      }
      const size = 12 + Math.floor(Math.random() * 20);
      const chunk = content.slice(position, position + size);
      position += size;
      controller.enqueue(encoder.encode(chunk));
      await new Promise((resolve) => setTimeout(resolve, 12));
    },
  });
}

async function collectSiliconFlowStream(stream: ReadableStream<Uint8Array>) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let content = "";

  const consume = (line: string) => {
    const event = line.trim();
    if (!event.startsWith("data:") || event === "data: [DONE]") return;
    try {
      const payload = JSON.parse(event.slice(5).trim());
      const delta = payload.choices?.[0]?.delta?.content;
      if (typeof delta === "string") content += delta;
    } catch {
      // Ignore malformed individual provider events; the complete result is validated below.
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    lines.forEach(consume);
  }
  if (buffer) consume(buffer);
  return content;
}

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "请求格式无效" }, { status: 400 });
  }

  const parsed = scriptRequestSchema.safeParse(json);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "请检查输入内容" },
      { status: 422 },
    );
  }

  const apiKey = process.env.SILICONFLOW_API_KEY?.trim();
  if (!apiKey) {
    return new Response(textStream(buildDemoScript(parsed.data)), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
        "X-Agent-Mode": "demo",
        "X-Agent-Model": MODEL_ID,
      },
    });
  }

  const baseUrl = (process.env.SILICONFLOW_BASE_URL || "https://api.siliconflow.cn/v1").replace(/\/$/, "");
  let upstream: Response;
  try {
    upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL_ID,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: buildUserPrompt(parsed.data) },
        ],
        temperature: 0.5,
        top_p: 0.8,
        max_tokens: 1600,
        stream: true,
      }),
      signal: AbortSignal.timeout(85_000),
    });
  } catch (cause) {
    console.error("SiliconFlow connection failed", cause instanceof Error ? cause.message : "unknown error");
    return Response.json({ error: "无法连接模型服务，请检查网络后重试" }, { status: 503 });
  }

  if (!upstream.ok) {
    const detail = await upstream.text();
    console.error("SiliconFlow request failed", upstream.status, detail.slice(0, 500));
    const message = upstream.status === 401
      ? "SiliconFlow API Key 无效，请检查本地配置"
      : upstream.status === 429
        ? "免费模型当前请求较多，请稍后重试"
        : "模型服务暂时不可用，请稍后重试";
    return Response.json({ error: message }, { status: upstream.status });
  }

  if (!upstream.body) {
    return Response.json({ error: "模型未返回有效脚本，请重试" }, { status: 502 });
  }
  let rawContent: string;
  try {
    rawContent = await collectSiliconFlowStream(upstream.body);
  } catch {
    return Response.json({ error: "读取模型结果失败，请重试" }, { status: 502 });
  }
  const validated = parseCompactScript(rawContent);
  if (!validated.success) {
    console.error("SiliconFlow compact output failed validation", {
      length: rawContent.length,
      fields: rawContent.match(/[A-Z]+(?=::)/g) || [],
      issues: validated.error.issues.slice(0, 8).map((issue) => `${issue.path.join(".")}: ${issue.message}`),
    });
  }

  const finalScript = validated.success ? validated.data : buildDeterministicScript(parsed.data);

  return new Response(textStream(formatGeneratedScript(finalScript, parsed.data)), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Accel-Buffering": "no",
      "X-Agent-Mode": "live",
      "X-Agent-Model": MODEL_ID,
      "X-Agent-Validated": validated.success ? "model" : "repaired",
    },
  });
}
