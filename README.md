# Maggie 的广州圣诞贺卡

**[打开圣诞贺卡 · HTTPS 分享入口](https://zrrrr1.github.io/maggie-christmas-tree/gift/)**

广州塔、珠江倒影和三组错峰绽放的烟花组成城市夜景。绿色粒子圣诞树保留盘旋上升的开场光束、白色灯带、飘雪和树顶星光。页面支持手机横竖屏、触摸和摄像头手势。

[基础自适应树景](https://zrrrr1.github.io/maggie-christmas-tree/) · [基础手机版](https://zrrrr1.github.io/maggie-christmas-tree/mobile.html)

## 打开贺卡

点「打开你的贺卡」，再点广州塔纸雕封面。翻开时随机显示一张，可以用底部按钮切换。每张卡都有自己的配乐，卡片左上角可暂停或重新播放。

| 贺卡 | 插画与文案 | 配乐 |
| --- | --- | --- |
| 花田双伞 | 原版花田水彩。圣诞节快乐，新的一天接着磕飞雪吧~ | 许飞《后会友期》，从约 3:02 的起唱进入，剪去集体人声，保留结尾独唱 |
| 珠江初雪 | B「并肩看雪」。世间安得两全法，不负少年不负卿 | 许飞《我想这样和你一起生活》，2B（2:48.4–3:11.4） |
| 星光合唱 | D「湖畔星光」。欣赏她 仰望她 赞美她 | 厉娜《那是一瞬间的喜欢》，3A（0:45.7–1:07.7） |

主画面与内页收件人使用 Dancing Script，署名 VELA 使用 Cormorant Garamond 斜体。

## 触摸和摄像头

左右拖动或滑动可旋转圣诞树。页面也提供散开、聚拢、点亮星光和重播开场的按钮。触摸后会暂缓约 2 秒的手势识别。

手机请用系统浏览器打开 HTTPS 链接并允许摄像头。新版先完成授权、读取首帧并启动识别，再铺满浏览器窗口、重播开场。授权失败时会保留当前页面并显示提示。从聊天附件打开的 `content://` 页面可能无法获得相机权限。

| 手势 | 效果 |
| --- | --- |
| 张开手掌 | 粒子散开 |
| 握拳 | 聚回圣诞树 |
| 竖起食指，保持约 0.3 秒 | 点亮树顶星光 |
| 比 V，保持约 0.6 秒 | 重播开场，收回手势后可再次触发 |
| 移动手掌 | 旋转和轻推粒子 |

摄像头画面隐藏，视频只在设备上进行手部识别。页面不请求麦克风，也不录制或上传画面。关闭摄像头或离开页面会停止视频流。手势识别模型和 WASM 仅在开启摄像头时加载。

## 本地构建

使用 Node.js 18 或更新版本，无需安装 npm 依赖。

```sh
npm test
npm run build
npm start
```

打开 [本地贺卡](http://127.0.0.1:4173/dist/gift/)。构建结果在 `dist/`，含完整贺卡 `gift/` 和两种基础树景入口。

- `gift/index.html` 存放贺卡正文和图片入口，`gift/app.js` 管理互动和配乐。
- `gift/music/` 存放三个贺卡音频片段，`gift/style.css` 管理排版和字体。
- `scripts/build.cjs` 把入口、字体、音频和手势识别资源汇总到 `dist/`。
- `original/green-tree-v1.html` 保留早期绿色树景。

推送 `main` 会触发 GitHub Actions 构建，并在仓库具备 Pages 发布权限时部署。私有仓库的 GitHub Pages 需要支持该功能的套餐。将源码仓库设为私有与限制网页访问是两项独立设置。

## 来源

MediaPipe Tasks Vision 0.10.14 使用 Apache License 2.0。字体使用 SIL Open Font License。许可证见 `THIRD_PARTY.txt`、`gift/fonts/` 和相应资源目录。旧版源码与背景音乐来源于 [Luna1188/Merry-Chrismas-trees.](https://github.com/Luna1188/Merry-Chrismas-trees.)。仓库内的 Three.js 0.180.0 使用 MIT 许可证。
