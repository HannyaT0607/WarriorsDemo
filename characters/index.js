// 每個角色一個資料夾，骨架、站姿、招式、外觀、台詞各自獨立。
// 新增角色：複製 characters/muren（最小範本）或 xuange（完整範例），改好後在這裡登記。
// 網址加上 ?char=<id> 就能指定角色。
import xuange from './xuange/index.js';
import liru from './liru/index.js';
import licunxiao from './licunxiao/index.js';
import muren from './muren/index.js';
export const roster = { xuange, licunxiao, liru, muren };
