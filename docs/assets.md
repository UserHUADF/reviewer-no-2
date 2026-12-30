# 游戏资源

## 插画

两版共使用内置 ImageGen 生成六张原画，其中五张为正方形组图或封面，一张为横向组图。封面黑猫也是后续角色的参考。发布插画使用 WebP 编码，游戏按下表在本地加载。

| 资源 | 内容与用法 |
| --- | --- |
| [cover.webp](../assets/cover.webp) | 封面的黑猫审稿人 |
| [figures.webp](../assets/figures.webp) | 4 × 4 稿件配图，顺序对应 `src/papers.js` |
| [portraits.js](../assets/portraits.js) | 3 × 3 结局和信件插画，WebP 以数据网址保存在脚本内，供图鉴和离线结局卡共用。裁切坐标见 `src/view.js` |
| [stories.webp](../assets/stories.webp) | 第二版的 6 次初遇和 6 种后续，4 列 × 3 行，1448 × 1086 |
| [incidents.webp](../assets/incidents.webp) | 第二版的 9 种插曲，3 × 3，1254 × 1254 |
| [moods.js](../assets/moods.js) | 第二版的 3 张黑猫表情、4 幅结局和 2 种休息插图，3 × 3，1254 × 1254，供页面和离线结局卡共用 |
| [favicon.svg](../assets/favicon.svg)、[grain.svg](../assets/grain.svg) | 本地矢量图标和纸张纹理 |

## 字体

标题采用 [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc) 字重 900 的本地 [WOFF 子集](../assets/headline.woff)，只保留游戏需要的字形。版权与分发条款见 [SIL Open Font License 1.1](../assets/OFL.txt)。正文使用设备的系统字体。

## 音效

使用 Sound 生成一段办公桌拟音，取其中的短促纸笔摩擦、盖章声和提示铃，分别剪辑、调整音量并淡出，导出为 24 kHz 单声道 PCM WAV。可在游戏右上角关闭。原始录音和生成状态文件不随仓库分发。

- [纸笔声](../assets/paper.wav)
- [盖章声](../assets/stamp.wav)
- [来信铃](../assets/bell.wav)

## 插画生成提示词

以下为内置 ImageGen 使用的最终提示词。封面和稿件插图从文字生成。结局与来信、第二版的遭遇和表情等沿用黑猫的角色参考。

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

### 初遇与后续

```text
Use case: illustration-story. The reference is ONLY for the character and the style of printing. Create a new landscape 4:3 aspect ratio SPRITE SHEET of twelve separate funny editorial pen-and-ink spot illustrations for a satirical game about being a reviewer at an academic journal. A precisely aligned invisible grid of FOUR EQUAL COLUMNS by THREE EQUAL ROWS of 12 square cells. Each of twelve drawings occupies about 76% of its own cell, compact and centered with unprinted white margins of at least 10% ON EVERY SIDE of its imaginary cell so no drawing touches its neighbors. Solid pure WHITE #ffffff background, NO visible lines of the grid. NO labels, no letters, no words, no numbers, no typography or speech balloons. Each illustration is a different moment with the original spectacled black tuxedo cat reviewer, whiskers and white muzzle, red necktie and round black spectacles. Witty lively linocut illustration in scratchy etched black ink and flat spot vermilion-red only. Emphasize character expressions and clearly identifiable props. Absolutely no background color, no disks.
Top row four scenes from left: (1) smaller orange tabby kitten popping out of a slotted red wooden postbox, the black reviewer cat peers at it in surprise. (2) reviewer cat hesitantly leaning towards an old desk microphone offered by a little pigeon with headphones. (3) the cat struggling to pull a long wrinkled paper out of a jammed photocopier. (4) cat studying by the light of a small red desk lamp, everything else is white.
Second row four scenes from left: (5) cat sniffs a letter in an envelope with an unusual red wax seal. (6) cat opens a red lunchbox with a boiled egg and fish inside, question mark above head. (7) tiny orange tabby kitten sleeping in paper in a cardboard box in front of black cat who stamps a little red paw print. (8) black cat now happily hosting a show on vintage campus radio with red headphones and microphone and a little pigeon assistant.
Bottom row four scenes from left: (9) cat proudly holding up a little folded newspaper with a red fish picture, above a stack of fresh papers. (10) cat and an earnest little round gray student mouse sharing the light of the red desk lamp and reading notes together. (11) cheerful postman pigeon in a red cap handing cat a red-striped envelope. (12) black cat sharing steaming red bowls of noodle soup at a picnic table with a tiny gray mouse.
Make each compact scene clearly different and readable, no overflow across cells. Maximal visual quality for a professional retro newspaper comic. No airbrushing, no 3D, no frames or borders, nothing cut off.
```

