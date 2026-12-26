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