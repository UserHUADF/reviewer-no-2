# 游戏资源

## 插画

使用内置 ImageGen 生成了三张 1254 × 1254 原画。封面黑猫也是结局组图的角色参考。发布资源使用 WebP 编码。游戏按下表在本地加载。

| 资源 | 内容与用法 |
| --- | --- |
| [cover.webp](../assets/cover.webp) | 封面的黑猫审稿人 |
| [figures.webp](../assets/figures.webp) | 4 × 4 稿件配图，顺序对应 `src/papers.js` |
| [portraits.js](../assets/portraits.js) | 3 × 3 结局和信件插画，WebP 以数据网址保存在脚本内，供图鉴和离线结局卡共用。裁切坐标见 `src/view.js` |
| [favicon.svg](../assets/favicon.svg)、[grain.svg](../assets/grain.svg) | 本地矢量图标和纸张纹理 |

## 字体

标题采用 [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc) 字重 900 的本地 [WOFF 子集](../assets/headline.woff)，只保留游戏需要的字形。版权与分发条款见 [SIL Open Font License 1.1](../assets/OFL.txt)。正文使用设备的系统字体。

## 音效

使用 Sound 生成一段办公桌拟音，取其中的短促纸笔摩擦、盖章声和提示铃，分别剪辑、调整音量并淡出，导出为 24 kHz 单声道 PCM WAV。可在游戏右上角关闭。原始录音和生成状态文件不随仓库分发。

- [纸笔声](../assets/paper.wav)
- [盖章声](../assets/stamp.wav)
- [来信铃](../assets/bell.wav)

## 插画生成提示词

以下为内置 ImageGen 使用的最终提示词。第二张引用第一张封面，另外两张从文字生成。

### 封面

```text
Use case: illustration-story. Create one polished standalone illustration for the title screen of an original playful Chinese indie game about academic peer review. A nearly square picture, printed on a perfectly pure solid WHITE #FFFFFF background, absolutely no paper border. It will be placed on ivory paper with multiply blend in the game. No words, no typography, no UI. Think witty vintage two-colour editorial cartoon, striking high contrast black linocut and scratchy pen-and-ink illustration with a single rich vermilion-red spot ink, slightly imperfect risograph halftone texture, bold sophisticated and charming.
A VERY expressively unimpressed fluffy black tuxedo cat academic reviewer with white muzzle, enormous expressive pale eyes narrowed behind perfectly round thin black spectacles, tiny black nose, tired bags under the eyes, pointed furry ears, long whiskers. He wears a rumpled white collar and small red necktie. Seen at a three-quarter angle facing slightly to the LEFT, leaning over his desk. In his left-side forepaw he is holding a loose ivory paper manuscript, glancing sideways skeptically down at it, crooked right-side forepaw actively holding a long sharply pointed red wooden pencil tilted diagonally, ready to cross something out. Paw-like paws not human hands. A small red question mark and two scratchy black alarm lines hover by his head. A tall teetering stack of peer-review papers with paperclips and red bookmarks on the RIGHT, and an ivory steaming coffee mug with a red fish icon on the LEFT. A few loose sheets with little sketched nonverbal charts, red proofreading marks, and one crumpled paper in the foreground. A big simple flat vermilion sun circle BEHIND his upper body with halftone stipple elements. Bottom edge is an uneven organic horizontal ink shadow fading into completely clean white space. Let white breathe between the objects.
Medium close-up hero mascot, very strong silhouette. The head, glasses and critical expression are the star; the face is very large, upper center. Tight balanced compact composition fills 93% of the canvas while fully keeping all outlines inside, a slim white margin on EVERY side. No cut-off objects, no rectangle frame, no wall or background scenery, no printed or legible text, no readable letters, no artist signature, no logo, no watermark, no gradients, only saturated red and inky black on clean paper white. Clever and funny, not angry or menacing, not photorealistic, no 3D.
```

### 结局与来信

