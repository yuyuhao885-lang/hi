# 海岸一刻

一个可以离线使用的中文番茄钟。选一段时间，专心做一件事。

![海岸一刻桌面预览](preview.png)

## 使用方法

下载并解压项目，用浏览器打开 `index.html` 即可。无需安装依赖或启动服务器。

1. 选择「专注」计时 25 分钟，或选择 5 分钟的短休息、15 分钟的长休息。
2. 点击中间的按钮开始、暂停或继续。左侧按钮控制提示音，右侧按钮重置计时。切换模式会重置当前倒计时。
3. 每完成一次专注，右上角的轮数加一。休息时间不计入统计。
4. 点击右上角的波浪图标，可同时暂停或继续海浪、海鸥、树梢和倒影。支持全屏的浏览器还会显示全屏按钮。
5. 点击右上角带双向箭头的人像图标，拖动滑杆或使用方向键调整人物大小（0% 至 175%）。选择「隐藏人物」可切换到纯海景，「恢复默认」会回到 100%。浏览器会在本机记住比例。
6. 点击左下角的「海岸声」播放或暂停海浪、海风和远处的海鸥声。滑杆调节基础音量，初始值为 25%。专注计时运行时，音量会逐渐降到设定值的 72%，暂停或结束后恢复。音量保存在本机，每次打开页面都需要手动开启环境声。

环境声和计时提示音分别控制。想只听海浪，可以关掉计时器左边的提示音。想只听声音、保持画面静止，可以关闭右上角的海景动效。

计时期间请保持页面打开。刷新或关闭页面会结束当前计时。浏览器限制后台活动时，提示音可能延后。

## 数据与实现

本地音轨 `coast.mp3` 由 Sound 生成的海岸环境声和远处的海鸥声混合而成，经过音量压缩、滤波和首尾交叉淡化，循环时长约 55 秒。每轮环境声对应三轮海浪画面。音画是独立素材，开启环境声或恢复播放时会按循环进度对齐。

页面使用原生 HTML、CSS、Canvas 和 JavaScript，运行时不加载外部资源。开启系统的“减少动态效果”后，海景动效默认关闭。切换到后台时，页面会暂停视频和画面绘制，计时和已开启的环境声可继续运行。

