# MerryBox 上线部署与真机分享指南

当前项目已针对 **H5 移动端、微信内打开、短链持久化与扫码海报传播** 完成就绪配置。

---

## 方式三：自有 Linux 服务器一行命令永久部署（已适配 CentOS 7.9）

项目内已提供零额外依赖的生产服务 [server.mjs](server.mjs) 与兼容 CentOS 7.9（glibc 2.17）的一键部署脚本 [deploy-centos7.sh](deploy-centos7.sh)：

1. 在云控制台安全组放行入站 **TCP 80** 端口。
2. 登录服务器后执行：

```bash
curl -fsSL https://raw.githubusercontent.com/sweet1998/merrybox/main/deploy-centos7.sh | bash
```

脚本会自动安装兼容 Node 20、拉取仓库、构建 `dist/`、注册 `merrybox` 系统服务（开机自启 + 异常自动重启），并开启 `/api/cards` 磁盘持久化（`.merrybox-cards.json`）。

---

## 方式一：10 秒内直接用微信真机预览（本地穿透）

本机已安装 `cloudflared`，无需注册账号，一条命令即可生成公网 HTTPS 地址发到微信里体验完整三幕剧拆信流程：

```bash
# 1. 确保本地开发服务在 5173 端口运行
npm run dev -- --port 5173 --strictPort

# 2. 另开一个终端生成公网 HTTPS 临时域名
cloudflared tunnel --url http://localhost:5173
```

复制终端输出的 `https://xxxx.trycloudflare.com` 在微信或手机浏览器中打开即可，此时 `/api/cards` 短链会保存在本地 `.merrybox-cards.json`。

---

## 方式二：3 分钟永久上线（Vercel + 免费 Upstash Redis）

为了保证朋友在春节/圣诞期间随时通过 `/c/xxxxxx` 短链稳定拆信（并支持上传自定义合照生成短链），建议绑定一个免费 Redis KV：

1. 将代码推送到 GitHub 仓库，并在 [Vercel](https://vercel.com) 中 Import 该仓库（Framework Preset 自动识别为 `Vite`）。
2. 在 [Upstash Console](https://console.upstash.com) 创建一个免费 Redis 数据库（或直接在 Vercel 项目的 **Storage** 页绑定 Upstash Redis / Vercel KV）。
3. 在 Vercel 项目 **Settings → Environment Variables** 确认以下环境变量：
   - `UPSTASH_REDIS_REST_URL`（或 `KV_REST_API_URL`）
   - `UPSTASH_REDIS_REST_TOKEN`（或 `KV_REST_API_TOKEN`）
   - （可选，用于 AI 写一句）`AI_API_BASE_URL` / `AI_API_KEY` / `AI_MODEL`
4. 重新部署一次（Redeploy）。

### 部署自检

上线后在浏览器访问：

```text
https://你的域名/api/cards?health=1
```

- 返回 `{"ok":true,"storage":"kv"}`：永久短链与自定义照片短链均已就绪（默认保存 90 天）。
- 若未绑定 KV（返回 `"unconfigured"`），系统会自动退化为无后端的 `?c=...` 紧凑静态链接（内置插画同样永久可分享），并在「封缄送出」完成后可直接导出 **1080×1440 扫码拆礼海报** 发给朋友或朋友圈。
