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

命令行返回 0 表示通行，2 表示阻断。最后一条命令预期阻断。比较报告时核对场景版本和完整输入。程序按 60 Hz 采样，用圆柱与可旋转盒检测阻挡，中心探针判断支撑面。小于采样间隔的缺口可能漏检，不模拟跳跃、滑动或动态刚体。自动化覆盖轨迹与界面操作，真人体验另行记录。

## 多层街区

运行 npm test 后打开 dist/index.html，选择 Station，再切换 Construction。滑动时间轴查看首次接触，使用 Isolate floor 隐藏其他楼层。五个路网的节点度分布互不相同。河岸双桥、三层车站、旧城错巷、工厂装卸通道和固定种子 20270101 的城市生成树合计 168 条边。按端点和高度去重，六种运动配置正反共 2,016 次。指定终点高度与实际支撑面不符时报告 WRONG_LEVEL。勾选 Route coverage 显示同层双向覆盖，珊瑚色表示至少一向受阻。金色标明脚底支撑面。帧率来自本机回放，独立于路线扫描时间。27 种接触故障场景都配有正常对照，多种场景可共用同一失败原因。

运行 node compare.mjs Station Station cart 查看道路封闭影响，丢失通行路径时退出码为 2。node benchmark.mjs 比较网格索引与全量遍历。多层重叠起点需明确 startY 和 endY。车辆与轮椅仅为工程代理模型。任意网格、动态刚体与采样间隔以内的窄缝仍在验证范围之外。
