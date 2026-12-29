# 安全策略

## 报告漏洞

请不要公开开 issue。请通过本仓库 **Security → Report a vulnerability** 提交私密报告（GitHub Security Advisory），
或直接联系仓库所有者（GitHub 主页）。收到后会尽快确认并在修复后公开说明。

## 范围

本仓库是HF 探索打卡：单个 HTML 文件的 Hugging Face 上手路线与进度记录。重点关注：

- `index.html` 前端脚本的注入 / XSS
- 私有 Gist 同步逻辑（Token 保存、权限范围、清除是否彻底）
- 提交进仓库的凭据、Token 或个人信息泄露
- 依赖供应链与 GitHub Actions 工作流权限问题

不包含：Hugging Face 平台自身的问题与课程内容勘误（欢迎开 issue）。

## 已知设计

- 仓库不含任何密钥；无构建、无后端、无统计脚本。
- 可选跨设备同步使用用户自己的私有 Gist：Token 只保存在本机浏览器，仅需 `gist` 权限，不写入页面、不上传仓库；进度默认只存 `localStorage`。
