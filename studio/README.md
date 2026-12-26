# 奶昔手作工坊 · 镜头制作课

[回到网页设计教程](../README.md) · [调色脚本](grade.mjs) · [落料脚本](garnish.mjs) · [食材图集](produce.png)

选一片牛油果，试着让它晚一点落下。这个练习会走过一次完整的制作流程，从锁定玻璃罐的位置，到修改落点、检查遮挡、重新编码，再到更新菜单图片。网页直接读取成片，初次浏览只需打开仓库根目录的 `index.html`。

<table>
<tr>
<td align="center"><img src="../media/avocado/taste.webp" width="200" alt="扇形牛油果片和开心果碎"><br>牛油果</td>
<td align="center"><img src="../media/mango/taste.webp" width="200" alt="芒果块、血橙和杏仁片"><br>芒果</td>
<td align="center"><img src="../media/strawberry/taste.webp" width="200" alt="草莓、树莓和坚果脆粒"><br>草莓</td>
</tr>
</table>

## 1 · 先跑通现有成片

所有命令都在仓库根目录运行。准备 Node.js 20 或更高版本，推荐搭配包含 `libx264`、WebP 编码器和 `lut3d` 滤镜的 FFmpeg 7.1。脚本只用 Node.js 内置模块，无需安装 npm 包。

```sh
node --version
ffmpeg -version
node studio/check.mjs
```

[check.mjs](check.mjs) 逐一解码 21 段视频和 3 张缩略图，核对编码、尺寸、帧数和音轨，检查过程只读，无需 ffprobe。

脚本默认在系统路径中查找 `ffmpeg`，也可将环境变量 `FFMPEG` 指向可执行文件。手动运行本文中的 `ffmpeg` 命令时，若程序未加入系统路径，需自行使用对应的可执行文件路径。

跟着做之前，先复制一份 `media/avocado/` 和 `media/mango/`，或确认修改前的版本已提交到 Git。编码脚本会覆盖同名文件。

| 想完成的任务 | 在根目录执行 | 写入的文件 |
| --- | --- | --- |
| 只看牛油果的落料构图 | `node studio/garnish.mjs avocado study` | `studio/study/` 中的三张局部预览 |
| 只重做芒果的水果和点缀 | `node studio/garnish.mjs mango` | `media/mango/6.mp4` 和 `7.mp4` |
| 重建两种新口味 | `node studio/grade.mjs` | 五张调色表、两组各七段视频和两张菜单缩略图 |

前两条命令都可以把口味换成 `avocado` 或 `mango`。完整重建会读取 `media/strawberry/1.mp4` 至 `5.mp4`，再按顺序处理牛油果和芒果。请保留仓库中的三个口味目录。

## 2 · 固定镜头，再分区域调色

先看草莓版第 3 步。果酱在流动，玻璃上的高光、墙面和台面都应保持稳定。如果整幅画面直接套用同一种色调，酸奶很容易染上背景色。

打开 [grade.mjs](grade.mjs)，找到 `grade(r,g,b,style)`。它以红绿差、绿蓝差和亮度估算不同区域的混合权重，再将颜色映射预先写入五个 `.cube` 文件。每个颜色通道采样 65 个点，FFmpeg 用 `lut3d` 在相邻采样之间插值。完整运行脚本就会生成这些中间文件。

| 处理区域 | 牛油果 | 芒果 | 对照原片检查 |
| --- | --- | --- | --- |
| 画面上方 656 行 | `avocado.cube` | `mango.cube` | 墙面分别偏灰绿和暖杏，玻璃高光保持明亮 |
| 下方 424 行 | `avobase.cube` | `mangobase.cube` | 台面保持浅色，水磨石碎片保留明暗层次 |
| 第 3 至 5 步罐内 | `cream.cube` 局部羽化 | 沿用芒果调色表 | 果泥与白色酸奶之间仍有可辨的纹理 |

**动手调整果泥颜色。** 在 `grade()` 里搜索 `const fruit=`，芒果色由暗部 `[163,60,0]` 向亮部 `[255,184,6]` 过渡。先只把亮部绿色通道从 `184` 提到 `200`，运行 `node studio/grade.mjs`，对照第 3 步，观察果泥是否更偏金黄。若要调牛油果罐内的浅绿纹理，另看 `style==='cream'` 分支的 `texture`。

