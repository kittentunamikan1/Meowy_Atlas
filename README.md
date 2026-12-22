# Meow Atlas 3.0 · 架空世界图鉴

一个纯静态 GitHub Pages 网站。公开展示只读，任何访客均可在自己的浏览器创建本地副本。无需服务器、账号、API 密钥或构建步骤。网站本身不会提交仓库改动。

## 第一次部署（手机也可以）

1. 解压 `Meow-Atlas-GitHub.zip`。在 https://github.com/new 新建名为 `Meow-Atlas` 的 Public 仓库，不必另建 README。
2. 在空仓库选择 **uploading an existing file**（已有文件的仓库选 Add file → Upload files）。选择解压后的六个文件，直接放在仓库根目录，提交到 `main`。不要只上传 ZIP，也不要多套一个文件夹。手机上若找不到设置，试试浏览器的桌面版网站模式。
3. 仓库 **Settings → Pages → Build and deployment**，选 **Deploy from a branch → main → / (root) → Save**。等 Actions 中 Pages 的部署完成，打开 Settings → Pages 给出的地址。
4. 访问 `https://你的用户名.github.io/Meow-Atlas/` 查看公开页。收藏 `https://你的用户名.github.io/Meow-Atlas/#studio` 可直接进入本地创作。分享时用不带 `#studio` 的网址。修改仓库名时相应修改网址。

## 编辑、备份、迁移

- 点击「本地创作」。首次进入复制当前公开世界；再次进入读取上次在此站点、此浏览器保存的世界。页面上方显示「已保存到本机」后再关闭。不要同时在多个标签编辑。
- 「世界管理」中可以新建空白世界或 249 条记录的现实世界，复制当前或公开世界，切换、改名、修改标题/副标题/主题色/列名/每页条数。自己上传的旗帜被缩放为静态小图并保存在每条记录中。单条删除、删除全部可在下次修改或切换页面前撤销；删除整个世界不能撤销。
- 草稿仅保存在本地 IndexedDB，不自动跨设备同步。清除浏览器数据、无痕浏览、浏览器回收存储、换域名/仓库路径都可能导致读不到草稿。请经常点「世界管理 → 备份全部世界」，把 `Atlas-PRIVATE-日期.json` 放在安全的地方，**不要上传到公开仓库**。若保存失败，先备份再关闭。
- 换手机、换浏览器、从单文件版转到网站：先备份，再到新环境「本地创作 → 世界管理 → 导入 JSON 备份 / 旧版 HTML」。导入会追加世界，即使重名也不覆盖。旧版 1.0 / 2.0 要先在原浏览器中用「另存为 HTML」生成含修改的副本，不要选择没有修改的旧模板。CSV 仅供表格使用，不能恢复旗帜和置顶。
- 单独提供的 `Atlas-Studio.html` 可以离线创作，不是部署文件。离线版的「公开展示」为内置初始样本，不会自动加载同目录 JSON。有的手机预览器不支持脚本或存储，请在现代浏览器打开并导出备份。

## 每次发布只替换一个文件

1. 确认本地创作模式里选中了正确的世界。按「导出发布文件 → 下载 published.json」。这包含当前世界全部记录（无论筛选或翻页）、图片、置顶、外观，不包含其他世界。发布前检查隐私和图片授权。公开仓库的历史文件通常仍可访问。
2. 打开仓库 Code → Add file → Upload files，上传下载的 `published.json` 替换根目录同名文件，Commit changes 到 `main`。若浏览器命名为 `published (1).json`，上传前先改回原名。无需重新上传其他文件。也可在第一次部署前用此文件替换压缩包内的示例数据。
3. 等 Pages 部署完成，刷新公开网址检查结果。已存在的本机草稿不会被覆盖；如需取回新公开数据，在世界管理中选择「复制公开世界」。网址公开可访问，只有具备仓库写入权限的人才能发布变更。若上传文件超过 GitHub 网页的单文件限制，请使用 Git 客户端提交或缩小图片。

## 文件说明

- `index.html`：网页结构、内置现实世界模板、旗帜缩略图、地球插画。
- `style.css` / `app.js`：页面样式和编辑、存储与发布逻辑。
- `config.json`：全局品牌 `brand`、默认标题 `title`、副标题 `subtitle`、颜色 `theme`（六位十六进制）、五列标题 `columns` 和每页 `pageSize`（10 / 25 / 50）。发布文件自带的 `settings` 优先于这些默认设置，品牌除外。改名与外观可以直接在网页中设置，不必手写 JSON。
- `published.json`：公开世界。建议用页面导出。`rows` 每行依次为二字母、三字母、数字、中文名、英文名、区域；另可有旗帜代码或徽记、置顶标记 `pin`、内嵌图片。所有单元格均为字符串，允许重复。初始模板为 249 条记录。
- `README.md`：本说明。测试部署目录时请使用 HTTP 静态服务器，如 `python3 -m http.server 8000`，打开 `http://localhost:8000/`；直接用文件协议打开仅显示内置样本。

## 资料与授权

初始资料参考 [ISO 3166-1](https://www.iso.org/obp/ui/#search/code/)、[ISO 3166 Countries with Regional Codes](https://github.com/lukes/ISO-3166-Countries-with-Regional-Codes)、Unicode CLDR。旗帜缩略图来自 [flag-icons](https://github.com/lipis/flag-icons)，MIT 许可见 index.html 内注释；地球插画使用 Natural Earth 的公共领域陆地数据。自定义世界非官方标准。