# 发布与上架状态

## 当前状态

- ✅ 插件已构建，依赖完整，`npm test` 全部通过。
- ✅ 已安装到当前 DSH Desktop profile，并在运行中的客户端注册侧栏入口与主面板。
- ✅ 已生成发布物料：[`index.json`](index.json)、[`icon.svg`](icon.svg)，以及 npm tarball `dist/dsh-plugin-novel-studio-1.0.0.tgz`（可用 `npm pack` 重建）；已在干净临时项目中安装 tarball 并成功导入插件入口。
- ✅ 公开 GitHub 仓库已创建并推送源码、标签：<https://github.com/junixapp/dsh-plugin-novel-studio>。`main` 已推送到远端，`v1.0.0` 标签指向发布提交 `6a405fe`。
- ✅ 已完成 npm 网页登录，账号为 `junixapp`。
- ⛔ **尚未发布到公共 npm**。2026-12-30 分别以非交互方式和伪终端实际执行 `npm publish --access public --registry=https://registry.npmjs.org/`，npm 均返回 `E403`：发布需要已启用的 2FA，或使用启用了 Bypass 2FA 的 granular access token。只读查询 `npm profile get --json` 显示当前账号的 `"tfa": false`，即**账号尚未开启双重验证**，因此目前也不会出现 OTP 或浏览器授权提示。这是账号安全设置阻塞，不是包构建失败。npm 当前默认 registry 仍是镜像 `https://registry.npmmirror.com`，发布时必须显式指定公共 registry。
- ⏳ 尚未设置 GitHub 仓库的 `dsh-plugin` topic，也尚未配置自托管 DSH 索引源。npm 首次发布成功后，才可考虑用索引或社区目录分发。

DSH 本身不运营统一的官方插件市场；DSH 的“插件市场”是通过索引源（format 1 的 JSON 文件）或社区目录实现的。上架社区目录通常需要一个带 `dsh-plugin` topic 的公开 GitHub 仓库，npm 包是可选的“一键安装”来源。

## 完成 npm 发布的两种方式

以下任选其一。安全设置只能由账号所有者本人在 npm 网站完成；不要把密码、OTP 或 token 发到聊天中。

### 方式 A：开启 2FA 后再发布（推荐）

在 npm 账号的 Security 设置中开启 two-factor authentication，可使用通行密钥、安全密钥或身份验证器。开启后在本机终端执行：

```sh
npm publish --access public --registry=https://registry.npmjs.org/
```

按 npm 的提示完成浏览器验证或输入当前 OTP。发布成功后执行 `npm view dsh-plugin-novel-studio version --registry=https://registry.npmjs.org/`，预期输出 `1.0.0`。

### 方式 B：配置带 Bypass 2FA 的 granular access token

在 npm 网站的 Access Tokens 中创建 granular access token，授予发布权限并启用 **Bypass 2FA**，然后在本机保存到 npm 配置。该 token 相当于发布凭据，应只保存在本机并妥善保管；若界面无法选择尚未发布的包，可使用“All packages”范围或改用方式 A。之后执行：

```sh
npm publish --access public --registry=https://registry.npmjs.org/
```

预期发布的包名是 `dsh-plugin-novel-studio@1.0.0`。凭据准备好之前可执行 `npm pack --dry-run` 和 `npm test` 验证发布物料。

## 源码仓库与社区收录

仓库已公开并推送。若要让 DSH Plugin Hub（dsh-plugin.org）等社区目录自动收录，还应在仓库设置中添加 topic `dsh-plugin`，并确认 README 中的安装命令与实际包名一致。仓库根目录已包含插件源码、`package.json` 与 README。

## 可选的 DSH 索引托管

将 `market/index.json` 与 `market/icon.svg` 一起放到静态 HTTPS 主机上，路径保持同一目录。把索引中 `publishTimestamp` 更新为实际发布时间。用户随后在 DSH 中开启实验性“自定义插件索引”（Custom plugin indexes / Custom plugin markets）bundle，进入 **插件 → 发现 → 添加索引源**，输入托管后的 `index.json` URL，即可搜索并安装。

> `index.json` 里的版本目前以 npm 为来源。在 `npm publish` 成功之前，安装该索引会失败；本地开发版请继续使用工作区目录安装。

## 已完成的本地发布等价物

当前 profile 的插件管理记录已经包含 `dsh-plugin-novel-studio@1.0.0`，插件行 `include:novel-studio` 已启用，Host 路由 `/api/novel-studio`（需所有者认证）和 `novel_studio` 工具可用。这不等于公共市场上架。
