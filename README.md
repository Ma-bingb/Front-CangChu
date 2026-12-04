# 仓储管理系统前端

使用 Node.js 22.18+ 或 24.12+。先启动 `Back` 后端，再运行：

```powershell
npm install
npm run dev
```

开发服务器将 `/api` 代理到 `http://localhost:8080`。生产部署时需由同源反向代理转发 `/api`，以便 Session Cookie 正常工作。运行 `npm run build` 检查类型并构建。