**为什么要多裁一块？** 第 3 步开始，果泥越过了墙面和台面的分界线。脚本把原图坐标 `(764,656)` 开始的 `376 × 58` 像素区域按上半幅调色后贴回台面。牛油果还在 `(762,514)` 叠加一块 `378 × 206` 的柔边区域。换机位时一起校准这些坐标，否则罐内可能出现横向色带。

## 3 · 把第 5 步变成水果的落点

`garnish.mjs` 读取相应口味第 5 段在 **4.00 秒** 的静帧。以 25 帧每秒计，从零编号就是第 100 帧。脚本取出左上角为 `(696,0)`、大小为 `512 × 386` 的罐口区域，放大两倍进行绘制，最后缩回原尺寸合入整幅画面。

网页和渲染器使用同一个停帧时间。第 6 段从第 5 段的酸奶顶开始。进入第 7 段时，脚本以第 6 段水果已落稳的姿态重新绘制底层，再添加坚果和薄荷。

<img src="produce.png" width="680" alt="透明食材图集，上排为牛油果片、芒果块、血橙，下排为薄荷、开心果、杏仁片">

`shapes` 为每种食材指定图集中的裁切框，顺序从左到右、从上到下。编号 `0–5` 分别对应牛油果、芒果、血橙、薄荷、开心果和杏仁。新图集应保留透明通道。当前读取代码使用 **1536 像素行宽**，若改变尺寸，必须同步修改 `draw()` 中的像素寻址和 `shapes` 的六个矩形。

## 4 · 练习让第二片牛油果稍晚落下

先运行一次预览命令，记录原来的排列。

```sh
node studio/garnish.mjs avocado study
```

在 [garnish.mjs](garnish.mjs) 的 `if(av)` 分支里，找到第二次 `put()` 调用。先只修改第六个参数，将落地时间从 `1.32` 推迟到 `1.46` 秒。

```js
put(0,-16,252,186,83,1.46,-13,13,.94,true)
```

| 参数 | 示例值 | 观察方法 |
| --- | --- | --- |
| `kind` | `0` | 选择图集里的牛油果切片 |
| `x, y` | `-16, 252` | 横坐标相对于局部中心线，纵坐标自画面顶部向下。整幅画面落点为 `(936,252)` |
| `w, angle` | `186, 83` | 宽度用原片像素，旋转角用度数 |
| `hit` | `1.46` | 落地时刻用视频时间计。它仍在第 3 片的 `1.66` 秒之前 |
| `tilt, turn` | `-13, 13` | 改变两个方向的倾角，检查果肉厚度与反光 |
| `brightness, mirrored` | `.94, true` | 调整受光强弱与左右朝向 |
| `phase` | 默认 `6` | 水果落在第 6 段，脆粒和薄荷使用 `7` |

重新执行 `study`，打开 `studio/study/` 下的 `avocado6-45.png`、`avocado6-100.png` 和 `avocado7-100.png`。第 6 段第 45 帧对应 1.80 秒，可看水果的堆叠关系。第 6 和第 7 段的第 100 帧分别用于检查水果构图与最终点缀。第二片在 1.80 秒时已经落下，**判断落地节奏要回看视频**。如果只想对照一张过程图，可暂时将 `study` 分支的 `[6,45]` 换成 `[6,34]`，在 1.36 秒观察第二片的高度。

```sh
node studio/garnish.mjs avocado
```

### 让食材有重量的四个细节

1. **厚度。** `put()` 把每块纹理铺到三角网格上。牛油果用弯曲的剖面，芒果用带棱角的剖面，薄荷叶带有波浪起伏。大块水果使用更密的网格。
2. **速度。** `pose()` 用 `2*f-f*f` 控制普通食材的离地高度。随着 `f` 从 1 变到 0，食材加速下落。薄荷的飘落时间是 1.34 秒，并带横向摆动。小粒坚果下落更快、翻转更多。落地后，`abs(sin(16*dt))*exp(-6.8*dt)` 让回弹逐渐减弱。
3. **接触。** `draw()` 根据食材到落点的距离调整阴影，`sample()` 恢复奶盖前缘和玻璃罐沿的局部遮挡。果片看似悬空时，先检查 `y` 与奶盖边缘的关系。
4. **运动模糊。** `render()` 在运动期间取当前帧及前后各 0.145 帧的样本，以 2∶1∶1 的权重合成。静止时只取一次样本，保留切片边缘的清晰度。