海浪画面来自 Mixkit 的 [Waves of the sea arriving at a beach](https://mixkit.co/free-stock-video/waves-of-the-sea-arriving-at-a-beach-44482/)，适用 [Mixkit Stock Video Free License](https://mixkit.co/license/#videoFree)。制作时保留了实拍的涌浪和退水，并模拟远海风浪和阳光反射，统一整片水面的透视和色彩。`surf.mp4` 为无声视频，分辨率 1600 × 500，每秒 30 帧，共 550 帧。`surf-poster.jpg` 用作加载时的首帧。

- `sea.js` 按横竖屏构图对齐海平线、船底和礁石边缘，绘制随波动变化的倒影。
- `pines.js` 将阵风沿山坡传递，枝条围绕各自的支点摆动和回弹。
- `gulls.js` 随机选择海鸥出现的时间、方向、航线和扑翼节奏，偶尔有第二只跟随。海鸥的出现时间独立于海浪循环。

今日轮数通过浏览器的 `localStorage` 保存在本机，按本地日期更新。若浏览器限制本地文件存储，统计只在当前页面有效。

<details>
<summary>海景素材与生成提示词</summary>

横版、竖版和人物素材均由内置图像生成工具制作。人物单独分层，缩放时以脚底为基准，倒影和阴影随比例变化。

**横版 · coast.png**

Use case: photorealistic-natural. Full bleed background photograph for a calming focus timer. Wide landscape 16:10. A breathtaking sunlit Mediterranean cove photographed from the water's edge. Crystal clear turquoise sea, a small breaking translucent aquamarine wave curling across the lower third, intricate white foam lapping diagonally from lower left onto warm wet fine sand in the right foreground. Bright sparkling points of sun on water to the left. A softly receding rocky headland covered in dark green coastal pines at far right. A single small white sailboat far out at the left third. Upper 56 percent beautiful clean expanse of airy graduated blue sky with a few fluffy sunlight-edged white clouds along the far sides, clear calm light blue negative space in the top center and middle for future dark type. Horizon straight at 56% from top. Warm morning sunshine from off-frame left, luminous natural colors, alive, tranquil, tactile, crisp fine detail and depth, premium editorial travel photography on a full-frame camera, 32mm f/8, fast shutter. No people, no writing, no graphics, no interface elements, no borders or watermark, no exaggerated HDR.

**竖版 · coast-mobile.png**

Use case: photorealistic-natural. Recompose this same beach photograph as a tall 9:19 portrait mobile wallpaper. Extend lots of open blue sky above. Horizon at 56 percent from top. Keep the small sailboat visible on the left near the horizon, the pine headland on the far right, the translucent turquoise breaking wave and white foam on wet sand at the bottom. Crisp realistic detail, sparkling sunlight, same colors. Upper half is clean blue sky, with small white clouds only at edges, negative space for future dark type. No writing, graphics or interface.

**人物 · walker.png**

内置图像生成工具以[上一版人物](https://github.com/yuyuhao885-lang/hi/blob/dd822c5ed6724c19817bb27b43fed9c0affa3d72/walker.png)为参考，保留短发、细框眼镜和白 T 恤，调整站姿、衣料和光线。前脚是缩放锚点，两条腿分别投影到沙面。

本次编辑提示词

Use case: identity-preserve
Retain the exact identity of this adult man including the recognizable face, fine wire-frame round glasses, nose, well-defined brow and jaw. Make a new candid full-length photo of him strolling at the seaside, isolated on transparent alpha.
Change the pose. One hand rests casually inside his shorts pocket on the viewer's right, wrist and watch visible. The arm on the viewer's left swings freely with his stride. Comfortable natural athletic posture, slight counter-rotation of shoulders and hips, foot on the viewer's right planted flat one step forward, trailing heel just lifting. Relaxed three-quarter gaze toward the viewer's left, slight closed-mouth smile and a little squint in the bright sun. Defined athletic shoulders, clean-shaven, much shorter black hair with tapered temples and a neat textured short top catching the breeze. Handsome, masculine and quietly confident. Fully dressed in a fresh solid white opaque short-sleeved cotton crew-neck T-shirt, fitted around upper arms, with a little room at waist and natural folds moving slightly in the sea breeze. Plain deep navy tailored above-knee shorts, subtle black watch, barefoot.
Professional editorial photography, highly realistic eyes behind the lenses, detailed hair and lightly sun-kissed skin, bright natural sun from high left, sky bounce in cool shadows and warm reflected light from the sand. Tall 1:2 vertical canvas. Entire body visible centered, tiny clear margins from head to toes. True transparent background. No scenery, ground, cast shadow, outline, logo, text or other objects.

原始人物提示词

Use case: photorealistic-natural. A transparent full-length cutout photograph for compositing as a SMALL distant secondary figure walking on the beach. One adult East Asian man aged 29, clean-cut handsome refined gentle features, neat short black hair, thin dark wire-frame eyeglasses, clean shaven, calm slight smile, broad shoulders, athletic muscular build, strong arms. Wearing a plain close-fitting opaque ivory athletic crew-neck T-shirt with short sleeves fitted around the biceps, natural fabric tension and subtle side light defining the athletic chest, tapered waist and muscular shoulders through the cloth, dark navy tailored chino shorts just above the knees, a simple watch, barefoot. Natural relaxed walking stride, head slightly turned towards the sea looking to the viewer's LEFT, three-quarter front view, body turned toward the LEFT of the image and slightly toward camera. Both hands relaxed and visible, feet walking on level ground. Show entire body from top of hair to toes with a small clear margin, tall portrait oriented. Realistic candid travel photography, sun from upper viewer's left, natural blue sky fill, warm reflected sand light, camera slightly above eye level. No background, no ground, no props, no cast shadow on ground, no type or logos. Fully transparent alpha background.

</details>