```text
Use case: illustration-story. Using the reference as visual identity for a NEW art sheet, create a clean perfectly square 3 by 3 sprite sheet of NINE DIFFERENT illustrated ending emblems featuring this same grumpy academic fluffy black and white tuxedo cat in round thin spectacles and a red tie. Precise grid: 3 equal-sized columns, 3 equal-sized rows. Each of nine isolated SPOT illustrations centered within its own equally sized square cell with generous pure white margins at least 12% of each cell on every side. Entire sheet PURE WHITE background, no visible grid lines, no panels, no labels, no letters, no text, no borders. Keep each illustration wholly within its allotted square without touching any edges. Draw HIGH-QUALITY, distinct, compact busts with bold clean silhouettes, limited palette only black ink and vermilion red, same scratchy linocut, screenprint halftone texture, original funny expressive face and expressive paws as in the reference. NO red circles behind. Make the different situations readable even as small icons.
TOP row left to right: (1) the cat reviewer proudly wearing a large laurel wreath on his head and showing off a red star medal on his chest, tiny sparkles. (2) the cat showered in red heart confetti, happily embracing a manuscript with a large red check mark. (3) stern cat wielding a large wooden stamp, striking a red X on a manuscript, action lines.
MIDDLE row left to right: (4) exhausted cat in center of two large red curved arrows chasing each other in a circle surrounded by flying papers. (5) smug cat pointing at a framed portrait of himself in a little crown. (6) burned-out cat collapsed face down asleep under a stack of paper, glasses askew, coffee spilled.
BOTTOM row left to right: (7) the cat nonchalantly carrying a briefcase walking away, looking over shoulder. (8) cat's huge round eyes shocked upon seeing a different older bespectacled gray professor cat with white moustache and mortarboard looming behind him. (9) the black reviewer cat cautiously peeking out of a half-open oversized paper envelope sealed in red wax, a tiny question mark above.
Each of the nine vignettes must be separated by substantial PURE WHITE empty space, positioned at exact centers of an evenly spaced three by three invisible grid. Pure white even gutters. No additional objects outside of cells.
```

### 稿件插图

```text
Use case: illustration-story. Draw a game sprite sheet of SIXTEEN small isolated ink-and-vermillion spot illustrations in a PERFECT square 4 columns by 4 rows invisible grid. For use as whimsical newspaper figures in a satirical illustrated science journal. Pure white (#ffffff) background and very generous white margins on all sides of each cell. No visible grid, no lines between items, no panels, no labels, no text, no typography or letters or captions. Exactly 16 little icons at the exact centers of equal cells. Each icon self-contained, fits inside 70 percent of the width and height of its small square cell. WHITE SPACE is important. Color palette pure black linework and vermilion red accent printed on pure white. Delightful vintage hand-drawn woodcut, Japanese retro editorial spot cartoons, little bits of hatching, minimal shadow. Bold clear silhouettes, tiny details, playful. Color balance about 65 percent black 35 percent vermilion. Do not include any additional subjects.
Row 1, left to right: 1 a black cat paw pressing a red key on a computer keyboard, 2 a steaming cup of instant noodles with chopsticks, 3 an open red umbrella in the rain, 4 a pile of thick books on a wooden chair.
Row 2: 5 a red mug with steaming hot coffee and two beans, 6 a twin-bell alarm clock ringing, 7 a pair of mismatched striped socks, 8 an office laser printer spitting out a sheet of paper.
Row 3: 9 whole striped watermelon next to a cut red watermelon wedge, 10 a smartphone with two overlapping message bubbles, 11 a cheeky pigeon with a little piece of bread, 12 a retro electric desk fan blowing wind.
Row 4: 13 a cratered full moon behind wisps of red cloud, 14 a slice of red strawberry cream cake on a plate, 15 a round fishbowl containing a single red goldfish, 16 a staircase with a red handrail.
Make sure each icon sits perfectly in the center of its 1/16 of the sheet with substantial clear white space to the left, right, above and below. No grid lines. Square artboard.
```