第 7 步有两组散落循环。牛油果款先放 24 粒开心果，再补 54 颗小碎屑。芒果款对应 10 片较大的杏仁和 19 片碎屑。最后在 3.22 秒放稳薄荷。试着只缩小第二组 `put()` 中的宽度表达式 `3+rand()*8`，观察表面留白。每组使用固定随机种子，修改循环次数会改变后续随机序列。

## 5 · 更新菜单图，验收动作

单独执行 `garnish.mjs` 只写入两段视频。若修改了最终造型，还要在根目录执行下面的命令刷新菜单图。芒果款把输入和输出路径里的 `avocado` 一起换成 `mango`。完整执行 `grade.mjs` 已包含这一步。

```sh
ffmpeg -loglevel error -ss 4 -i media/avocado/7.mp4 -vf "crop=546:568:680:115,scale=270:280" -frames:v 1 -quality 90 -y media/avocado/taste.webp
node studio/check.mjs
```

最后在浏览器中打开 `index.html#avocado`，逐步加入配料。两个细节最容易遗漏。

- 第 5 步接第 6 步时，罐沿、奶盖和墙面阴影应保持原位。第 6 步接第 7 步时，先前摆好的水果应留在原处。
- 新口味每段成片为 1920 × 1080、25 fps、106 帧、4.24 秒的无声 H.264 视频。网页按 1.6 倍速播放并停在 4.00 秒，正常播放一段约需 2.5 秒，另有界面过渡。所有落料都要在停帧前完成。开启系统的减少动态效果设置时，页面会直接展示停帧。

## 素材来源

草莓款七段视频来自 Berrybell Creamery 原始设计资料中提供的 CloudFront 视频，仓库内保存了本地副本。牛油果与芒果沿用前五段的构图和运动并重新调色，后两段用本目录脚本合成。八张口味参考图用于确定配色、光线和摆放。透明食材图集 `produce.png` 由 ImageGen 生成，原始提示词保留如下。另行使用第三方视频前，请核对其授权范围。

## ImageGen 生成提示词

One photorealistic texture atlas for a dessert commercial, isolated edible pieces on actual transparent alpha. Wide 3:2 format. Exactly 3 columns x 2 rows, SIX distinct individual cutout pieces evenly spaced at the centers of equal square grid cells, completely invisible grid. Each individual object is separated with a generous clear empty margin all around. Professional real macro food photography, fresh, editorial, softly sunlit from upper left, medium warm daylight, detailed natural texture and juicy highlights, crisp focus on all objects, no shadow outside objects.

TOP ROW left to right: [1] one individual thin peeled Hass avocado crescent slice (attractive narrow curved boat shape, pale creamy yellow-green center with dark green flesh edge, cut side toward camera, lying horizontally like a smile) [2] one chunky perfectly ripe yellow-orange fresh mango cube, cube shape with three faces in perspective and juicy highlighted grain, not jelly [3] one bright red blood orange wedge from a thin circular slice, triangular quarter-circle sector cut face facing camera with visible red juice vesicles, ivory pith and thin orange peel along curved edge.

BOTTOM ROW left to right: [4] one bright green fresh mint sprig of 3 tiny leaves at a stem, lush realistic veins [5] one split shelled pistachio kernel bright yellow green with tiny tan purple patches [6] one thin toasted almond sliver, oval ivory flake with warm toasted golden brown edge.

Single atlas for texturing moving objects. Strict grid layout, equal spacing, six cells with transparent negative space. No dishes, no containers, no boards, no background, no cast shadows, no letters, no captions, no symbols, no frames or visible separators. All elements natural and tactile, never illustrated.
