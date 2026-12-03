# guanxiang

观象 · 四柱排盘：在线输入出生信息，生成四柱、五行旺衰、大运流年与规则化解读。

## 盘面结构

结果页盘面为九宫格式，原则是「一宫一主」：

- 顶部信息表：日主 / 月令 / 节气 / 空亡 / 起运，下接四柱干支。
- 四正（离、兑、坎、震）：年柱、月柱、日柱、时柱各占一宫，该柱的十神、藏干、纳音、星运、自坐随柱入宫。
- 四隅：旺衰、格局、喜用、大运四项命局判断，每宫一个结论，不跨柱罗列。
- 中宫留空。

## 访问地址

- 生产主站（Cloudflare Pages）：https://guanxiang-paipan.pages.dev/
- 镜像（GitHub Pages）：https://bravozheng-web.github.io/guanxiang/

## 同步说明

`gh-pages` 分支存放单文件成品，由 `.github/workflows/sync-gh-pages.yml` 拉取生产主站后自动写入；向 `main` 推任意提交或手动触发该工作流即可更新镜像。
