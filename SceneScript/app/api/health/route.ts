import { MODEL_ID } from "@/lib/prompt";

export async function GET() {
  return Response.json({
    status: "ok",
    provider: "SiliconFlow",
    model: MODEL_ID,
    mode: process.env.SILICONFLOW_API_KEY?.trim() ? "live" : "demo",
  });
}
