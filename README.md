# Maggie 的绿色粒子圣诞树

翠绿色 Three.js 粒子树，带红粉爱心、暖金色 Maggie 名字、金色光环、飘雪、许愿光球和背景音乐。名字使用 Cormorant Garamond Italic，没有黑色底板或压暗遮罩。

- 在线预览：https://Zrrrr1.github.io/maggie-christmas-tree/
- 仓库：https://github.com/Zrrrr1/maggie-christmas-tree

## 拉取与本地运行

先安装 Git 和 Node.js 18 或更新版本，无需安装 npm 依赖：

```sh
git clone https://github.com/Zrrrr1/maggie-christmas-tree.git
cd maggie-christmas-tree
npm start
```

打开 http://127.0.0.1:4173 。修改文件后刷新网页即可，终端按 Ctrl+C 停止。拖动旋转，滚轮缩放；底部发送愿望；音乐在用户交互后播放，可调音量及静音。

## 修改名字与树形

通常只需要编辑 `tree-config.js` 中的对应字段：

```js
heart: {
  name: 'Maggie',       // 心形中的英文名字
  nameColor: '#fff2ce', // 名字颜色
  nameWidth: 1.85,     // 名字大小
  // 其余字段保留
}
```

`colors.warmPink`、`softPink`、`palePink` 延续原版参数名，目前值为翠绿、浅绿、近白绿。`tree.count` 是粒子数，`tree.height` / `radius` 控制树形，`bloom` 控制发光。英文字体完整本地加载，可直接更换英文名字；中文名字需要另换支持中文的字体。

| 文件 | 用途 |
| --- | --- |
| `tree-config.js` | 名字、颜色、树形、粒子数、相机和发光参数 |
| `heart-name.js` | 透明名字纹理与字体绘制 |
| `index.html` | 页面布局、Three.js 粒子与交互 |
| `fonts.css` / `fonts/` | 本地字体及许可证 |
| `bgm.mp3` | 原版背景音乐 |
| `original/index.html` | 原作者源码备份 |
| `prepare.cjs` | 从原版重新生成绿色页面，覆盖 index.html，保留现有 tree-config.js |
| `.github/workflows/pages.yml` | 推送 main 后自动发布 GitHub Pages |

直接修改 `index.html` 即可调整布局。只有需要从原版重新生成时才运行 `npm run prepare-page`；请先将自己的页面改动同步到 `prepare.cjs`，避免被覆盖。

## 获取更新与保存修改

开始修改前，在仓库目录运行：

```sh
git pull --ff-only
```

修改完成后保存并推送（需要登录有写入权限的 GitHub 账号）：

```sh
git add .
git commit -m "Update Christmas tree"
git push origin main
```

推送后 GitHub Actions 自动构建和发布。可在仓库的 Actions 页面查看结果，成功后在线网址自动更新。遇到拉取冲突时，先提交本地修改再处理合并，不要强制覆盖。

## 其他静态托管

```sh
npm run build
```

将生成的 `dist/` 目录内容上传到 Netlify Drop、OSS 或其他静态托管即可，无需 Node.js 后端。

基础树、字体和音乐从本站加载。摄像头只在点击 Enable Camera 后请求权限；手势识别仍需联网加载 MediaPipe 和 Google 模型，国内可能无法加载。GitHub Pages 的国内访问体验取决于具体网络。

## 来源与权利说明

本项目基于 [Luna1188/Merry-Chrismas-trees.](https://github.com/Luna1188/Merry-Chrismas-trees.) 的页面和音乐修改，保留原作者来源。原仓库未提供独立开源许可证，本仓库不对原作及其音乐另行授予许可证，相关权利归各自权利人。

Three.js 0.180.0 使用 MIT 许可证，见 `vendor/three/LICENSE`。Space Mono 和 Cormorant Garamond 来源为 Google Fonts，许可证随字体保存在 `fonts/` 中。
