# 华境 S · 涂装研究室

[在线预览](https://deeps-touch.github.io/car-livery-viewer/)　[高清图与短片](https://deeps-touch.github.io/car-livery-viewer/#gallery)　[同角度评审](https://deeps-touch.github.io/car-livery-viewer/#review)

本仓库只包含网页所需的代码与发布资产。Blender 工程、设计原稿、可复用脚本、分轨和原始渲染帧随本地项目交付。模型由实拍参考重建，原厂漆色为近似色。所有涂装供设计预览，不能直接下料。

## 在本机运行

使用 Node.js 24，打开项目目录运行：

```sh
npm install
npm run dev
```

开发服务器会显示本机地址。要严格按锁文件恢复，可用 npm ci 代替 npm install。测试和生产构建分别运行：

```sh
npm test
npm run build
npm run preview
```

Vite 设为相对路径，dist 可发布到仓库名子目录。使用 HTTP 服务器访问，避免浏览器阻止通过 file 协议读取 GLB 与 HDR。完整归档还提供 Windows x64 本地启动器。

## 目录和职责

| 文件 | 用途 |
| --- | --- |
| src/App.tsx、style.css | 预览、画廊、车控面板、截图、全屏与触屏布局 |
| src/config/assets.ts | 资源入口、车漆对象筛选、车色和各排机位 |
| src/config/liveries.json | 可交互的整车 UV 图。id、name、baseColor、map、metalness、roughness |
| src/config/stills.json | 四款角色车贴的静帧评审，不接入试驾 |
| src/config/scenes.ts、world.ts | HDR、曝光、灯光、几何建筑、路面法线、水面、桥梁与环道 |
| src/engine.ts、systems.ts | GLTFLoader、Meshopt、清漆、动态反射、玻璃、遮阳帘、灯光与开合动画 |
| src/drive.ts、suspension.ts、route.ts | 车辆运动、悬架、场地边界、轨迹和小地图 |
| src/CarControls.tsx、cockpit.ts、panelPick.ts | 车控、屏幕、车内和两侧后视画面、双击开关门盖 |
| src/bookmark.ts | 仅把内置的方案、场景、预设视角、车灯与门窗状态编码进链接 |
| src/Compare.tsx | 固定视角、并排放大、轮次筛选、评分与 JSON 导入导出 |
| src/config/gallery.json | 静态图清单、缩略图与分组 |
| public/models | car.glb 为桌面模型，car-mobile.glb 用于小屏或贴图尺寸受限的设备 |
| public/textures | livery 为原尺寸网页贴图，mobile 为低分辨率，另附 UV_Outline.svg 和场景贴图 |
| public/hdr、proofs、thumbs、renders、film | 光照、逐角度校样、缩略图、成图与影片 |
| tests | 模型解码、UV、运动学、悬架、实测开合幅度、点选与资源完整性 |
| .github/workflows/deploy.yml | 构建并发布 dist |

## 操作

- 鼠标左键环绕，滚轮缩放，右键平移。双击门板、窗玻璃、机盖或尾门开关对应部件。车控可逐一开合、全开或复位。
- 点击车控里的座舱切换六个座位。拖动环顾，按住鼠标右键放大。中控可在主页、环道与短片间切换。遮阳帘可以从天窗视角确认。
- 试驾时 W 前进，S 减速及倒车，A / D 转向，空格刹车，C 在跟车和主驾间切换，R 复位。熄火或门盖未关闭时会限制行驶。移动端有触控按键。
- 滑杆面板内可调亮度、光照方向、前轮转角和后窗贴花，选择局部机位，开启反射条纹，并复制配置链接。自选方图留在本机。链接保存的是预设机位，手动拖动的精确角度请用 PNG 保存。
- 评审数据在当前域名的浏览器本地存储中，换电脑前请导出。四款静态角色车贴可与其他款式进行定角度比较。
- VR 需要 WebXR、支持沉浸会话的浏览器和 HTTPS 或 localhost。没有对应设备时仍能使用平面预览。进入前可先选座位。左右握键前后切换六个座位和两个车外机位，指向门盖扣扳机操作，空白处扣扳机切换到下一处。每次切换以当前头部位置为基准。建议在静止、安全的空间内使用。设备端体验尚待实机验证。

## 扩展

1. 从设置下载 UV 轮廓，在 4096 × 4096 画布试贴。保留原图方向、背面字形和透明度策略。车漆用 sRGB，glTF 贴图 flipY 为 false，清漆由材质层单独控制。
2. 把同名 WebP 分别放入 public/textures/livery 和 mobile。复制一条配置并换用唯一 id、名称和贴图路径。纯色方案可将 map 置空。补入左右、前后斜、机盖、尾门、后三角窗这七张校样和缩略图，再执行 npm test。
3. 新增场景时在 public/hdr 放同名的 .hdr 和 .webp，在 scenes.ts 指定环境、主光与曝光。需要几何场景时同步扩展 world.ts。新画廊图放在 public/renders 并登记 gallery.json。
4. 当前使用 Meshopt 压缩，模型保留独立铰点。若改 Draco，先在 GLTFLoader 绑定并部署匹配的解码器。若改 KTX2，先接入 KTX2Loader、部署转码器并检测设备支持。不可只改文件后缀。
5. 若使用独立静态资源域，在构建环境设置 VITE_ASSET_BASE 为以 HTTPS 开头、内容与 public 同结构的目录。资源服务器须允许跨域读取，并检查截图和中控视频。更新已有资产时同时修改 assets.ts 的版本参数。

## GitHub Pages 发布

在仓库 Settings → Pages → Build and deployment 选 GitHub Actions。推送 main 或在 Actions 手动运行 Publish studio。工作流执行 npm ci 与 npm run build，configure-pages 初始化后，upload-pages-artifact 上传 dist，deploy-pages 发布。权限由工作流配置，使用平台提供的临时身份。无需将个人令牌写进源码、远端地址、配置文件或构建变量。

## 验收

- [ ] npm test 与 npm run build 正常，Pages 工作流成功。
- [ ] 电脑和手机分别加载清漆版模型，绕车检查灯带、机盖和轮拱。切换涂装后反光跟随视角。
- [ ] 白棚、海滩、落日、外滩、霓虹、月夜和雾夜可切换。对比近光、远光、双闪和阅读灯。
- [ ] 逐一操作四门、四窗、前后盖、遮阳帘，复位后试驾。检查切座、镜面、制动和方向。
- [ ] 导出截图、打开静态原图、播放短片、导出和重新导入评审。检查断网、缺模型和小屏提示。
- [ ] 部署后核对在线首页引用的 JS 和在线模型与当前构建一致，避免缓存与铰点版本不符。

实车素材、角色图像和第三方环境资源的权利归相关作者或权利人所有。本项目没有提供角色商业使用许可。
