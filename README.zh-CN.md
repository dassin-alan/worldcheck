# WorldCheck · 三维路线验证

[English 和自定义场景格式](README.md) · [运动逻辑](src/core.ts) · [测试](tests/routes.test.mjs)

低矮的雨棚能让小个子顺利经过，却挡住高个子。验证覆盖原创微型园区的广场、桥、楼梯、坡道与室内入口。12 条路线分别正向和反向运行，三种体型共 72 次基线通行。

~~~sh
npm ci --ignore-scripts
npm test
node dist/cli.js clear
node dist/cli.js low-canopy tall --trace
~~~

使用 Node 24。构建后双击 `dist/index.html`，无需联网。选择 low-canopy，依次切换 tall 和 small。绿色轨迹表示已通过的位置，红点标记首次失败。勾选 Reverse direction 检查回程，Rotate view 旋转视角。

|变体|问题|
|---|---|
|lintel|门楣净空不足|
|step|台阶过高，反向落差过大|
|pinch|通道过窄|
|gap|桥面缺失|
|barrier|半透明标出的隐藏碰撞体|
|steep|坡度超限|
|low-canopy|通行结果随身高变化|

命令行返回 0 表示通行，2 表示阻断。最后一条命令预期阻断。比较报告时核对场景版本和完整输入。程序按 60 Hz 采样，用圆柱与轴对齐盒检测阻挡，中心探针判断支撑面。小于采样间隔的缺口可能漏检，不模拟跳跃、滑动或动态刚体。自动化覆盖轨迹与界面操作，真人体验另行记录。
