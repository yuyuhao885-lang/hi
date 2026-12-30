# 海岸一刻

一个可以离线使用的中文海景番茄钟。下载并解压项目，用现代浏览器打开 `index.html` 即可。无需安装依赖或启动服务器。

![海岸一刻桌面预览](preview.png)

## 开始专注

1. 选择专注、短休息或长休息，默认分别为 25、5、15 分钟。点击中间的按钮开始、暂停或继续。左侧按钮控制提示音，右侧按钮重置计时。切换模式会重置当前倒计时。
2. 开始专注后，静置 5 秒，画面只保留倒计时和海景。移动鼠标、按键或轻点屏幕即可恢复操作。可以在右上角的「海景」设置里关闭「沉浸专注」。
3. 点右上角「今日」或进入设置中的「计时」，可查看最近 7 天完成的专注分钟数和轮数。休息不计入统计。三种计时都支持 1 至 99 分钟，计时中修改时长会在下一轮或重置后生效。

计时期间请保持页面打开。刷新或关闭页面会结束当前计时。浏览器限制后台活动时，提示音可能延后。

## 调整海景和声音

- 在右上角的设置中选择清晨、午后、黄昏或夜晚。默认是午后。开启「跟随本地时间」后，海景分别在当地时间 5 点、9 点、17 点和 19 点切换。手动选择时段会退出自动切换。
- 点右下角的眼睛图标或按 **H** 隐藏整个界面。轻点画面、按 **H** 或 **Esc** 返回。计时仍会继续，结束时自动显示提醒。
- 点右上角的人像图标调节人物大小，范围为 0% 至 175%。「隐藏人物」只隐藏人物和投影，「恢复默认」回到 100%。波浪图标可暂停整幅海景的动效。支持全屏的浏览器还会显示全屏按钮。
- 点击左下角「海岸声」开始或暂停播放，旁边的滑杆控制总音量，初始值为 25%。展开右侧箭头可分别调整海浪、海风、海鸥，初始值为 90%、45%、30%。想只听浪声，把海风和海鸥调到 0 即可。
- 开始专注时，环境声逐渐降至设定音量的 72%，暂停或结束后恢复。环境声、计时提示音和画面动效各自独立。每次打开页面都需要手动开启环境声。

## 数据与实现

页面使用 HTML、CSS、Canvas 和原生 JavaScript，运行时不请求外部资源。系统开启“减少动态效果”时默认静止。切换到后台会暂停视频和画面绘制，计时和已开启的环境声可继续运行。浏览器通过 `localStorage` 在本机保存时长、最近 7 天的专注记录、人物比例、音量和海景偏好。若浏览器限制本地文件存储，这些设置和统计只在当前页面有效。

海浪画面来自 Mixkit 的 [Waves of the sea arriving at a beach](https://mixkit.co/free-stock-video/waves-of-the-sea-arriving-at-a-beach-44482/)，适用 [Mixkit Stock Video Free License](https://mixkit.co/license/#videoFree)。近岸使用实拍涌浪和退水，远海模拟风浪和反光。`surf.mp4` 为无声视频，1600 × 500，每秒 30 帧，共 825 帧，循环时长 27.5 秒。`surf-poster.jpg` 用作加载时的首帧。

三条音轨由 Sound 生成的海岸和海鸥环境声分轨、滤波、淡化处理而成。`coast.mp3` 约 55 秒，`breeze.mp3` 约 31 秒，`seabirds.mp3` 约 61 秒。海浪音轨每轮对应两轮海浪画面，开启或恢复播放时对齐循环进度。海风与鸟鸣独立循环，鸟鸣与画面中的海鸥独立出现。

- `sea.js` 按横竖屏构图对齐海平线和礁石，绘制水面倒影。
- `shoreline.js` 绘制人物呼吸、眨眼和衣料微动，按视频进度和双脚位置插值估算水线，只在浪花到达时遮住脚背并减淡投影。更换视频时须重新标定水线。
- `sky.js` 控制帆船、云层和云影。`scenes.js` 处理时段、星空、水面光斑和专注时的界面显隐。
- `pines.js` 将阵风沿山坡传递，枝条围绕各自的支点摆动和回弹。`gulls.js` 随机选择海鸥出现的时间、方向、航线和扑翼节奏，偶尔有第二只跟随。

<details>
<summary>海景素材与生成提示词</summary>

横版、竖版和人物素材均由内置图像生成工具制作。人物单独分层，缩放时以脚底为基准，倒影和阴影随比例变化。

**横版 · coast.png**

Use case: photorealistic-natural. Full bleed background photograph for a calming focus timer. Wide landscape 16:10. A breathtaking sunlit Mediterranean cove photographed from the water's edge. Crystal clear turquoise sea, a small breaking translucent aquamarine wave curling across the lower third, intricate white foam lapping diagonally from lower left onto warm wet fine sand in the right foreground. Bright sparkling points of sun on water to the left. A softly receding rocky headland covered in dark green coastal pines at far right. A single small white sailboat far out at the left third. Upper 56 percent beautiful clean expanse of airy graduated blue sky with a few fluffy sunlight-edged white clouds along the far sides, clear calm light blue negative space in the top center and middle for future dark type. Horizon straight at 56% from top. Warm morning sunshine from off-frame left, luminous natural colors, alive, tranquil, tactile, crisp fine detail and depth, premium editorial travel photography on a full-frame camera, 32mm f/8, fast shutter. No people, no writing, no graphics, no interface elements, no borders or watermark, no exaggerated HDR.

**竖版 · coast-mobile.png**

Use case: photorealistic-natural. Recompose this same beach photograph as a tall 9:19 portrait mobile wallpaper. Extend lots of open blue sky above. Horizon at 56 percent from top. Keep the small sailboat visible on the left near the horizon, the pine headland on the far right, the translucent turquoise breaking wave and white foam on wet sand at the bottom. Crisp realistic detail, sparkling sunlight, same colors. Upper half is clean blue sky, with small white clouds only at edges, negative space for future dark type. No writing, graphics or interface.

**人物 · walker.png**

内置图像生成工具以[上一版人物](https://github.com/yuyuhao885-lang/hi/blob/3e6fe9a89cb8df88b6d818d48c10c5d2aa679b3a/walker.png)为参考，保留短发、细框眼镜、白 T 恤和深蓝短裤，改成双脚自然站立。缩放以双脚之间的沙面为基准。

本次编辑提示词

Use case: identity-preserve. Edit the reference into a full-body candid beach portrait of the SAME adult man standing still on level ground. Keep his exact face, gaze to frame left, expression, short neat black hair, fine metal glasses, athletic build, fully clothed in identical fitted opaque white cotton T-shirt and navy shorts, same watch and same bright warm daylight from above left. Keep one hand inside his pocket at viewer's right and the other relaxed hanging still. Important change: replace the walking stride with a natural, comfortable planted standing pose, both legs nearly straight, both bare feet flat on the ground side-by-side on the same baseline shoulder width apart, toes facing slightly outward, a relaxed weight shift with one knee slightly soft. Both soles touch the same horizontal line. No stepping, no movement, no crossed legs. Anatomically correct. Natural outdoor editorial photo with crisp detail, no skin smoothing. Tall 1:2 composition, whole body from hair to toes fills height with tiny clear margins. True transparent alpha cutout, no ground or cast shadow, no scenery, no extra objects, no text or watermark.

</details>
