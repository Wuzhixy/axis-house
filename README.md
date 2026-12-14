# Axis House

[打开在线场景](https://wuzhixy.github.io/axis-house/)

一座面朝大海的日本三层小屋。拖动视角，可以看到远处的列车、海上的小船和屋内飘动的窗帘。每次打开页面时，场景会随机呈现晴天或雨天。

用鼠标拖动旋转，滚轮缩放。在触屏上，单指拖动旋转，双指捏合缩放。

## 本地预览

在仓库根目录启动静态服务器。如果已安装 Python 3，可以运行以下命令。

```sh
python -m http.server 8000 --bind 127.0.0.1
```

用支持 WebGL 2 的浏览器访问 [localhost:8000](http://localhost:8000/)。所有依赖均已随仓库提供，无需构建。

## 源码

- `index.html` 设置页面和模块路径，`scene.js` 负责相机、灯光、天气和动画。
- `architecture.js` 和 `neighborhood.js` 构建小屋及周边建筑。
- `landscape.js`、`surfaces.js` 和 `material-detail.js` 绘制地形、海面与材质细节。
- `vendor/` 包含 Three.js 和 OrbitControls，使用 [MIT 许可证](vendor/LICENSE)。

GitHub Pages 从 `main` 分支的根目录发布。
