# FEIFAN LIFE

非凡的个人网站，包含产品中心、博客、个人介绍和业务合作。所有页面可独立打开，浏览端无需后台服务。内容和图片随站点一起构建，浏览文章、查看产品无需连接第三方服务。

## 本地使用

使用 Node.js 20 或更新版本。构建与链接检查只用 Node 内置模块。

```sh
npm test
npm run preview
```

预览使用 Python 3，仅监听本机。浏览器打开 http://127.0.0.1:5173/ 。也可直接打开生成的 `docs/index.html`。本地文件模式下跨页面记忆外观取决于浏览器对文件存储的支持。

## 修改内容

| 文件 | 用途 |
| --- | --- |
| `content/site.json` | 品牌、公开网址、GitHub 账号、个人介绍、插件自述和联系方式。email、wechat 分别控制邮箱和微信，留空则隐藏对应项 |
| `content/software.json` | 软件介绍、截图、版本、使用说明和下载链接。版本按由新到旧排列，下载地址和源码地址确认公开后单独填写。pending 为 true 且未提供下载地址时显示待上线 |
| `content/plugins.json` | 每项对应一个 GitHub 仓库，en 必须与仓库名一致。why 和 desc 分别说明为什么做、它是什么 |
| `content/services.json` | 业务卡片、详情抽屉和独立页共用一份资料，按服务对象、过程和预期结果填写 |
| `content/posts.json` | 文章按展示顺序排列。id 对应页面地址，body 各段可使用 p、h2 和 quote，related 填软件或插件编号。category 使用 AI、IP 或思考。wechatUrl 仅接受 https://mp.weixin.qq.com/ 下的原文链接，空值不展示 |
| `src/assets/` | 只放可公开的图片。软件截图文件名使用 shot-软件编号-截图编号.jpg |
| `build.js` | 页面模板、导航、站点地图和文件清单 |
| `src/site.css`、`src/site.js` | 配色、排版、抽屉、主题、筛选和大图交互 |

修改后重新运行 `npm test`。构建会重建 docs，请将原稿保存在 content 和 src 中。首页展示前三篇文章，全部文章在博客页。保留旧文章和产品编号能让已分享的链接继续工作。

## 回归检查

`npm test` 检查页面标题、站点地图、可达性、图片、链接、锚点与卡片详情模板。如需运行交互检查，在安装 Google Chrome 并可载入 Playwright 的环境下保持预览服务运行，另开终端运行 `node browser-test.cjs`。该检查使用独立浏览器上下文，截图放在 qa 目录。

## GitHub Pages

默认目标是 feifandiv.github.io。更换正式域名或仓库路径时，先在 site.json 的 url 中填写以斜杠结尾的网址，再重新构建。仓库启用 GitHub Actions 作为 Pages 来源后，main 分支的推送或手动运行将触发构建。构建检查通过后，工作流只上传 docs 作为网站。若仓库公开，提交历史和源码同样公开。不要将私人草稿、账号凭据或本机工作区加入仓库。
