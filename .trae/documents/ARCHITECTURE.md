## 1. 架构设计

```mermaid
graph TD
    subgraph "前端 (React)"
        A["钢琴弹奏页"] --> B["Web Audio API"]
        A --> C["录制管理"]
        D["音乐盒广场页"] --> E["作品列表"]
        D --> F["作品详情与评论"]
    end
    subgraph "后端 (Express)"
        G["作品API"] --> H["内存/文件存储"]
        I["评论API"] --> H
        J["点赞API"] --> H
    end
    A --> G
    D --> G
    D --> I
    D --> J
```

## 2. 技术描述

- 前端：React@18 + TypeScript + Vite + TailwindCSS@3 + Zustand
- 后端：Express@4 + TypeScript
- 初始化工具：vite-init
- 数据存储：内存存储（JSON文件持久化）
- 音频：Web Audio API

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 钢琴弹奏页面 |
| /gallery | 音乐盒广场 |
| /gallery/:id | 作品详情页 |

## 4. API 定义

```typescript
// 作品类型
interface MelodyNote {
  note: string;
  frequency: number;
  startTime: number;
  duration: number;
  key: string;
}

interface Melody {
  id: string;
  title: string;
  author: string;
  notes: MelodyNote[];
  duration: number;
  createdAt: number;
  likes: number;
  likedBy: string[];
}

interface Comment {
  id: string;
  melodyId: string;
  author: string;
  content: string;
  createdAt: number;
}

// API 响应
interface ApiResponse<T> {
  success: boolean;
  data: T;
}

// 获取作品列表
GET /api/melodies?sort=hot|latest

// 获取单个作品
GET /api/melodies/:id

// 创建作品
POST /api/melodies
Request: { title: string; author: string; notes: MelodyNote[]; duration: number }

// 点赞作品
POST /api/melodies/:id/like

// 获取评论
GET /api/melodies/:id/comments

// 发表评论
POST /api/melodies/:id/comments
Request: { author: string; content: string }
```

## 5. 服务器架构

```mermaid
graph LR
    A["Router"] --> B["Controller"]
    B --> C["Service"]
    C --> D["Storage (JSON文件)"]
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    MELODY {
        string id PK
        string title
        string author
        json notes
        number duration
        number createdAt
        number likes
        json likedBy
    }
    COMMENT {
        string id PK
        string melodyId FK
        string author
        string content
        number createdAt
    }
    MELODY ||--o{ COMMENT : has
```

### 6.2 数据存储

使用 JSON 文件存储在 `api/data/melodies.json` 和 `api/data/comments.json`

初始化示例数据已包含。
