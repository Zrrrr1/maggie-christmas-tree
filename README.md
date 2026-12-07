# Maggie 的绿色粒子圣诞树

翠绿色粒子圣诞树，白色螺旋灯带、金银挂饰、星芒、极光、飘雪和烟花。
`TO:Maggie` 使用 Dancing Script；手机竖屏时祝福文字移到树下。
开场光束从底部盘旋上升，逐层点亮树体，最后汇入树顶星光。

- 电脑及自适应入口：https://Zrrrr1.github.io/maggie-christmas-tree/
- 手机版 HTML：https://Zrrrr1.github.io/maggie-christmas-tree/mobile.html
- 仓库：https://github.com/Zrrrr1/maggie-christmas-tree

## 电脑和手机操作

可点按页面中的散开、聚拢、点亮和重播按钮，左右拖动或滑动旋转。
手机展示模式底部保留触摸按钮，顶部可重播、退出展示和关闭摄像头。
触摸操作期间，摄像头识别暂缓约 2 秒，然后恢复。

点击“开启摄像头”后进入全屏，摄像头连接成功后重新播放开场。
画面始终隐藏；只在本机识别，不录制、不上传，不请求麦克风。
每次关闭后重新开启，都会再次播放开场。

| 手势 | 效果 |
| --- | --- |
| 张开手掌 | 粒子散开 |
| 握拳 | 重新聚成圣诞树 |
| 食指伸直，其余手指收拢，保持约 0.3 秒 | 点亮树顶星光 |
| 食指、中指伸直呈 V，保持约 0.6 秒 | 重播开场 |
| 左右、上下移动手掌 | 旋转、轻推粒子 |

持续保持 V 只触发一次，收回后可再次触发。开场期间暂缓普通粒子指令，结束后恢复互动。
重播保持摄像头运行；关闭摄像头或离开页面后停止视频流。
电脑可按 Esc 退出全屏，手机使用右上角“退出全屏”。

手机可用 Safari 或 Chrome 打开在线 HTML 页面。
摄像头需要 HTTPS 和浏览器授权；不能对普通元素启用原生全屏时，页面会铺满当前窗口。
识别资源仅在开启摄像头时加载。首次加载需要下载本站托管的模型和 WASM，连接较慢时可先使用触摸操作。
手势识别面向单手，建议光线充足、整只手入镜。

## 本地运行与验证

安装 Node.js 18 或更新版本，无需安装 npm 依赖：

```sh
git clone https://github.com/Zrrrr1/maggie-christmas-tree.git
cd maggie-christmas-tree
npm start
```

打开 http://127.0.0.1:4173 ，手机版入口为 http://127.0.0.1:4173/mobile.html 。
手机访问电脑的普通 HTTP 局域网地址通常不能启用摄像头；请用上方 GitHub Pages HTTPS 地址测试。

```sh
npm test
npm run build
```

测试覆盖手势区分、食指保持、V 手势防重复、开场路径、全屏与取消操作。
构建生成 `dist/`，包含电脑入口、`mobile.html` 和全部关联文件，可部署到静态 HTTPS 托管服务。
GitHub Actions 在推送 `main` 后运行测试、构建并发布 GitHub Pages。

## 修改内容

| 文件 | 用途 |
| --- | --- |
| `christmas-config.js` | 祝福文字、移动端粒子比例、像素比例与识别频率 |
| `index.html` / `style.css` | 页面与自适应布局 |
| `mobile.html` | 由电脑入口生成的手机版 HTML，共用脚本和字体 |
| `scripts/build-mobile.cjs` | 生成手机版入口，`npm run build:mobile` 可单独执行 |
| `app.js` | 摄像头、触摸交互、开场重播和资源加载 |
| `render.js` / `intro.js` | WebGL 粒子树与光束动画 |
| `gestures.js` | 手势分类、保持时间和重播防重复 |
| `presentation.js` | 原生全屏与铺满窗口的兼容处理 |
| `vendor/mediapipe/` | 固定版本的运行库、WASM、手部模型 |
| `fonts/` | 本地字体和许可证 |

编辑 `index.html` 后请重新构建以同步 `mobile.html`。
旧版绿色页面保存在 `original/green-tree-v1.html`，旧版配置 `tree-config.js` 与旧版资源一并保留。

## 来源

MediaPipe Tasks Vision 0.10.14 使用 Apache License 2.0，字体使用 SIL Open Font License，详见 `THIRD_PARTY.txt` 和随附许可证。
旧版源码与音乐基于 [Luna1188/Merry-Chrismas-trees.](https://github.com/Luna1188/Merry-Chrismas-trees.)，保留原作者来源和既有权利说明；相关权利归各自权利人。
仓库中保留的 Three.js 0.180.0 使用 MIT 许可证，见 `vendor/three/LICENSE`。
