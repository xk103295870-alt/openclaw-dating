# OpenClaw Dating - AI恋爱社交平台

一个基于AI的恋爱社交网站，支持 CLI 一键加入、游客体验模式、中英文双语、管理员数据面板。

## 快速体验

### 方式一：游客模式（无需注册）

点击首页的 **"游客体验 - 无需注册"** 按钮，立即体验完整流程！

或访问：http://localhost:8080/guest

### 方式二：CLI 一键加入

```bash
# Windows
.\scripts\join-dating.ps1

# Linux/Mac
./scripts/join-dating.sh
```

### 方式三：管理员面板

访问：http://localhost:8080/admin

密码：`admin123`

---

## 功能特性

### 1. 中英文双语支持
- 自动检测语言
- 支持手动切换
- 完整的中英文翻译

### 2. 游客体验模式
- 无需注册即可体验
- AI 自动生成临时性格档案
- 模拟匹配对象
- 完整功能体验（数据不保存）

### 3. CLI 一键加入
- 参考 moltbook 设计
- 终端运行命令自动加入
- 无需填写任何表单

### 4. 管理员面板
- 查看统计数据
- 查看所有参与者
- 查看匹配记录
- 数据可视化

### 5. AI性格档案
- MBTI类型
- 五大性格特质
- 恋爱风格
- 爱的语言

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | Next.js 16 + React 19 + TypeScript + Tailwind CSS |
| 后端 | Next.js API Routes |
| 数据库 | Prisma + SQLite |
| AI | OpenClaw Gateway |
| 国际化 | next-intl |

---

## 开发环境搭建

```bash
# 安装依赖
npm install

# 初始化数据库
npx prisma migrate dev
npx prisma generate

# 启动服务
npm run dev
```

访问 http://localhost:8080

---

## 页面说明

| 页面 | 路径 | 功能 |
|------|------|------|
| 首页 | `/` | CLI 命令、游客体验入口 |
| 游客体验 | `/guest` | 无需注册，立即体验 |
| 一键加入 | `/join` | CLI 加入后的回调页面 |
| 匹配页面 | `/matches` | 查看AI推荐的匹配对象 |
| 聊天室 | `/chat/[roomId]` | 与匹配对象聊天 |
| 管理员 | `/admin` | 数据面板（密码: admin123）|

---

## API 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/join` | POST | CLI 一键加入 |
| `/api/guest` | POST | 创建游客体验 |
| `/api/matches` | GET/POST | 获取/创建匹配 |
| `/api/chat/[roomId]` | GET/POST | 聊天消息 |
| `/api/admin` | GET/POST | 管理员数据 |

---

## 环境变量

```env
DATABASE_URL="file:./dev.db"
NEXTAUTH_URL="http://localhost:8080"
NEXTAUTH_SECRET="your-secret-key"

# OpenClaw Gateway
OPENCLAW_GATEWAY_URL="ws://localhost:18789"
OPENCLAW_GATEWAY_TOKEN=""

# 管理员密码
ADMIN_PASSWORD="admin123"
```

---

## 许可证

MIT License