### 编辑部插曲

```text
Use case illustration-story. Create a new SQUARE 3 by 3 sprite sheet with nine NEW self-contained funny spot scenes for a satirical peer review game. Use the reference ONLY to match its protagonist, the academic black tuxedo cat with white muzzle, pointed furry ears, round black glasses, red necktie, and its classic scratchy linocut style. Inked in deep black and a limited spot ink of bright vermilion red on a pure solid WHITE #fff background. Precise three columns and three rows of equal invisible square cells. Each scene must form a single compact vignette centered on the center of its imaginary square cell, occupying 75-80% of it, with very generous totally white margins on every side. Essential that NO object touches a neighboring cell. Leave clear uninterrupted white space between them. No visible grid, no panels, NO words text or numbers ANYWHERE. No red disk backgrounds.
Row one left: A smug black cat reviewer looks at a framed mirror in which he sees himself wearing a large red crown. Center: the cat perplexed by a crazy contraption, a mechanical hand tickling a watermelon with a feather, whimsical. Right: head drooping, cat watches a small red raincloud over a crumpled paper, his whiskers dripping.
Row two left: the cat juggling a big red alarm clock and a heap of loose manuscripts, racing the deadline. Center: the cat surprised at an enormous bouquet of red roses made out of paper. Right: disgruntled cat in an aviator cap surrounded by three paper airplanes each with one bright red cross on it.
Row three left: a large endless accordion-folded letter unrolls at the feet of a flabbergasted black cat. Center: the reviewer with a magnifying glass inspecting files pulled from a red filing cabinet. Right: two cats, our black reviewer and a gray reviewer, argue over one paper, with a red check mark and a red X above them.
Expressive, delightful, highly readable subjects. Perfect loose natural hatching and halftone accents like the reference, pure white empty gaps. 9 separate illustrations exactly in a perfect 3 by 3 grid. Keep each isolated. No readable letters, no frames, no watermarks, no type.
```

### 心情、休息与新结局

```text
Use case: illustration-story. Art for the second edition of a Chinese comic game about peer review. Use the attached illustration ONLY for character and print-style reference. Produce one SQUARE 3 by 3 sprite sheet of nine distinct new isolated book illustrations, on a perfectly white #fff background. EXACTLY THREE ROWS AND THREE COLUMNS OF EQUAL SQUARE CELLS. No visible borders, dividers, letters, labels or text anywhere. Each drawing is centered in one ninth of the sheet, at the center of each imaginary cell. Allow unprinted white margins of 10% of the cell on all sides. Nine separate clean, readable silhouettes, no objects touching across cells. NO backdrop, no red disks. Art style: reference's witty black ink linocut with sharp scratchy hatching, clever use of vermilion red, bright white highlights. Keep the same expressive fluffy black tuxedo cat reviewer, small white muzzle, red necktie, thin round black glasses, distinctly black forehead. Match character and printing, NOT the poses or composition. Each face is large and clear.
TOP ROW THREE HEAD PORTRAITS showing different emotional states. The portraits should read even at small size. Left: exhausted frustrated cat, downcast eyes, ears flat, a small messy red scribble cloud over his head. Center: neutral and attentive, typical dry slightly unimpressed cat in round glasses. Right: radiant delighted cat smiling with eyes closed, red blush, tiny red sparkles.
MIDDLE ROW THREE full, charming ending portraits. Left: black reviewer cat hugging an even smaller striped orange-and-ivory kitten wearing a little red bow, the two happily reviewing a paper together. Center: black reviewer wears big bright red studio headphones, leaning toward a chunky vintage broadcast microphone, stars. Right: the reviewer peacefully whistling and riding a small red vintage bike home, sunlight and a few leaves, simple compact side view.
BOTTOM ROW THREE more vignettes. Left: grouchy reviewer sitting with arms folded, a thundercloud and bright red jagged lightning over his head, a broken red pencil on the ground. Center: reviewer holding a large steaming red cup with both paws and smelling the coffee, eyes closed. Right: reviewer curled up asleep on a red cushion with a little book covering his eyes.
Pure white margins between all the images. No rectangular crops, no background shadow, no text, no tables, no frames, no signatures. Equal cell spacing and clean white space between subjects is vital for the game's layout.
```
