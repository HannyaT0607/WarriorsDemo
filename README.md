# 無雙試演場 Warriors Demo

無雙系列風格的角色動作模組試演場。純靜態網頁（Three.js，無建置步驟），直接用 GitHub Pages 就能跑。

內建示範武將「破軍星君・玄戈」：傳統 N1–N6／C1–C6，加上衝刺、空中、空中蓄力與無雙亂舞。
雜兵是兵俑大軍，會圍上來，但不會攻擊。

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
| 動作實驗室 | Tab（暫停 P、逐格 O） |
| 重置雜兵／隱藏介面 | R／H |

動作實驗室可以看影格資料與時間軸、顯示判定、慢動作與逐格，並即時調整速度、範圍、傷害、頓幀、擊退、浮空，再匯出成 JSON。

網址參數：`?char=xuange` 指定角色、`?n=300` 雜兵數、`?q=2` 畫質倍率。

## 專案結構

```
characters/            角色模組
  index.js             角色名冊
  xuange/index.js      角色資料與連段表
  xuange/moves.js      所有招式（姿勢、判定、特效、鏡頭）
  xuange/model.js      外觀、武器、布料
src/                   引擎：rig（IK）、fighter（狀態機）、crowd（雜兵）、vfx、world、hud、lab…
vendor/three           three.js 0.187.0
vendor/vfx             00GameDevs VFX Library（全部 109 款）
```

## 新增角色

1. 複製 `characters/xuange` 成新資料夾，改 `id`、名稱、`strings`（連段表）。
2. 改 `moves.js` 的招式，改 `model.js` 的外觀。
3. 在 `characters/index.js` 登記，用 `?char=<id>` 開啟。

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

## 素材與授權

- 特效：[00GameDevs VFX Library](https://github.com/00vchannel/00GameDevs-VFX-Library)（MIT，見 `vendor/vfx/LICENSE`、`NOTICE.md`）
- [three.js](https://threejs.org)（MIT）
- 字型：Noto Serif TC、Yuji Boku（SIL OFL 1.1，已裁切字集；介面若加入新的字，缺字會改用系統明體）
- 角色、場景、動作、音效皆由程式生成。本專案為個人作品，與 KOEI TECMO 無關。
