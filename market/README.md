# 发布与上架状态

## 当前状态

- ✅ 插件已构建，依赖完整，`npm test` 全部通过。
- ✅ 已安装到当前 DSH Desktop profile，并在运行中的客户端注册侧栏入口与主面板。
- ✅ 已生成发布物料：[`index.json`](index.json)、[`icon.svg`](icon.svg)，以及 npm tarball `dist/dsh-plugin-novel-studio-1.1.0.tgz`（可用 `npm pack` 重建）。
- ✅ 公开 GitHub 仓库已创建并推送源码、标签：<https://github.com/junixapp/dsh-plugin-novel-studio>。`v1.1.0` 标签指向发布提交 `e318d8e`；`main` 还包含之后的发布状态文档提交。
- ✅ **已发布到公共 npm**：<https://www.npmjs.com/package/dsh-plugin-novel-studio>。当前 `dist-tags.latest` 为 `1.1.0`，发布日期为 2026-12-31T02:57:58Z（北京时间 10:57）。
- ✅ 已从公共 registry 下载发布 tarball，并核对 SHA-1 与本地发布包一致（`5c7d9313940cec71679bc29128c007ef69b9a2fe`）。SHA-256 为 `b7253d971bbae5e0fd52aca0f493097c17fa9d9a4bca8a5b4d227fded6a75013`。
- ✅ 已在干净临时目录中通过公共 npm 安装 `dsh-plugin-novel-studio@1.1.0`，确认安装版本、仓库地址与导出入口正确，并成功导入插件入口。
- ℹ️ npm 上还保留首次发布生成的 `0.0.0-stage` 占位版本。当前 `latest` 指向 `1.1.0`，按包名安装会得到真实的 `1.1.0`；这个占位版本不是可用的插件版本。
- ⏳ GitHub 仓库的 `dsh-plugin` topic 尚未设置，也未配置自托管 DSH 索引源。本次只完成了 npm 发布，未提交社区目录收录。

DSH 本身不运营统一的官方插件市场；DSH 的“插件市场”是通过索引源（format 1 的 JSON 文件）或社区目录实现的。上架社区目录通常需要一个带 `dsh-plugin` topic 的公开 GitHub 仓库，npm 包是可选的“一键安装”来源。

## 发布凭据与安全

1.0.0 的发布使用临时 npm 配置中的 granular access token，临时配置在命令结束后删除，没有写入项目或提交到仓库。1.1.0 的发布使用本机 npm 配置中的发布凭据，凭据不在仓库内。

npm 当前要求首次及后续发布满足以下任一条件：

- 账号已启用 2FA；
- 使用启用 **Bypass 2FA** 的 granular access token。

1.0.0 发布时使用过的旧 token 曾出现在会话聊天记录中，**请确认已在 npm 的 Access Tokens 页面撤销它**。当前发布凭据应限制到必要范围并设置有效期。不要把密码、OTP 或 token 提交到仓库或发送到聊天中。npm 默认 registry 是镜像 `https://registry.npmmirror.com`，发布时必须显式指定公共 registry。

## 后续发布

先更新版本号，再执行测试和发布：

```sh
npm test
npm publish --access public --registry=https://registry.npmjs.org/
npm view dsh-plugin-novel-studio version --registry=https://registry.npmjs.org/
```

`1.1.0` 已发布，下一次发布必须使用新的版本号。发布后以公共 registry 的产物为准：确认 `dist-tags.latest` 是目标版本，并且 `dist.tarball` 能下载和在干净目录中安装。

## 可选的 DSH 索引托管

本次选择的是 npm 分发，不需要托管索引。若之后仍希望让用户通过自定义索引发现本插件，可将 [`index.json`](index.json) 与 [`icon.svg`](icon.svg) 一起放到同一个 HTTPS 静态目录，并保持文件在同一目录。

用户随后在 DSH 中开启实验性“自定义插件索引”（Custom plugin indexes / Custom plugin markets）bundle，进入 **插件 → 发现 → 添加索引源**，输入托管后的 `index.json` URL 即可搜索和安装。

> 索引中的 `1.1.0` 已指向公共 npm，能够正常安装。每次发布新版本时，应同步更新索引中的版本与 `publishTimestamp`。
