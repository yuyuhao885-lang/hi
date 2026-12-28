# 海岸一刻

一个可以离线使用的中文番茄钟。选一段时间，专心做一件事。

![海岸一刻桌面预览](preview.png)

## 使用方法

下载并解压项目，用浏览器打开 `index.html` 即可。无需安装依赖或启动服务器。

1. 选择「专注」计时 25 分钟，或选择 5 分钟的短休息、15 分钟的长休息。
2. 点击中间的按钮开始、暂停或继续。左侧按钮控制提示音，右侧按钮重置计时。切换模式会重置当前倒计时。
3. 每完成一次专注，右上角的轮数加一。休息时间不计入统计。
4. 点击右上角的波浪图标可开关海面反光和浪花飞沫。支持全屏的浏览器还会显示全屏按钮。

计时期间请保持页面打开。刷新或关闭页面会结束当前计时。浏览器限制后台活动时，提示音可能延后。

## 数据与实现

页面使用原生 HTML、CSS、JavaScript 和 Canvas，不加载外部资源。横屏与竖屏使用分别构图的本地海岸图像。开启系统的“减少动态效果”后，海面动效默认关闭。切换到后台时，页面会暂停绘制动效。

今日轮数通过浏览器的 `localStorage` 保存在本机，按本地日期更新。若浏览器限制本地文件存储，统计只在当前页面有效。

<details>
<summary>海景素材与生成提示词</summary>

海景和人物由内置图像生成工具合成。人物的倒影、脚印和投影都在底图中。反光与飞沫由 `sea.js` 实时绘制。

**横版 · coast.png**

Use case: compositing. Keep the entire original 16:10 wide photograph Image 1 unchanged except for integrating the adult man from Image 2 at lower right, centered x=83%, top of head y=53%, bare feet y=84%, walking on wet sand. Exactly preserve Image 2's face identity, gentle refined expression, thin round wire-frame eyeglasses, swept neatly parted short black hair with volume, clean shaven, looking toward the left, athletic shoulders, watch and dark navy shorts. He wears the same fitted plain crew neck T-shirt in pure white. Keep him small, only 31 percent of total height. Incorporate him naturally into beach lighting with soft light reflected from sand and sea, real footprint impressions trailing behind, feet slightly pressing into wet sand, a natural shadow cast to lower right, and a soft vertical wet reflection beneath his feet. Match sharpness, color and contrast to the photo. Preserve sky, sea, wave, horizon halfway, boat, beach and framing. No other people or text.

**竖版 · coast-mobile.png**

Use case: compositing. Keep the original tall phone wallpaper composition of image 1, exactly the same vertical aspect, full height sky and beach, sailboat, wave and horizon at 60.5%. Integrate the adult man from Image 2, just as he appears in Image 3, into the wet sand at the lower right. Keep him SMALL centered at 75% from left, his head at 62%, feet at 82%, only 20 percent of total frame height. Preserve image 2's gentle handsome face, short neatly swept black hair, thin round eyeglasses, white fitted athletic crew neck T-shirt, watch, navy shorts, barefoot walk looking left. Match the natural sunlight, contact shadow to the right, textured reflection in wet sand and subtle footprints as in Image 3. Keep the beach true to the original colors and crisp photography with no zoom, text or other people. Output one tall 9:19 portrait photograph.

</details>
