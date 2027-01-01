---
title: 做交互式文章时，容易踩的那些坑
date: 2027-01-01
category: Web 前端
summary: 整理 Sam Rose 关于交互式博客的一串建议：动画、Canvas、手势、无障碍和调试工具，附上我在这个博客上的改法。
cover: board
---

有了 AI 帮忙写代码，给文章配一个能拖、能点的小演示变得很容易。可“能跑起来”和“好用”之间还隔着不少细节。

Sam Rose（[samwho.dev](https://samwho.dev) 的作者，以交互式技术文章出名）最近发了[一串帖子](https://x.com/samwho/status/2138314134546440269)，列出了他常见的新手错误，并建议大家直接拿去问自己的 agent。我把这串帖子当成检查清单，对着这个博客过了一遍。下面按主题整理他提到的方法，每一节后面记下我的改法。

## 动画：尽量交给浏览器

**少用 `requestAnimationFrame`。**名字听起来像是做动画的标准答案，但用它一帧一帧地改位置，工作全都压在主线程上，浏览器没法把它交给 GPU 合成。另外，有的浏览器（比如 Safari）会把它限制在 60fps，即使屏幕刷新率更高。

多数情况下，CSS 过渡或 Web Animations API 就够了：

```js
el.animate(
  [{ transform: 'translateX(0)' }, { transform: 'translateX(200px)' }],
  { duration: 600, easing: 'ease-out', fill: 'forwards' }
);
```

只有在画 Canvas 时才真正需要逐帧绘制，而 Canvas 本身也是“非用不可再用”。

**离开视口就暂停。**读者早就滚过去的动画还在后台跑，白白耗电。用 `IntersectionObserver` 判断可见性：

```js
const io = new IntersectionObserver(entries => {
  for (const e of entries) {
    for (const a of e.target.getAnimations({ subtree: true })) {
      e.isIntersecting ? a.play() : a.pause();
    }
  }
});
document.querySelectorAll('.demo').forEach(el => io.observe(el));
```

**重计算放进 Web Worker。**真有大量计算时，把它移出主线程。Canvas 也可以通过 `transferControlToOffscreen()` 交给 Worker 去画。

> 我的改法：这个博客的阅读进度条原来在每次滚动时用 JS 改样式，现在改成 CSS 的 `animation-timeline: scroll()`，浏览器不支持时才退回被动的滚动监听。导航栏的分隔线原来也靠滚动事件判断，现在改用 `IntersectionObserver` 观察页面顶部的一个哨兵元素。

## Canvas 的两个细节

**改尺寸会清空画布。**给 `canvas.width` 或 `canvas.height` 赋值，画布内容就没了。如果只在动画循环里绘制，拖动窗口大小时画面会闪。改完尺寸后要立刻补画一帧。

**默认不考虑屏幕像素密度。**直接用的话，高分屏上会发虚。要按 `devicePixelRatio` 放大画布的实际像素，再把坐标系缩回去：

```js
function resize() {
  const dpr = window.devicePixelRatio || 1;
  const { width, height } = canvas.getBoundingClientRect();
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw(); // 尺寸一变画布就被清空，马上重画
}
```

还有一点容易漏：`devicePixelRatio` 会变。缩放页面、把窗口拖到另一块显示器上都会改变它，可以用 `matchMedia` 监听：

```js
function watchDpr() {
  matchMedia(`(resolution: ${devicePixelRatio}dppx)`)
    .addEventListener('change', () => { resize(); watchDpr(); }, { once: true });
}
watchDpr();
```

<!-- demo -->

## 交互：让读者掌握节奏

**控件放在图的下方。**手机上，读者的手指要越过图去够上面的按钮，手会把图挡住。控件放下面，操作时图一直露在外面。

**不要“自动播放”。**不要让东西自己动起来，等读者按下按钮或拖动滑块再变。读者能控制速度，也更容易看清因果关系：我做了这个动作，图就变成了那样。

**避免布局偏移。**读者操作时，除了本该变化的部分，别的东西都不应该挪动。Sam 习惯给演示组件设置 `aspect-ratio`，让它的尺寸固定、又能随屏幕缩放。

> 我的改法：“切换编辑器”那篇文章的演示原来把板 A、板 B 按钮放在上面，而且只有几行文字。现在重做成两块电路板的示意图，所有控件都挪到图下方。几个会变文字的按钮（比如“已复制”）固定了最小宽度，镜像按钮不再改文字，改用按下状态表示。首页一打开就浮入的入场动画也删掉了。

## 移动端手势

**别吞掉页面滚动。**一个撑满屏幕宽度的组件如果拦截了触摸手势，读者可能很难再把页面滚动起来。查一下 MDN 上的 `touch-action`：只需要横向拖动的组件，可以把纵向滚动留给页面。

```css
.slider-area { touch-action: pan-y; }
```

**按钮上禁用双击缩放。**连续点按钮时，手机可能会把它当成双击放大：

```css
button { touch-action: manipulation; }
```

**拖动时锁定指针。**手指拖得快，很容易滑出被拖的元素，拖动就断了。按下时捕获指针，后续的移动事件会一直发给这个元素：

```js
el.addEventListener('pointerdown', e => {
  el.setPointerCapture(e.pointerId);
});
```

> 我的改法：[焊盘对齐的演示](/posts/pcb-design-tools/)现在除了滑块，也可以直接拖橙色端点，用的就是 `setPointerCapture`。只有端点设了 `touch-action: none`，图的其他位置照常滚动页面。

## 无障碍：用工具模拟，而不是靠想象

Chrome 开发者工具能模拟多种视觉状况。打开开发者工具，按 Ctrl+Shift+P（macOS 上是 Cmd+Shift+P）调出命令菜单：

- 输入 “no red”，选择模拟红色盲（protanopia），看看只靠颜色区分的信息还能不能分清；
- 同样的方式还能模拟视力模糊和低对比度；
- 输入 “don't emulate” 恢复正常显示。

在 Elements 面板的 Accessibility 窗格里打开 “Show accessibility tree”，可以看到读屏软件会怎样理解这个页面。再进一步，直接用读屏软件听一遍：macOS 上可以把辅助功能快捷方式放到菜单栏，方便随时开关 VoiceOver；Windows 上可以按 Win+Ctrl+Enter 打开“讲述人”。

> 我的改法：焊盘演示原来只靠绿色方块和橙色端点区分，红色盲看起来两者差不多。现在图里直接标上“焊盘中心”和“走线端点”。次要文字的颜色也加深了，对比度从约 3.9:1 提到约 5:1。导航里的编号设成读屏跳过，滑块会读出“偏离焊盘中心 45%”这样的描述。

## Rendering 面板

开发者工具里藏得比较深的 Rendering 面板也很有用：右上角菜单 → More tools → Rendering。

- **Paint flashing** 会把发生重绘的区域标成绿色。页面静止时还在闪，说明有不该发生的绘制。
- **Layout shift regions** 会标出发生布局偏移的区域。
- **Frame rendering stats** 能显示帧率，但要小心：开着开发者工具时，频繁改 DOM 的页面本身就会变慢，这个数字不太准。

> 我的改法：导航栏原来用了毛玻璃模糊（`backdrop-filter`），它固定在顶部，每次滚动整条导航都要重新绘制。现在换成几乎不透明的纯色背景。

## 不一定需要库

最后一条是观点：做这些不需要任何库。Sam 认为，让 LLM 直接操作原生的 HTML、CSS、SVG 和指针事件，反而能让它完全掌控结果，他现在连图表库都不用了。这个博客的演示也全是手写的 SVG 和几十行原生 JS。

## 一份可以直接用的清单

写完一个交互式演示后，可以拿这份清单检查，也可以直接交给 agent：

1. 动画用 CSS 或 Web Animations API，只在画 Canvas 时逐帧绘制。
2. 用 `IntersectionObserver` 暂停看不见的动画，重计算放进 Worker。
3. Canvas 改尺寸后立刻重画；按 `devicePixelRatio` 设置尺寸，并监听它的变化。
4. 控件放在图下方；读者不操作，画面就不变化。
5. 给组件固定比例，操作时不让无关元素移动。
6. 用 `touch-action` 保住页面滚动，按钮加 `manipulation`。
7. 拖动时调用 `setPointerCapture`。
8. 用命令菜单模拟色盲、模糊和低对比度，打开无障碍树，再用读屏软件听一遍。
9. 用 Paint flashing 和 Layout shift regions 找多余的重绘和偏移。
10. 先试试不用库。

原帖还附了演示视频和截图，值得去[看一遍](https://x.com/samwho/status/2138314134546440269)。
