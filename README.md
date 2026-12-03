# 1phoenx.github.io

Phoenix 的个人主页与博客。设计参考 [kevinhyj.github.io](https://kevinhyj.github.io) 的极简学术风：白底、单一赤陶色强调（#d95f49）、大标题、卡片网格。

整站是纯静态站点：文章用 Markdown 撰写，推送到 GitHub 后由 GitHub Actions 自动构建并发布到 GitHub Pages，绑定自定义域名 `aisi.seesea.site`。

## 目录结构

```
.
├─ site.config.json        # 站点信息：名字、导航、GitHub、邮箱、域名
├─ content/
│  ├─ home.json            # 首页文案：大标题、简介、三个关注方向
│  ├─ projects.json        # 项目卡片列表
│  ├─ about.md             # 「关于」页正文
│  └─ posts/               # 文章：一个 .md 就是一篇
├─ assets/
│  ├─ css/styles.css       # 全站样式
│  └─ images/              # 图片（hero.jpg 为首页竖图）
├─ build.mjs               # 构建脚本：Markdown → HTML → dist/
├─ package.json
└─ .github/workflows/deploy.yml   # 推送 main 自动构建发布
```

## 本地预览

需要 Node.js 18+：

```bash
npm install
npm run build      # 生成 dist/
npm run preview    # 打开 http://localhost:8080 查看
```

## 发布一篇文章

1. 在 `content/posts/` 下新建 `my-post.md`（文件名就是网址：`/blog/my-post/`）；
2. 文件开头写头部信息：

   ```yaml
   ---
   title: 文章标题
   date: 2026-12-05
   tags: 标签一, 标签二
   summary: 一句话摘要，会显示在文章列表里。
   ---
   ```

   可选字段：`image: /assets/images/xxx.jpg`（文章卡片封面图）、`deck:`（文章开头的副标题）。
3. 提交推送，等 Actions 变绿即可。

## 首次部署（从零到上线）

1. **创建仓库**：在 GitHub 新建仓库，名字必须是 `1phoenx.github.io`，可见性选 Public。
2. **上传代码**（在本目录下执行）：

   ```bash
   git init
   git add -A
   git commit -m "init blog"
   git branch -M main
   git remote add origin https://github.com/1phoenx/1phoenx.github.io.git
   git push -u origin main
   ```

3. **开启 Pages**：仓库 Settings → Pages → Build and deployment → Source 选 **GitHub Actions**。
   如果首次推送时还没开启，去 Actions 页面把失败的部署任务点 **Re-run** 即可。
4. **配置 DNS**：在 `seesea.site` 的 DNS 管理处添加一条记录：

   | 类型 | 主机记录 | 记录值 |
   | --- | --- | --- |
   | CNAME | `aisi` | `1phoenx.github.io` |

   如果域名托管在 Cloudflare，先保持「仅 DNS」（灰色云朵），等证书签发完成后再考虑开代理。
5. **绑定自定义域名**：仓库 Settings → Pages → Custom domain 填 `aisi.seesea.site` → Save。
   等 DNS check 通过后勾选 **Enforce HTTPS**。证书由 GitHub 免费签发和续期。

之后 `https://aisi.seesea.site` 和 `https://1phoenx.github.io` 都会指向这个站（后者会自动跳转）。

## 常见问题

- **Actions 报权限错误**：Settings → Actions → General → Workflow permissions，确认允许 workflow 运行；本仓库工作流只用到 Pages 官方 action，默认即可。
- **证书一直 pending**：多半是 DNS 还没生效或 Cloudflare 橙色代理挡了验证。等 24h 或先关代理。
- **国内访问慢**：GitHub Pages 在国内速度不稳定，属于正常现象；需要的话之后可以再套一层 CDN。
- **文章没出现**：检查文件名是否以 `.md` 结尾、frontmatter 的 `date` 格式是否为 `YYYY-MM-DD`。

## 自定义清单

- [ ] `site.config.json`：换成你的名字（`title`）、站点标题、邮箱
- [ ] `content/home.json`：首页大标题和简介
- [ ] `content/projects.json`：把占位项目换成真实项目
- [ ] `content/about.md`：自我介绍
- [ ] `assets/images/hero.jpg`：放一张竖向照片，首页左侧占位图会自动替换
- [ ] 删除或改写 `content/posts/` 里的三篇示例文章
