import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "镜策 SceneScript｜场景敏感型新媒体脚本智能体",
  description: "根据平台、受众、目标与时长生成可执行的新媒体分镜脚本。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
