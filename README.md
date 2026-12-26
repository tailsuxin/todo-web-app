# todo-web-app

## 本地待办 API 后端

独立后端位于 `backend/`，使用 Node.js、Express 和 SQLite；它不连接或修改现有静态前端。需要 Node.js 22.5 或更高版本（使用内置 `node:sqlite`）。

```sh
cd backend
npm install
npm test
npm start
```

服务默认监听 `http://localhost:3000`。可通过 `PORT` 指定端口，例如 `PORT=3001 npm start`。SQLite 数据库默认保存在 `backend/.data/todos.sqlite`，也可用 `TODO_DB_PATH` 指定其他路径。数据库目录、`node_modules` 和环境密钥文件均已加入 `.gitignore`。

API：`GET /api/health`、`GET /api/todos`、`POST /api/todos`、`PATCH /api/todos/:id` 和 `DELETE /api/todos/:id`。写请求使用 JSON；新建待办示例：`{"title":"Buy milk"}`。`PATCH` 可传 `title`、`completed`（布尔值）或两者。
# 今日待办

使用原生 HTML、CSS 和 JavaScript 实现的轻量待办清单，无需安装依赖。

## 预览

在仓库根目录启动一个本地静态服务器：

```sh
python3 -m http.server 8000
```

然后在浏览器打开 <http://localhost:8000>。也可以直接打开 `index.html`。

## 使用与测试

- 输入内容并按 Enter 或点击“添加”创建待办。
- 点击待办前的勾选按钮标记完成或恢复未完成；点击右侧 × 删除。
- 使用“全部 / 未完成 / 已完成”筛选清单。
- 点击“清除已完成”移除所有已完成项，未完成项会保留；没有已完成项时按钮不可用。
- 刷新页面后，待办仍会从浏览器 `localStorage` 中恢复。

无需构建步骤或依赖。可在桌面和窄屏手机尺寸下检查布局与上述交互。
