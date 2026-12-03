---
title: 把这个博客部署到 aisi.seesea.site 的完整记录
date: 2026-11-28
tags: 部署, GitHub Pages
summary: 建仓库、开 Pages、配 DNS、开 HTTPS，以及容易踩的几个坑。
---

这篇记录整个上线过程，日后排查问题时可以直接对照。

## 仓库与 Pages

仓库名必须是 `1phoenx.github.io`，并且设为 Public。推送到 `main` 分支后，工作流 `.github/workflows/deploy.yml` 会把 `dist/` 发布到 Pages。

第一次需要在仓库的 **Settings → Pages → Build and deployment** 里把 Source 选成 **GitHub Actions**，否则不会有任何东西被发布。

## DNS 解析

在 `seesea.site` 的 DNS 管理处添加一条记录：

| 类型 | 主机记录 | 记录值 |
| --- | --- | --- |
| CNAME | `aisi` | `1phoenx.github.io` |

然后在 **Settings → Pages → Custom domain** 填入 `aisi.seesea.site`，等 DNS check 通过后勾选 **Enforce HTTPS**。证书由 GitHub 自动签发和续期，不需要自己管。

## 容易踩的坑

> 如果域名托管在 Cloudflare，CNAME 记录要设为「仅 DNS」（灰色云朵）。开着橙色代理时，GitHub 的域名验证和证书签发可能一直卡在 pending。

另外两点：CNAME 记录只能加在一级子域名上，裸域名 `seesea.site` 需要 A 记录；Pages 的发布通常需要一两分钟，推送后不要急着刷新，先看 Actions 是否变绿。

## 日常更新

之后每次写作只需要三件事：新建 md、本地 `npm run build` 看效果、`git push`。剩下的交给 Actions。
