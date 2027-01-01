# 無雙試演場 Warriors Demo

無雙系列風格的角色動作模組試演場。純靜態網頁（Three.js，無建置步驟），直接用 GitHub Pages 就能跑。

內建示範武將「破軍星君・玄戈」：傳統 N1–N6／C1–C6，加上衝刺、空中、空中蓄力與無雙亂舞。
小兵會圍上來，但不會攻擊；預設 90 名，可調 0–300。

## 開啟方式

- 線上：repo 的 **Settings → Pages → Deploy from a branch → `main` / `(root)`**。
- 本機：在專案根目錄執行 `python3 -m http.server`，開啟 <http://localhost:8000>。瀏覽器不允許直接雙擊 `index.html` 載入模組。

## 操作

| 動作 | 鍵鼠 |
|---|---|
| 移動／視角 | WASD／滑鼠（滾輪縮放、中鍵或 C 回正、方向鍵也可轉視角） |
| 通常攻擊 □／蓄力攻擊 △ | 左鍵或 J／右鍵或 K |
| 無雙亂舞 | 按住 F（或 L），放開出收招 |
| 跳躍／閃避／防禦 | 空白／Shift／Q |
| 直接出 C1–C6 | 1–6 |
| 小兵數量 −／＋ | `[`／`]`（標題畫面與動作實驗室也能調，會記住） |
| 動作實驗室 | Tab（暫停 P、逐格 O） |
| 角色鑑賞 | V |
| 重置雜兵／隱藏介面 | R／H |

動作實驗室可以看影格資料與時間軸、顯示判定、慢動作與逐格，並即時調整速度、範圍、傷害、頓幀、擊退、浮空，再匯出成 JSON。

網址參數：`?char=xuange` 指定角色、`?n=300` 雜兵數、`?q=2` 固定畫質倍率、`?fps` 顯示幀率、`?detail=1` 角色用最高細節（鑑賞或截圖用，預設 0.55）。

## 效能

- 畫質預設「自動」：掉幀時自動降低解析度，順了再慢慢升回來。動作實驗室開著時，小地圖下方會顯示幀率。
- 雜兵分近景與遠景兩級，鏡頭外的不畫；陰影由簡化替身投射，隔格更新。
- 地面、天空、火焰的雜訊是預先算好的貼圖。
- 新增特效時，盡量用 `life` 截短、把 `density` 調低，大面積半透明疊加最吃效能。載入時會自動移除特效裡的折射材質（它會讓整個場景多畫一次）。

## 專案結構

```
characters/            角色模組（每個角色的骨架、站姿、招式、外觀、台詞都獨立）
  index.js             角色名冊
  xuange/              完整範例，也是畫風基準
    index.js           角色資料與連段表
    skeleton.js        骨長、附加骨、是否雙持
    stance.js          待機、跑步、閃避、防禦、跳躍的站姿
    moves.js           所有招式（姿勢、判定、特效、鏡頭）
    lines.js           台詞文字與出現時機
    model.js  head.js  外觀、武器、布料、頭部
  licunxiao/           李存孝：模型與站姿（招式待補）
  liru/                李儒：投擲＋灌注系統範例；brews.js 是藥劑表
  muren/index.js       最小範本：矮壯比例、雙刀、三節尾巴（?char=muren）
src/look.js            畫風：明暗烘焙、手繪材質貼圖（布／甲／金／髮）、調色
src/facepaint.js       手繪臉部貼圖：膚色、眉形、眼影、唇色、法令等都是參數
src/worldpaint.js      場景手繪貼圖（泥地、石板、城磚、瓦、岩、遠山）
src/headkit.js         頭部雕塑工具（傳參數就能做新頭型）
src/bodykit.js         破布、血污、握拳手、可動五指手
src/shots.js           投擲物、藥劑灌注、殘留區域、連鎖電弧
src/troops.js          雜兵造型與手繪圖集
src/                   引擎：rig（骨架與 IK）、stance（預設站姿）、fighter（狀態機）、crowd、voice、modelkit（建模工具）…
vendor/three           three.js 0.187.0
vendor/vfx             00GameDevs VFX Library（全部 109 款）
```

## 新增角色

1. 複製 `characters/muren`（最小）或 `characters/xuange`（完整）成新資料夾。
2. 在 `characters/index.js` 登記，用 `?char=<id>` 開啟。
3. 遊戲中按 V 進入角色鑑賞，可以拖曳旋轉、滾輪貼近看細節、W/S 上下移動。

**骨架 `skeleton`**：可填欄位與預設值見 `src/rig.js` 的 `HUMAN`。`offhand: true` 會多出 `weapon2` 骨頭與姿勢欄位 `w2`；`extra` 可加尾巴、翅膀等附加骨，每根骨頭的名字會自動成為姿勢欄位（`[pitch, yaw, roll]`）。

**站姿 `stance`**：`base` 是基準站姿，招式最後寫 `{ t: 34, base: true }` 就會回到這裡。`idle`、`run`、`dodge`、`guard`、`air` 都是函式，沒寫的用 `src/stance.js` 的預設。連段長度由 `strings` 決定，普攻與 C 技幾段都可以，沒有無雙或空中技也能跑。

