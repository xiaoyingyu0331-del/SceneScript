# 镜策 SceneScript

> 场景敏感型新媒体脚本写作智能体，支持本地部署并接入 SiliconFlow 大模型 API。

镜策面向新媒体运营、校园融媒体、公益及政务宣传场景。它不把所有任务都当成同一种“文案生成”，而是结合发布平台、目标受众、传播目标、内容时长、语气和现实背景，依次完成场景研判、结构规划、分镜创作和表达自检。

## 功能展示

### 创作简报与关键交互

![创作简报与智能工作流](public/screenshots/01-workbench.png)

### 场景研判与脚本结果

![场景研判与创作策略](public/screenshots/02-scene-analysis.png)

### 完整分镜脚本

![完整分镜脚本](public/screenshots/03-script-result.png)

## 适用场景

| 平台 | 适配重点 | 常见用途 |
|---|---|---|
| 抖音 | 前3秒、短句、快节奏、互动动作 | 科普、活动、公益短视频 |
| 小红书 | 真实感、可收藏结构、标题与标签 | 经验分享、种草、活动记录 |
| 视频号 | 可信克制、熟人传播、社会价值 | 社区、公益、政务信息 |
| B站 | 背景完整、章节感、信息密度 | 深度科普、中长视频 |
| 公众号 | 标题导语、移动阅读、完整论述 | 图文报道、观点与活动复盘 |

## 核心能力

- 场景化简报：平台、目标、受众、时长、语气和内容边界共同参与生成。
- 可执行分镜：输出镜头、时长、画面、台词、字幕、声音与转场。
- 平台衍生内容：同时生成标题、发布文案和话题标签。
- 表达自检：明确提示时长、事实核查点和潜在表达风险。
- 流式输出：实时展示模型生成过程。
- 结构化容错：模型输出不完整时由服务端补齐必要字段，避免免费实例波动破坏页面。
- 二次打磨：支持增强开场、口语化、压缩篇幅和克制表达。
- 离线演示：没有 API Key 时仍可展示完整交互，并明确标记演示结果。

## 技术栈

- Next.js 16 + React 19 + TypeScript
- Zod 输入校验
- SiliconFlow OpenAI 兼容 API
- Vitest
- Docker / Docker Compose

## 本地启动

### 1. 安装环境

需要 Node.js 20.9 或更高版本。

```bash
npm install
```

### 2. 配置 SiliconFlow API Key

复制环境变量模板：

```bash
cp .env.example .env.local
```

用文本编辑器打开 `.env.local`，只替换第一项：

```dotenv
SILICONFLOW_API_KEY=你的真实密钥
SILICONFLOW_BASE_URL=https://api.siliconflow.cn/v1
```

注意：

- 不要给密钥添加引号或多余空格。
- 不要把真实密钥粘贴到 Issue、README、截图或聊天记录中。
- `.env.local` 已被 Git 忽略，不会随代码提交。
- 模型 ID 已在服务端固定，无须填写。

### 3. 启动应用

```bash
npm run dev
```

浏览器打开 [http://localhost:3000](http://localhost:3000)。

可访问 [http://localhost:3000/api/health](http://localhost:3000/api/health) 检查状态。返回 `"mode":"live"` 表示 Key 已加载；返回 `"mode":"demo"` 表示当前仍为演示模式。

修改 `.env.local` 后需要停止并重新运行开发服务器。

生产模式本地运行：

```bash
npm run build
npm run start
```

## Docker 部署

先创建 `.env.local`，再执行：

```bash
docker compose up --build
```

服务默认运行在 [http://localhost:3000](http://localhost:3000)。

## 验证

```bash
npm run check
```

该命令会依次执行 TypeScript 类型检查、单元测试和生产构建。

## 项目结构

```text
app/                   页面、样式及服务端 API
lib/                   输入模型、提示词和演示结果
tests/                 单元测试
docs/                  架构说明
public/screenshots/    验收截图
```

详细请求链路及安全边界参见 [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)。

## 数据安全

模型配置集中在服务端，前端无法修改。浏览器只访问本项目的服务端接口，API Key 不会下发到前端。生成内容可能包含错误，正式发布前仍应核验事实、素材授权和平台规则。

## License

[MIT](LICENSE)
