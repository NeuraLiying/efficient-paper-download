# arXiv 论文下载与命名

[英文版](README.md) · [下载 ZIP](https://github.com/NeuraLiying/efficient-paper-download/archive/refs/heads/main.zip) · [打开示例论文](https://arxiv.org/abs/2612.26994v2)

点击 Chrome 工具栏里的插件图标，按**第一单位、研究关键词和末位作者**为 arXiv 论文命名，并保存到指定文件夹。无需注册账号或配置 API 密钥。

![点击插件图标后，2612.26994v2.pdf 会以 nus-scaling-diffusion-rl-yang-you.pdf 的名称存到 Papers 文件夹，Chrome 常规下载位置保持不变。](docs/workflow.zh-CN.svg)

如果你只记得“那篇新加坡国立大学的扩散模型强化学习论文，尾作是 Yang You”，在文件夹里搜 `nus`、`diffusion-rl` 或 `yang-you` 都能找到它。

## 安装和试用

1. [下载仓库 ZIP](https://github.com/NeuraLiying/efficient-paper-download/archive/refs/heads/main.zip)，解压到准备长期保留的位置。
2. 在电脑端 Chrome 地址栏输入 `chrome://extensions`，开启「开发者模式」。
3. 点击「加载已解压的扩展程序」，选中仓库里直接包含 `manifest.json` 的 **[ArxivNames](ArxivNames/)** 文件夹。无需编译。
4. 在扩展程序菜单里固定「arXiv 论文命名」。打开 arXiv 的[摘要页](https://arxiv.org/abs/2612.26994v2)、[HTML 正文](https://arxiv.org/html/2612.26994v2)或 [PDF](https://arxiv.org/pdf/2612.26994v2)，点击绿色图标下载。首次使用时，论文会保存到 Chrome 默认下载目录。

## 单独存放论文

右键插件图标，打开「选项」，开启「使用论文专用文件夹」。选择已有的论文文件夹并允许读写，文件夹可以位于默认下载目录之外。

| 操作 | 保存位置 |
| --- | --- |
| 专用文件夹开启，点击插件图标 | 直接写入所选文件夹。成功后图标显示 ✓ |
| 专用文件夹关闭，点击插件图标 | 恢复 Chrome 默认下载位置，下次开启时仍记得上次选择 |
| 点击 Chrome 自带下载按钮 | 位置沿用浏览器设置。符合条件的 arXiv PDF 也会收到文件名建议 |

遇到同名文件会追加序号。图标显示 **!** 时，请检查目录权限和网络，必要时重新授权。插件下载 arXiv 原始 PDF，如需保留批注，请使用 PDF 查看器的保存功能。

<details>
<summary>查看设置界面与文件名预览</summary>

<img src="docs/settings.png" width="680" alt="插件选项页，包含专用文件夹开关、三种命名方式、附加编号选项和文件名预览">

</details>

## 命名方式

- **第一单位 · 关键词 · 尾作**（默认）尝试识别排在首位的机构，从标题和摘要提取简短主题，最后保留 arXiv 署名列表里末位作者的姓名。
- **精简标题**优先保留项目名和关键词。
- **完整标题**按原顺序保留标题用词，过长时截短。
- 三种模式都可以勾选**在末尾附上 arXiv 编号**。原链接含版本号时一并保留，例如 `nus-scaling-diffusion-rl-yang-you-2612.26994v2.pdf`。

当前规则更适合英文机器学习论文。特殊排版、陌生机构和团体署名可能导致遗漏或误判。尾作只按署名顺序确定，不推断通讯作者或导师。无法获取标题时会保留论文编号或浏览器提供的文件名。

## 权限和隐私

- **arXiv 网站权限**用于获取论文元数据、HTML 署名和原始 PDF。命名在本机完成，无统计跟踪，不上传论文，也不调用第三方 AI。
- **downloads** 让插件接收浏览器下载事件。插件仅对符合条件的 arXiv PDF 提供命名建议。
- **storage** 保存本机命名偏好。专用目录授权记录和开关保存在本机 IndexedDB 中。「忘记文件夹」只清除插件中的记录，保留原文件。
- **offscreen** 允许插件在专用文件夹模式下使用内置 PDF.js 读取首页署名。文件超过 64 MB、首页无法识别或走 Chrome 常规下载时，会尝试读取 arXiv HTML 署名。

## 开发与反馈

修改 `ArxivNames/` 中的代码后，在 `chrome://extensions` 点击「重新加载」。使用 Node.js 22 或更新版本，在仓库根目录运行离线测试。

```sh
node --test tests/*.test.mjs
```

反馈命名问题时，请附上公开的 arXiv 链接、实际文件名和期望文件名，无需提供个人目录路径。

插件内含 [Mozilla PDF.js](https://github.com/mozilla/pdf.js) 6.5.438，使用 [Apache 2.0 许可证](ArxivNames/vendor/PDFjs-LICENSE.txt)。