**台詞 `lines`**：鍵值是招式 id 或 `start`、`idle`、`officer`、`ko100`、`ko500`，值是一句或多句文字，`chance` 設定出現機率。無雙起手的台詞會用橫幅切入。

## 動作模組格式

時間單位是影格（60fps）。

```js
C2: {
  name: '搖光升', input: '□△', total: 52,
  chain: 30, jump: 22, dodge: 26,      // 最早可接招／跳躍取消／閃避取消
  trail: [9, 24],                      // 刀光區間
  keys: [ { t: 0, hip: [...], g: [...], w: [...] }, ... ],
  move: [[9, 18, 1.1]],                // 第 9–18 格前進 1.1 公尺
  hits: [{ f: [12, 20], shape: 'box', len: 3.6, wid: 3.4,
           dmg: 36, react: 'launch', kb: 1.4, up: 11, stop: 6 }],
  fx:   [{ f: 13, id: 'wind-vortex', opts: { size: 1.1 }, at: [0, 0, 1.8] }],
  cam:  [[14, 0.25]],                  // 鏡頭震動
}
```

**姿勢 `keys`**：只要描述「腳踩哪、手握哪、刀指哪」，四肢由 IK 求解。沒寫的欄位沿用上一個 key。角色面向 +Z，左手邊是 +X。

| 欄位 | 內容 |
|---|---|
| `hip` | 骨盆位移 x,y,z |
| `hr` `sp` `hd` | 骨盆、脊椎、頭的旋轉 pitch,yaw,roll（度） |
| `fl` `fr` | 左右腳 x,y,z,yaw,踮腳角度 |
| `g` | 右手握把位置 |
| `w` | 刀身方向 yaw,pitch，可以超過 360 度做迴旋；刃口會自動對準揮動方向 |
| `lh` / `lp` | 左手握柄位置（`null` 代表放開）／放開時的手部位置 |
| `pl` / `wb` | 左手放開時的掌心方向（`[0,-1,0]` ＝掌心朝下）／手腕彎曲角度（正值往掌心彎） |
| `fg` | 左手五指彎曲 `[拇指…小指]`，0 伸直、1 握緊；骨架需設 `fingers: true` |
| `ry` `up` | 整身旋轉／離地高度 |

**判定 `hits`**

| 欄位 | 內容 |
|---|---|
| `shape` | `arc`（`r`,`arc`）、`circle`（`r`,`z`）、`box`（`len`,`wid`,`z`） |
| `react` | `flinch` 硬直、`stun` 暈眩、`launch` 浮空、`blow` 擊飛、`juggle` 追擊 |
| `kb` `up` `stop` | 擊退（負值為吸入）、浮空力、頓幀 |
| `every` | 多段攻擊的間隔 |
| `fly` + `world` | 飛行道具：每秒前進公尺數，並固定在世界座標 |

**特效 `fx`**：`id` 填 `vendor/vfx/catalog.json` 裡任一款，會自動預載與預熱。其他欄位：`opts` 特效參數、`at` 位置、`follow` 跟隨角色、`skip` 快轉秒數、`life` 提早結束、`scale` 縮放、`turn` 旋轉。

其他：`mash` 連打延長、`loop` + `steer` 可移動的循環招、`freeze` 時停、`impact` 衝擊幀。

## 投擲與灌注（李儒用的系統，任何角色都能用）

角色的 `index.js` 加上 `brews`（藥劑表）後，招式就能使用：

```js
throws: [{ f: 18, d: 5.2, T: 0.42, side: 0, from: 'L', brew: 'load' }], // 第 18 格丟出；d 落點距離、T 飛行秒數、from 省略＝右手
infuse: [30, 'fire'],                 // 第 30 格把藥灌進瓶子
needLoad: true, fail: 'C1X',          // 沒灌注就改播 C1X
on: [[19, (S, f, m) => { ... }]],     // 任意影格執行自訂函式，S 是 src/shots.js 的 Shots
```

- `brew`：省略＝普通瓶、`'load'`＝灌注瓶、`'any'`＝隨機。落點會自動修正到前方最近的敵人，`free: 1` 關閉。
- 同一種藥重複灌注會疊濃度（最多三層），範圍、傷害、持續時間都會增加；灌別種藥會直接換掉。
- 藥劑的爆炸判定、特效、殘留區域都在 `characters/liru/brews.js`，改數值只動這個檔。
- 判定可以附加 `status`：`burn` 燃燒、`venom` 中毒（死亡會傳染）、`ice` 冰封，`dur` 為秒數。

## 素材與授權

- 特效：[00GameDevs VFX Library](https://github.com/00vchannel/00GameDevs-VFX-Library)（MIT，見 `vendor/vfx/LICENSE`、`NOTICE.md`）
- [three.js](https://threejs.org)（MIT）
- 字型：Noto Serif TC、Yuji Boku（SIL OFL 1.1，已裁切字集；介面若加入新的字，缺字會改用系統明體）
- 角色、場景、動作、音效皆由程式生成。本專案為個人作品，與 KOEI TECMO 無關。
