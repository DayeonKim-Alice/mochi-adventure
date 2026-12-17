/* 모찌의 우주 대모험 — 번역 (한국어 · English · 中文 · 日本語)
   게임 코드는 한국어 글자를 그대로 쓰고, 화면에 그릴 때 이 표에서 바꿔 그려요.
   표에 없는 글자는 한국어 그대로 보여요.  배열 순서: [English, 中文(简体), 日本語] */
(function () {
  const LANGS = ['ko', 'en', 'zh', 'ja'];
  const NAMES = { ko: '한국어', en: 'English', zh: '中文', ja: '日本語' };
  const FONTS = {
    ko: '"Jua","Malgun Gothic","맑은 고딕","Apple SD Gothic Neo",sans-serif',
    en: '"Jua","Segoe UI","Arial Rounded MT Bold","Helvetica Neue",Arial,sans-serif',
    zh: '"Microsoft YaHei","微软雅黑","PingFang SC","Noto Sans SC","Hiragino Sans GB",sans-serif',
    ja: '"Yu Gothic UI","Yu Gothic","Meiryo","メイリオ","Hiragino Sans","Noto Sans JP",sans-serif',
  };

  /* ---------- 그대로 바꾸는 글자 ---------- */
  const D = {
    // 이름
    '모찌': ['Mochi', '麻糬', 'モッチ'],
    '블루': ['Blue', '小蓝', 'ブルー'],
    '별이': ['Starry', '小星', 'ホシ'],
    '엄마': ['Mom', '妈妈', 'ママ'],
    '아빠': ['Dad', '爸爸', 'パパ'],
    '정찰 로봇 삐삐': ['Scout Robot Beepy', '侦察机器人哔哔', 'ていさつロボ ピピ'],
    '꼬마 UFO 뿅뿅': ['Little UFO Pew-Pew', '小小UFO啾啾', 'ちびUFO ピュンピュン'],
    '우주 해파리 몽실': ['Space Jelly Puffy', '宇宙水母绵绵', 'うちゅうクラゲ フワリ'],
    '운석 골렘 쿵쿵': ['Meteor Golem Thud', '陨石魔像咚咚', 'いんせきゴーレム ドンドン'],
    '외계 대왕 주르': ['Alien King Zurr', '外星大王祖尔', 'うちゅう大王ズール'],
    '몽글몽글 마을': ['Fluffy Village', '软绵绵小镇', 'ふわふわ村'],
    '무지개 하늘': ['Rainbow Sky', '彩虹天空', 'にじの空'],
    '달나라': ['Moonland', '月亮国', 'お月さま'],
    '별사탕 은하': ['Star Candy Galaxy', '星星糖银河', 'こんぺいとう銀河'],
    '쿠르릉 행성': ['Planet Rumble', '轰隆星球', 'ゴロゴロ星'],
    '별빛 달리기': ['Starlight Run', '星光奔跑', 'ほしぞらラン'],
    '모찌의': ["Mochi's", '麻糬的', 'モッチの'],
    '우주 대모험': ['Space Adventure', '宇宙大冒险', 'うちゅう大冒険'],

    // 상점·업그레이드
    '최대 하트': ['Max Hearts', '最大爱心', 'さいだいハート'],
    '하트 공격력': ['Heart Power', '爱心攻击力', 'ハート攻撃力'],
    '스킬 쿨타임': ['Skill Cooldown', '技能冷却', 'スキル待ち時間'],
    '별사탕 자석': ['Candy Magnet', '星星糖磁铁', 'こんぺいとうマグネット'],
    '별사탕 보너스': ['Candy Bonus', '星星糖加成', 'こんぺいとうボーナス'],
    '업그레이드 상점': ['Upgrade Shop', '升级商店', 'アップグレードショップ'],
    '업그레이드': ['Upgrades', '升级', 'アップグレード'],
    '별사탕 충전': ['Get Star Candy', '充值星星糖', 'こんぺいとうを買う'],
    '돌아가기': ['Back', '返回', 'もどる'],
    '상점': ['Shop', '商店', 'ショップ'],
    '스토어 앱 전용': ['Store app only', '仅限商店应用', 'ストアアプリ限定'],
    '별사탕 한 줌': ['Handful of Candy', '一把星星糖', 'こんぺいとう ひとつかみ'],
    '별사탕 한 봉지': ['Bag of Candy', '一袋星星糖', 'こんぺいとう ひとふくろ'],
    '별사탕 한 상자': ['Box of Candy', '一盒星星糖', 'こんぺいとう ひとはこ'],
    '+20% 보너스': ['+20% Bonus', '+20% 加赠', '+20% ボーナス'],
    '+60% 보너스': ['+60% Bonus', '+60% 加赠', '+60% ボーナス'],
    '결제 중…': ['Paying…', '支付中…', '支払い中…'],
    '구매': ['Buy', '购买', '買う'],
    '결제가 취소되었어요': ['Payment was cancelled', '支付已取消', '支払いがキャンセルされました'],
    '결제는 Microsoft 계정으로 안전하게 진행돼요. 산 별사탕은 바로 들어와요.': ['Payment is handled safely by your Microsoft account. Star Candy arrives right away.', '通过 Microsoft 账户安全支付。购买的星星糖会立即到账。', '支払いは Microsoft アカウントで安全に行われます。買ったこんぺいとうはすぐに届きます。'],
    'Microsoft Store에서 설치한 앱에서만 구매할 수 있어요.': ['You can only buy in the app installed from the Microsoft Store.', '只能在从 Microsoft Store 安装的应用中购买。', 'Microsoft Store からインストールしたアプリでのみ購入できます。'],
    '브라우저에서는 살 수 없어요. Microsoft Store에서 설치한 앱으로 열어 주세요.': ["You can't buy in a browser. Please open the app installed from the Microsoft Store.", '浏览器中无法购买。请打开从 Microsoft Store 安装的应用。', 'ブラウザでは購入できません。Microsoft Store からインストールしたアプリで開いてください。'],
    'Store 결제 기능을 찾지 못했어요. Edge를 최신으로 업데이트하고 다시 켜 주세요.': ["Couldn't find Store payments. Please update Edge to the latest version and restart.", '找不到 Store 支付功能。请将 Edge 更新到最新版本后重新打开。', 'Store の支払い機能が見つかりません。Edge を最新に更新してから開き直してください。'],
    '상품 정보를 아직 받지 못했어요. 잠시 뒤 다시 열어 주세요.': ["Couldn't load the products yet. Please try again in a moment.", '暂时未能获取商品信息。请稍后再试。', '商品情報をまだ受け取れていません。少ししてからもう一度開いてください。'],
    'Store 결제 연결에 실패했어요. 잠시 뒤 다시 열어 주세요.': ["Couldn't connect to Store payments. Please try again in a moment.", '连接 Store 支付失败。请稍后再试。', 'Store の支払いに接続できませんでした。少ししてからもう一度開いてください。'],
    'Store에 연결하는 중…': ['Connecting to the Store…', '正在连接 Store…', 'Store に接続中…'],
    'Microsoft Store에서 설치한 앱에서만 구매할 수 있어요. (지금은 미리보기)':['You can only buy in the app installed from the Microsoft Store. (Preview)', '只能在从 Microsoft Store 安装的应用中购买。（当前为预览）', 'Microsoft Store からインストールしたアプリでのみ購入できます。（いまはプレビュー）'],
    '뽑기(랜덤 아이템)는 없어요 · 별사탕은 게임 안에서만 쓸 수 있어요 · 보호자의 허락을 받고 구매하세요': ['No loot boxes · Star Candy can only be used in the game · Ask a parent before buying', '没有抽奖（随机道具）· 星星糖只能在游戏内使用 · 购买前请征得家长同意', 'ガチャ（ランダムアイテム）はありません · こんぺいとうはゲームの中だけで使えます · 買う前におうちの人に聞いてね'],
    '사용 완료': ['Used', '已使用', '使用済み'],
    '제품 ID': ['Product ID', '商品 ID', '商品 ID'],

    // 스킬 이름
    '하트': ['Heart', '爱心', 'ハート'],
    '보호막': ['Shield', '护盾', 'バリア'],
    '대시': ['Dash', '冲刺', 'ダッシュ'],
    '별똥별': ['Shooting Star', '流星', 'ながれ星'],

    // 랭크
    '아이언': ['Iron', '黑铁', 'アイアン'],
    '브론즈': ['Bronze', '青铜', 'ブロンズ'],
    '실버': ['Silver', '白银', 'シルバー'],
    '골드': ['Gold', '黄金', 'ゴールド'],
    '플래티넘': ['Platinum', '铂金', 'プラチナ'],
    '에메랄드': ['Emerald', '翡翠', 'エメラルド'],
    '다이아몬드': ['Diamond', '钻石', 'ダイヤモンド'],
    '마스터': ['Master', '大师', 'マスター'],
    '그랜드마스터': ['Grandmaster', '宗师', 'グランドマスター'],
    '챌린저': ['Challenger', '王者', 'チャレンジャー'],

    // 코스 이름·이벤트
    '돌풍': ['Gusts', '狂风', 'とっぷう'],
    '운석우': ['Meteor Shower', '流星雨', 'いんせきの雨'],
    '화분 낙하': ['Falling Pots', '花盆坠落', 'うえきばち落下'],
    '번개': ['Lightning', '闪电', 'かみなり'],
    '쾌속': ['Speed Up', '高速', 'スピードアップ'],
    '적 대행진': ['Enemy Parade', '敌人大游行', 'てきの大行進'],
    '저중력': ['Low Gravity', '低重力', '低重力'],
    '골목 질주': ['Alley Dash', '小巷疾驰', 'ろじうら ダッシュ'],
    '땅속 기습': ['Underground Ambush', '地下突袭', '地中からの奇襲'],
    '지붕 위 추격': ['Rooftop Chase', '屋顶追击', 'やねの上の追跡'],
    '보스전': ['Boss Battle', '首领战', 'ボス戦'],
    '구름 징검다리': ['Cloud Stepping Stones', '云朵跳石', '雲の飛び石'],
    '번개 구름': ['Thunder Clouds', '雷云', 'かみなり雲'],
    '저중력 달 표면': ['Low-Gravity Moon', '低重力月面', '低重力の月面'],
    '운석 폭풍': ['Meteor Storm', '陨石风暴', 'いんせきの嵐'],
    '레이저 성운': ['Laser Nebula', '激光星云', 'レーザー星雲'],
    '소행성대': ['Asteroid Belt', '小行星带', '小惑星帯'],
    '외계 정글': ['Alien Jungle', '外星丛林', 'うちゅうジャングル'],
    '모선 침투': ['Mothership Raid', '潜入母舰', '母船せんにゅう'],
    '무한 모드': ['Endless Mode', '无尽模式', 'エンドレスモード'],
    '무한 모드 🔒': ['Endless Mode 🔒', '无尽模式 🔒', 'エンドレスモード 🔒'],
    '랜덤 코스': ['Random Courses', '随机路线', 'ランダムコース'],

    // 진행 중 안내
    '우주 달리기! 챌린저까지 가 보자!': ['Space run! Let\'s reach Challenger!', '宇宙奔跑！冲向王者吧！', 'うちゅうラン！チャレンジャーを目指そう！'],
    '가시 사탕은 점프로 피해요! (스페이스 / ↑)': ['Jump over spiky candy! (Space / ↑)', '跳过尖刺糖果！（空格 / ↑）', 'トゲトゲあめはジャンプでよけよう！（スペース / ↑）'],
    '구멍이다! 공중에서 한 번 더 누르면 2단 점프!': ['A hole! Press again in the air to double jump!', '有坑！在空中再按一次就能二段跳！', '穴だ！空中でもう一回押すと2段ジャンプ！'],
    '슬라임은 머리를 밟거나 Q 하트로 물리쳐요!': ['Stomp slimes or shoot them with Q hearts!', '踩史莱姆的头，或用 Q 爱心打倒它！', 'スライムは頭をふむか Q ハートでやっつけよう！'],
    '막대 사탕은 ↓ 슬라이드로 빠져나가요!': ['Slide under lollipops with ↓!', '用 ↓ 滑铲从棒棒糖下面钻过去！', 'ぼうつきキャンディは ↓ スライディングでくぐろう！'],
    '발판 위 별사탕을 노려 봐요!': ['Grab the Star Candy on the platforms!', '去拿平台上的星星糖吧！', '足場の上のこんぺいとうをねらおう！'],
    '땅이 들썩들썩! 밑에서 적이 튀어나와요!': ['The ground is shaking! Enemies pop up from below!', '地面在晃动！敌人会从下面冒出来！', '地面がぐらぐら！下から敵が飛び出すよ！'],
    '박쥐별이 날아와요! 낮게 오면 슬라이드, 높게 오면 점프 금지!': ['Bat stars incoming! Slide if low, don\'t jump if high!', '蝙蝠星飞来了！低飞就滑铲，高飞就别跳！', 'コウモリ星が来るよ！低いとスライディング、高いとジャンプ禁止！'],
    '통통 슬라임! 뛰어오를 때 밑으로 지나가거나 밟아요!': ['Bouncy slime! Pass under it while it jumps, or stomp it!', '弹弹史莱姆！趁它跳起时从下面过，或者踩它！', 'ぴょんぴょんスライム！はねた時に下を通るか、ふもう！'],
    '레이저 문! 파란 줄 높이가 바뀌어요. 보고 점프·슬라이드!': ['Laser gate! The blue line moves. Watch it, then jump or slide!', '激光门！蓝线高度会变化。看准了跳或滑铲！', 'レーザーゲート！青い線の高さが変わるよ。見てジャンプ・スライディング！'],
    '포탑이 총알을 쏴요! 밟거나 Q로 부숴요!': ['Turrets shoot! Stomp them or break them with Q!', '炮台会开火！踩它或用 Q 打坏它！', 'ほうだいが弾をうつよ！ふむか Q でこわそう！'],
    '굴러오는 바위! 점프로 넘어요!': ['A rolling rock! Jump over it!', '滚来的石头！跳过去！', '転がる岩！ジャンプでこえよう！'],
    '바닥에 빨간 표시! 뭔가 떨어져요. 떨어진 건 점프로 넘어요!': ['Red mark on the ground! Something is falling. Jump over what lands!', '地上有红色标记！有东西要掉下来。落地后跳过去！', '地面に赤いしるし！何か落ちてくるよ。落ちたものはジャンプでこえよう！'],
    '번개는 공중에 떠 있어요! ↓ 슬라이드로 번개 밑을 기어서 지나가요!': ['The lightning floats in the air! Slide (↓) to crawl under it!', '闪电飘在空中！按 ↓ 滑铲，从闪电下面钻过去！', 'かみなりは空中にうかんでいるよ！↓スライドで下をくぐろう！'],
    '클리어! 엄마 아빠에게 한 걸음 더!': ['Clear! One step closer to Mom and Dad!', '通关！离爸爸妈妈又近了一步！', 'クリア！ママとパパにまた一歩近づいた！'],
    '2페이즈! 새로운 공격이 나와요!': ['Phase 2! New attacks are coming!', '第二阶段！新的攻击来了！', 'フェーズ2！新しい攻撃が来るよ！'],
    '최후의 발악! 공격이 쉴 틈 없이 와요!': ['Last stand! Attacks come nonstop!', '最后挣扎！攻击接连不断！', 'さいごの悪あがき！攻撃がどんどん来るよ！'],
    '앗…!': ['Oops…!', '哎呀…！', 'あっ…！'],
    '슬라이드': ['Slide', '滑铲', 'スライド'],
    '점프': ['Jump', '跳跃', 'ジャンプ'],
    '스페이스/↑ 점프   ↓ 슬라이드   Q 하트   H 설명서': ['Space/↑ Jump   ↓ Slide   Q Heart   H Guide', '空格/↑ 跳跃   ↓ 滑铲   Q 爱心   H 说明', 'スペース/↑ ジャンプ   ↓ スライド   Q ハート   H せつめい'],
    '일시정지': ['Paused', '暂停', '一時停止'],
    '계속하기': ['Continue', '继续', 'つづける'],
    '다시하기': ['Retry', '重来', 'もう一度'],
    '지도로': ['To Map', '回到地图', 'マップへ'],
    '지도': ['Map', '地图', 'マップ'],
    'M: 소리 켜기/끄기 · H: 설명서': ['M: Sound on/off · H: Guide', 'M：声音开/关 · H：说明', 'M：音 オン/オフ · H：せつめい'],
    '최고 기록!': ['New Record!', '新纪录！', '最高記録！'],
    '별빛 달리기 끝!': ['Starlight Run Over!', '星光奔跑结束！', 'ほしぞらラン おわり！'],
    '엄마 아빠를 구했어요!': ['You saved Mom and Dad!', '救出了爸爸妈妈！', 'ママとパパを助けたよ！'],
    '스테이지 클리어!': ['Stage Clear!', '关卡通过！', 'ステージクリア！'],
    '아쉬워요…': ['So close…', '好可惜…', 'ざんねん…'],
    '상점에서 하트와 공격력을 강화해 보세요!': ['Power up your hearts and attack in the Shop!', '去商店强化爱心和攻击力吧！', 'ショップでハートと攻撃力を強くしよう！'],
    '다시 달리기': ['Run Again', '再跑一次', 'もう一度走る'],
    '다음 ▶': ['Next ▶', '下一关 ▶', 'つぎへ ▶'],
    '완료': ['Done', '完成', 'おわり'],

    // 지도·타이틀
    '이어하기': ['Continue', '继续游戏', 'つづきから'],
    '시작하기': ['Start', '开始游戏', 'はじめる'],
    '스페이스 / Enter': ['Space / Enter', '空格 / Enter', 'スペース / Enter'],
    '설명서': ['Guide', '说明书', 'せつめい書'],
    '한 번 더 누르면 초기화': ['Press again to reset', '再按一次即重置', 'もう一度押すとリセット'],
    '데이터 초기화': ['Reset Data', '重置数据', 'データ リセット'],
    '건너뛰기 ▶▶': ['Skip ▶▶', '跳过 ▶▶', 'スキップ ▶▶'],
    '클리어! 다시 하며 별사탕 모으기': ['Cleared! Play again to collect candy', '已通关！再玩一次收集星星糖', 'クリア！もう一度あそんでこんぺいとう集め'],
    '아직 깨지 않은 스테이지': ['Not cleared yet', '还没通关的关卡', 'まだクリアしていないステージ'],
    '출발! ▶': ['Go! ▶', '出发！▶', 'しゅっぱつ！▶'],
    '닫기': ['Close', '关闭', 'とじる'],

    // 설명서
    '조작 · 스킬': ['Controls · Skills', '操作 · 技能', 'そうさ · スキル'],
    '점프  (↑ / Z)': ['Jump  (↑ / Z)', '跳跃  (↑ / Z)', 'ジャンプ  (↑ / Z)'],
    '공중에서 한 번 더 누르면 2단 점프! 구멍과 높은 장애물을 넘어요.': ['Press again in the air to double jump! Clears holes and tall obstacles.', '在空中再按一次可以二段跳！越过坑洞和高障碍。', '空中でもう一回押すと2段ジャンプ！穴や高いしょうがいぶつをこえられるよ。'],
    '슬라이드  (S)': ['Slide  (S)', '滑铲  (S)', 'スライド  (S)'],
    '누르고 있으면 낮게 미끄러져요. 공중에서 누르면 빠르게 착지!': ['Hold to slide low. Press in the air to drop down fast!', '按住就会低身滑行。在空中按下可以快速落地！', '押しているあいだ低くすべるよ。空中で押すとすばやく着地！'],
    'Q · 하트 발사  (J)': ['Q · Heart Shot  (J)', 'Q · 发射爱心  (J)', 'Q · ハート発射  (J)'],
    '앞으로 하트를 쏴서 적과 보스를 공격해요. 쿨타임 0.4초. 보스 쪽으로 따라가요.': ['Shoot hearts forward at enemies and bosses. Cooldown 0.4s. Hearts home in on the boss.', '向前发射爱心攻击敌人和首领。冷却 0.4 秒。会追向首领。', '前にハートをうって敵やボスを攻撃。待ち時間 0.4秒。ボスの方へ飛んでいくよ。'],
    'W · 블루의 리본 보호막  (K)': ['W · Blue\'s Ribbon Shield  (K)', 'W · 小蓝的蝴蝶结护盾  (K)', 'W · ブルーのリボンバリア  (K)'],
    '3.5초 동안 모든 공격·레이저를 막고, 부딪힌 적은 물리쳐요. 쿨타임 14초.': ['Blocks all attacks and lasers for 3.5s and defeats enemies you bump. Cooldown 14s.', '3.5 秒内挡住所有攻击和激光，撞到的敌人会被打倒。冷却 14 秒。', '3.5秒間すべての攻撃とレーザーをふせぎ、ぶつかった敵をやっつけるよ。待ち時間 14秒。'],
    'E · 무지개 대시  (L)': ['E · Rainbow Dash  (L)', 'E · 彩虹冲刺  (L)', 'E · にじダッシュ  (L)'],
    '0.75초 동안 1.8배 속도로 무적 돌진! 공중에서 쓰면 수평으로 날아 구멍도 건너요. 쿨타임 10초.': ['Invincible charge at 1.8× speed for 0.75s! In the air you fly straight across holes. Cooldown 10s.', '0.75 秒内以 1.8 倍速度无敌冲刺！在空中使用会水平飞行，能越过坑洞。冷却 10 秒。', '0.75秒間 1.8倍の速さでむてき突進！空中で使うとまっすぐ飛んで穴もこえられるよ。待ち時間 10秒。'],
    'R · 별이의 별똥별  (;)': ['R · Starry\'s Shooting Star  (;)', 'R · 小星的流星  (;)', 'R · ホシのながれ星  (;)'],
    '화면의 적·총알을 모두 지우고 보스에게 큰 피해(공격력×10). 쿨타임 22초. 1월드 클리어 후 해금.': ['Clears all enemies and bullets on screen and hits the boss hard (power ×10). Cooldown 22s. Unlocks after World 1.', '清除画面上所有敌人和子弹，并对首领造成大量伤害（攻击力×10）。冷却 22 秒。通过第 1 世界后解锁。', '画面の敵と弾をぜんぶ消して、ボスに大ダメージ（攻撃力×10）。待ち時間 22秒。ワールド1クリアで解放。'],
    '일시정지 (P) · 소리 (M) · 설명서 (H)': ['Pause (P) · Sound (M) · Guide (H)', '暂停 (P) · 声音 (M) · 说明 (H)', '一時停止 (P) · 音 (M) · せつめい (H)'],
    '상점에서 체력·공격력·쿨타임 감소·자석·별사탕 보너스를 업그레이드할 수 있어요.': ['In the Shop you can upgrade hearts, power, cooldown, magnet and candy bonus.', '在商店可以升级爱心、攻击力、冷却缩短、磁铁和星星糖加成。', 'ショップでハート・攻撃力・待ち時間・マグネット・こんぺいとうボーナスを強化できるよ。'],
    '적 · 장애물': ['Enemies · Obstacles', '敌人 · 障碍', '敵 · しょうがいぶつ'],
    '슬라임': ['Slime', '史莱姆', 'スライム'],
    '밟거나 Q로 물리쳐요.': ['Stomp it or hit it with Q.', '踩它或用 Q 打倒。', 'ふむか Q でやっつけよう。'],
    '땅속 기습 (1-1, 5-1)': ['Underground Ambush (1-1, 5-1)', '地下突袭 (1-1, 5-1)', '地中からの奇襲 (1-1, 5-1)'],
    '땅이 들썩이면 아래서 튀어나와요! 높이 떴을 땐 밑으로 지나가요.': ['When the ground shakes, it pops up! Pass under it when it\'s high.', '地面晃动时会从下面冒出！它跳高时从下面通过。', '地面がゆれたら下から飛び出すよ！高く上がったら下を通ろう。'],
    '통통 슬라임 (3-1)': ['Bouncy Slime (3-1)', '弹弹史莱姆 (3-1)', 'ぴょんぴょんスライム (3-1)'],
    '계속 뛰어요. 뛰는 틈에 지나가거나 밟아요.': ['It keeps bouncing. Slip past between bounces or stomp it.', '它一直在跳。趁跳起的空隙通过或踩它。', 'ずっとはねているよ。すきまを通るか、ふもう。'],
    '박쥐별 (2-2, 4-1)': ['Bat Star (2-2, 4-1)', '蝙蝠星 (2-2, 4-1)', 'コウモリ星 (2-2, 4-1)'],
    '낮게 오면 슬라이드, 높게 오면 점프 금지!': ['Slide if it\'s low, don\'t jump if it\'s high!', '低飞就滑铲，高飞就别跳！', '低いとスライディング、高いとジャンプ禁止！'],
    '포탑 (5-2)': ['Turret (5-2)', '炮台 (5-2)', 'ほうだい (5-2)'],
    '높고 낮은 총알을 쏴요. 밟거나 Q로 부숴요.': ['Fires high and low shots. Stomp it or break it with Q.', '会发射高低子弹。踩它或用 Q 打坏。', '高い弾と低い弾をうつよ。ふむか Q でこわそう。'],
    '굴러오는 바위 (3-2, 4-2)': ['Rolling Rock (3-2, 4-2)', '滚石 (3-2, 4-2)', '転がる岩 (3-2, 4-2)'],
    '마주 굴러와요. 점프로 넘거나 Q!': ['Rolls toward you. Jump over it or use Q!', '迎面滚来。跳过去或用 Q！', 'こっちに転がってくるよ。ジャンプでこえるか Q！'],
    '가시 · 떨어진 돌': ['Spikes · Fallen Rocks', '尖刺 · 落石', 'トゲ · 落ちた石'],
    '점프로 넘어요. 낙하물은 땅에 박혀 가시가 돼요.': ['Jump over them. Falling things stick in the ground and become spikes.', '跳过去。掉下来的东西会插进地面变成尖刺。', 'ジャンプでこえよう。落ちてきたものは地面にささってトゲになるよ。'],
    '막대 사탕': ['Lollipop', '棒棒糖', 'ぼうつきキャンディ'],
    '위에서 내려와요. 슬라이드로 통과!': ['Comes down from above. Slide under it!', '从上面落下。滑铲通过！', '上からおりてくるよ。スライディングでくぐろう！'],
    '레이저 문 (4-1, 5-2)': ['Laser Gate (4-1, 5-2)', '激光门 (4-1, 5-2)', 'レーザーゲート (4-1, 5-2)'],
    '파란 줄 높이가 바뀌어요. 아래면 점프, 위면 슬라이드.': ['The blue line changes height. Jump if low, slide if high.', '蓝线高度会变化。在下面就跳，在上面就滑铲。', '青い線の高さが変わるよ。下ならジャンプ、上ならスライディング。'],
    '움직이는 발판 (2-1)': ['Moving Platform (2-1)', '移动平台 (2-1)', '動く足場 (2-1)'],
    '위아래로 움직여요. 밑은 구멍이니 타이밍 맞춰 착지!': ['Moves up and down. There\'s a hole below, so time your landing!', '会上下移动。下面是坑，看准时机落地！', '上下に動くよ。下は穴だからタイミングを合わせて着地！'],
    '코스 이벤트': ['Course Events', '路线事件', 'コースイベント'],
    '도전할 때마다 코스 배치가 새로 바뀌어요. 외워서 깰 수 없어요!': ['The course layout changes every try. You can\'t just memorize it!', '每次挑战路线布局都会改变。不能靠背下来通关！', 'ちょうせんするたびにコースが変わるよ。おぼえてクリアはできない！'],
    '달리는 속도가 빨라졌다 느려졌다 해요. 점프 타이밍 주의!': ['Your speed goes up and down. Watch your jump timing!', '奔跑速度会忽快忽慢。注意起跳时机！', '走る速さが速くなったりおそくなったりするよ。ジャンプのタイミングに注意！'],
    '운석우 · 화분 낙하': ['Meteor Shower · Falling Pots', '流星雨 · 花盆坠落', 'いんせきの雨 · うえきばち落下'],
    '바닥의 빨간 표시에 뭔가 떨어져 가시가 돼요. 점프로 넘어가요.': ['Something falls on the red mark and becomes a spike. Jump over it.', '东西会掉在地上的红色标记处变成尖刺。跳过去。', '地面の赤いしるしに何か落ちてトゲになるよ。ジャンプでこえよう。'],
    '번개는 링 위 공중에 떠요. 슬라이드로 링과 번개 사이를 기어가요!': ['The lightning floats above the ring. Slide through the gap between them!', '闪电飘在光环上方。滑铲从光环和闪电之间钻过去！', 'かみなりはリングの上にうかぶよ。スライドでリングとかみなりのすき間をくぐろう！'],
    '평소보다 12% 빨라요.': ['12% faster than usual.', '比平时快 12%。', 'いつもより 12% 速いよ。'],
    '적이 두 배로 나와요.': ['Twice as many enemies.', '敌人数量翻倍。', '敵が2倍出てくるよ。'],
    '저중력 (3-1)': ['Low Gravity (3-1)', '低重力 (3-1)', '低重力 (3-1)'],
    '점프가 높고 오래 떠 있어요. 착지 위치를 잘 봐요.': ['Jumps go higher and last longer. Watch where you land.', '跳得更高、停留更久。看好落地位置。', 'ジャンプが高く長くなるよ。着地する場所をよく見よう。'],
    '보스': ['Bosses', '首领', 'ボス'],
    '패턴은 매번 랜덤': ['Random patterns every time', '每次招式都随机', 'パターンは毎回ランダム'],
    '같은 공격을 연속으로 쓰지 않아요. 보스마다 고유한 기술이 있어요.': ['They never repeat the same attack twice in a row. Each boss has its own moves.', '不会连续使用同一种攻击。每个首领都有独特招式。', '同じ攻撃を続けて使わないよ。ボスごとに自分だけのわざがあるよ。'],
    '2페이즈 (체력 50%)': ['Phase 2 (50% HP)', '第二阶段（体力 50%）', 'フェーズ2（体力 50%）'],
    '새로운 공격이 추가되고 공격이 더 빨라져요.': ['New attacks are added and attacks get faster.', '会增加新攻击，攻击也会变快。', '新しい攻撃がふえて、攻撃も速くなるよ。'],
    '최후의 발악 (25%, 3월드~)': ['Last Stand (25%, World 3+)', '最后挣扎（25%，第 3 世界起）', 'さいごの悪あがき（25%、ワールド3〜）'],
    '공격이 이어서 몰아쳐요. R 별똥별을 아껴 두세요!': ['Attacks come one after another. Save your R Shooting Star!', '攻击会接连袭来。留着 R 流星吧！', '攻撃がつぎつぎ来るよ。R ながれ星をとっておこう！'],
    '낮은탄·높은탄 연사, 충격파, 땅속 기습.': ['Low and high shot bursts, shockwaves, underground ambush.', '低弹·高弹连射、冲击波、地下突袭。', '低い弾・高い弾の連射、しょうげき波、地中からの奇襲。'],
    '레이저, 폭탄 투하, 박쥐별 소환, 번개.': ['Lasers, bomb drops, bat star summons, lightning.', '激光、投下炸弹、召唤蝙蝠星、闪电。', 'レーザー、ばくだん投下、コウモリ星しょうかん、かみなり。'],
    '물결탄, 세 갈래로 나뉘는 분열탄, 따라오는 유도탄.': ['Wave shots, shots that split in three, homing shots.', '波浪弹、分裂成三路的分裂弹、追踪弹。', 'なみなみ弾、3つに分かれる弾、追いかけてくる弾。'],
    '운석 골렘 쿵쿵 · 외계 대왕 주르': ['Meteor Golem Thud · Alien King Zurr', '陨石魔像咚咚 · 外星大王祖尔', 'いんせきゴーレム ドンドン · うちゅう大王ズール'],
    '쿵쿵: 바위 굴리기·지진파·운석.  주르: 모든 기술을 섞어 써요!': ['Thud: rolling rocks, quakes, meteors.  Zurr: mixes every move!', '咚咚：滚石·地震波·陨石。  祖尔：混用所有招式！', 'ドンドン：岩転がし・地しん波・いんせき。  ズール：すべてのわざをまぜて使うよ！'],

    // 설명서 아이콘 글자
    '슬': ['S', '史', 'ス'], '쏙': ['P', '钻', 'ポ'], '통': ['B', '弹', 'ぴょ'], '박': ['Bt', '蝠', 'コ'], '포': ['T', '炮', 'ほ'],
    '돌': ['R', '石', '岩'], '막': ['L', '棒', 'ぼ'], '레': ['Lz', '光', 'レ'], '판': ['M', '板', '足'], '풍': ['G', '风', '風'],
    '운': ['Mt', '陨', 'い'], '번': ['Z', '电', '雷'], '쾌': ['F', '快', '速'], '적': ['E', '敌', '敵'], '중': ['Gr', '重', '重'],
    '삐': ['B', '哔', 'ピ'], '뿅': ['P', '啾', 'ピュ'], '몽': ['F', '绵', 'フ'], '쿵': ['T', '咚', 'ド'],

    // 이야기
    '엄마 아빠를 태운 행성이 저쪽으로 날아갔어! 달리자!': ['The planet with Mom and Dad flew that way! Let\'s run!', '载着爸爸妈妈的星球往那边飞走了！快跑！', 'ママとパパをのせた星があっちへ飛んでいった！走ろう！'],
    '마을 로봇들이 이상해졌어. 모찌, 조심해!': ['The village robots are acting strange. Careful, Mochi!', '小镇的机器人变奇怪了。麻糬，小心！', '村のロボットたちがおかしくなった。モッチ、気をつけて！'],
    '마을 끝에 커다란 정찰 로봇이 있어!': ['There\'s a giant scout robot at the end of the village!', '小镇尽头有一个巨大的侦察机器人！', '村のはずれに大きなていさつロボがいる！'],
    '구름 위라니… 모찌, 발밑 꼭 봐!': ['On top of the clouds… Mochi, watch your step!', '居然在云上…麻糬，一定要看脚下！', '雲の上なんて…モッチ、足もとをよく見て！'],
    'UFO들이 무지개를 타고 몰려와!': ['UFOs are sliding in on the rainbow!', 'UFO 们乘着彩虹涌过来了！', 'UFOたちがにじに乗ってやってくる！'],
    '저 UFO가 길을 막고 있어. 비켜!': ['That UFO is blocking the way. Move it!', '那个 UFO 挡住了路。让开！', 'あのUFOが道をふさいでる。どいて！'],
    '달에서는 구멍이 더 깊어. 떨어지면 큰일 나!': ['The holes are deeper on the moon. Don\'t fall in!', '月亮上的坑更深。掉下去就糟了！', '月の穴はもっと深いよ。落ちたら大変！'],
    '모찌, 지친 거 아니지? 조금만 더 힘내!': ['Mochi, you\'re not tired, right? Just a little more!', '麻糬，没累吧？再加把劲！', 'モッチ、つかれてないよね？もう少しがんばって！'],
    '달 뒤편에서 반짝이는 무언가가…!': ['Something is sparkling behind the moon…!', '月亮背面有什么东西在闪闪发光…！', '月のうらで何かがキラキラ…！'],
    '별사탕 운석이 쏟아진다! 피해!': ['Star Candy meteors are pouring down! Dodge!', '星星糖陨石倾泻而下！快躲开！', 'こんぺいとういんせきがふってくる！よけて！'],
    '저 멀리 보랏빛 행성이 보여!': ['I can see the purple planet far away!', '远处能看到紫色的星球！', '遠くにむらさき色の星が見える！'],
    '거대한 운석이… 움직인다?!': ['That giant meteor… is moving?!', '巨大的陨石…在动？！', '大きないんせきが…動いた？！'],
    '쿠르릉 행성 도착! 엄마, 아빠!': ['We made it to Planet Rumble! Mom, Dad!', '到达轰隆星球！妈妈，爸爸！', 'ゴロゴロ星にとうちゃく！ママ、パパ！'],
    '행성 경비대가 엄청 많아… 셋이서 돌파하자!': ['So many planet guards… Let\'s break through together!', '星球守卫好多…我们三个一起冲过去！', '星のけいびたいがいっぱい…3人でとっぱしよう！'],
    '외계 대왕 주르! 우리 가족을 돌려줘!': ['Alien King Zurr! Give my family back!', '外星大王祖尔！把我的家人还给我！', 'うちゅう大王ズール！ぼくの家族を返して！'],
    '평화로운 몽글몽글 마을에 사는 하얀 강아지 모찌.': ['Mochi is a little white puppy who lives in peaceful Fluffy Village.', '住在和平的软绵绵小镇里的小白狗麻糬。', 'へいわなふわふわ村にすむ白い子犬のモッチ。'],
    '모찌는 다정한 엄마, 아빠와 함께 살고 있어요.': ['Mochi lives with a loving Mom and Dad.', '麻糬和温柔的妈妈、爸爸住在一起。', 'モッチはやさしいママとパパといっしょにくらしています。'],
    '모찌야~ 오늘 저녁은 네가 좋아하는 딸기 찹쌀떡이란다.': ['Mochi~ Tonight we\'re having your favorite strawberry rice cakes.', '麻糬～今天晚饭是你最爱的草莓糯米糍哦。', 'モッチ〜 今日の夜ごはんは大すきないちごだいふくよ。'],
    '와아! 엄마 최고! ♡': ['Yay! Mom, you\'re the best! ♡', '哇！妈妈最棒了！♡', 'わあい！ママ さいこう！♡'],
    '그날 밤, 하늘에 커다란 보랏빛 행성이 나타났어요.': ['That night, a huge purple planet appeared in the sky.', '那天夜里，天空中出现了一颗巨大的紫色星球。', 'その夜、空に大きなむらさき色の星があらわれました。'],
    '쿠르릉~ 지구에서 가장 몽글몽글하고 따뜻한 생명체를 찾았다!': ['Rumble~ I\'ve found the fluffiest, warmest creatures on Earth!', '轰隆～找到了地球上最软绵绵、最温暖的生物！', 'ゴロゴロ〜 地球でいちばんふわふわで あったかい生き物を見つけたぞ！'],
    '모찌야, 숨어…!': ['Mochi, hide…!', '麻糬，快躲起来…！', 'モッチ、かくれて…！'],
    '눈부신 빛과 함께, 엄마와 아빠가 외계행성으로 빨려 올라갔어요.': ['In a blinding flash, Mom and Dad were pulled up to the alien planet.', '一道刺眼的光芒中，妈妈和爸爸被吸到了外星球上。', 'まぶしい光とともに、ママとパパはうちゅうの星へすいこまれていきました。'],
    '엄마! 아빠!!': ['Mom! Dad!!', '妈妈！爸爸！！', 'ママ！パパ！！'],
    '모찌야! 괜찮아?! 방금 그 빛 봤어!': ['Mochi! Are you okay?! I saw that light!', '麻糬！你没事吧？！我刚才看到那道光了！', 'モッチ！だいじょうぶ？！今の光、見たよ！'],
    '저 행성, 하늘 너머로 도망가고 있어! 지금 쫓아가면 따라잡을 수 있어!': ['That planet is escaping beyond the sky! If we chase it now, we can catch it!', '那颗星球正往天空另一边逃走！现在追还来得及！', 'あの星、空のむこうへにげていく！今追いかければ追いつけるよ！'],
    '…응. 블루, 별이. 같이 가 줄래?': ['…Yeah. Blue, Starry. Will you come with me?', '…嗯。小蓝、小星，你们愿意陪我去吗？', '…うん。ブルー、ホシ。いっしょに来てくれる？'],
    '당연하지! 난 언제나 네 편이야 ♡': ['Of course! I\'m always on your side ♡', '当然！我永远站在你这边 ♡', 'もちろん！ずっと君の味方だよ ♡'],
    '셋이 함께라면 우주 끝까지라도!': ['Together, we can go to the end of space!', '只要我们三个在一起，宇宙尽头也能去！', '3人いっしょなら うちゅうのはてまでも！'],
    '[조작] 스페이스·↑ 점프(2단)  ↓ 슬라이드  Q 하트  W 블루의 리본 보호막  E 무지개 대시': ['[Controls] Space·↑ Jump (double)  ↓ Slide  Q Heart  W Blue\'s Ribbon Shield  E Rainbow Dash', '[操作] 空格·↑ 跳跃（二段）  ↓ 滑铲  Q 爱心  W 小蓝的蝴蝶结护盾  E 彩虹冲刺', '[そうさ] スペース·↑ ジャンプ（2段）  ↓ スライド  Q ハート  W ブルーのリボンバリア  E にじダッシュ'],
    '이번 모험은 쉽지 않아요. 패턴을 익히고, 강화하고, 다시 도전하세요!': ['This adventure isn\'t easy. Learn the patterns, power up, and try again!', '这次冒险可不简单。熟悉招式、强化自己，再来挑战吧！', '今回の冒険はかんたんじゃないよ。パターンをおぼえて、強くなって、またちょうせんしよう！'],
    '삐빅… 오류… 지구 생명체… 너무… 강함…': ['Beep… error… Earth creatures… too… strong…', '哔哔…错误…地球生物…太…强了…', 'ピピッ…エラー…地球の生き物…強すぎ…'],
    '로봇 몸에 지도가 있어! 외계행성은 무지개 하늘 쪽으로 갔대!': ['There\'s a map on the robot! The alien planet went toward Rainbow Sky!', '机器人身上有地图！外星球往彩虹天空那边去了！', 'ロボットに地図がある！うちゅうの星は にじの空の方へ行ったって！'],
    '모찌야, 이거 봐. 어머님 목도리 실이야. 이 길이 맞아!': ['Mochi, look. It\'s yarn from your mom\'s scarf. This is the right way!', '麻糬，你看。这是你妈妈围巾上的线。这条路没错！', 'モッチ、見て。お母さんのマフラーの糸だよ。この道で合ってる！'],
    '엄마… 조금만 기다려요. 꼭 갈게요.': ['Mom… please wait a little longer. I\'ll be there.', '妈妈…再等等我。我一定会去的。', 'ママ…もう少しまってて。ぜったい行くから。'],
    '별이의 별빛 힘이 깨어났어요!  [R] 별똥별 스킬을 쓸 수 있어요.': ['Starry\'s starlight power has awakened!  You can now use the [R] Shooting Star skill.', '小星的星光之力觉醒了！  现在可以使用 [R] 流星技能。', 'ホシの星の力がめざめた！  [R] ながれ星スキルが使えるよ。'],
    '무한 모드 「우주 달리기」가 열렸어요! 랭크에 도전해 보세요.': ['Endless Mode "Space Run" is unlocked! Try climbing the ranks.', '无尽模式「宇宙奔跑」开放了！来挑战段位吧。', 'エンドレスモード「うちゅうラン」が開いたよ！ランクにちょうせんしよう。'],
    '무지개 하늘. 구름 사이로 작은 UFO들이 윙윙 날아다녀요.': ['Rainbow Sky. Little UFOs buzz between the clouds.', '彩虹天空。小 UFO 在云朵间嗡嗡地飞来飞去。', 'にじの空。雲のあいだを小さなUFOがブンブン飛んでいます。'],
    '구름이 폭신폭신해… 그래도 발밑 조심해, 모찌!': ['The clouds are so soft… but watch your step, Mochi!', '云朵软软的…不过还是要小心脚下，麻糬！', '雲がふかふか…でも足もとに気をつけて、モッチ！'],
    '뿅… 대왕님한테 혼나겠다…': ['Pew… the King is going to scold me…', '啾…要被大王骂了…', 'ピュン…大王さまにおこられる…'],
    '우리 엄마 아빠 어디 있어?!': ['Where are my Mom and Dad?!', '我的爸爸妈妈在哪里？！', 'ぼくのママとパパはどこ？！'],
    '달나라를 지나 은하 너머, 쿠르릉 행성이야… 거긴 아주 춥고 깜깜해…': ['Past Moonland, beyond the galaxy, on Planet Rumble… it\'s very cold and dark there…', '穿过月亮国，越过银河，就是轰隆星球…那里又冷又黑…', 'お月さまをこえて銀河のむこう、ゴロゴロ星だよ…そこはとても寒くて真っ暗…'],
    '춥고 깜깜하다고…? 서두르자!': ['Cold and dark…? Let\'s hurry!', '又冷又黑…？我们快走！', '寒くて真っ暗…？急ごう！'],
    '달나라. 발을 디딜 때마다 몸이 붕 떠오르는 것 같아요.': ['Moonland. Every step feels like you might float away.', '月亮国。每走一步，身体都好像要飘起来。', 'お月さま。一歩ごとに体がふわっとうきそう。'],
    '저기 봐, 지구가 저렇게 작아!': ['Look, Earth looks so tiny!', '你看，地球变得好小！', '見て、地球があんなに小さい！'],
    '…반드시 엄마 아빠랑 같이 돌아갈 거야.': ['…I\'m going home with Mom and Dad, no matter what.', '…我一定要和爸爸妈妈一起回去。', '…ぜったいママとパパといっしょに帰るんだ。'],
    '몽실… 대왕님은 나쁜 분이 아니야… 그냥 외로우실 뿐이야…': ['Puff… the King isn\'t bad… he\'s just lonely…', '绵绵…大王不是坏人…他只是很孤单…', 'フワリ…大王さまは悪い人じゃない…ただ さびしいだけなの…'],
    '외롭다고 남의 가족을 데려가면 안 돼.': ['Being lonely doesn\'t mean you can take someone\'s family.', '就算孤单，也不能带走别人的家人。', 'さびしいからって 人の家族をつれていっちゃだめだよ。'],
    '맞아… 이 별빛 지도를 가져가. 은하 지름길이야.': ['You\'re right… take this starlight map. It\'s a shortcut through the galaxy.', '你说得对…拿着这张星光地图吧。是穿过银河的捷径。', 'そうだね…この星の地図を持っていって。銀河の近道だよ。'],
    '별사탕 은하. 반짝이는 운석들이 쏟아져 내려요.': ['Star Candy Galaxy. Sparkling meteors rain down.', '星星糖银河。闪闪发光的陨石倾泻而下。', 'こんぺいとう銀河。キラキラのいんせきがふりそそぎます。'],
    '여긴 내 고향 같은 곳이야! 별빛이 힘을 줘!': ['This place feels like home! The starlight gives me power!', '这里就像我的家乡！星光给了我力量！', 'ここはわたしのふるさとみたい！星の光が力をくれる！'],
    '쿵… 쿵… 너희… 진짜… 끈질기다…': ['Thud… thud… you… really… don\'t give up…', '咚…咚…你们…真是…太顽强了…', 'ドン…ドン…おまえたち…ほんとに…しつこい…'],
    '(멀리서) 모찌야…! 거기 모찌니?!': ['(From far away) Mochi…! Is that you, Mochi?!', '（远处）麻糬…！是麻糬吗？！', '（遠くから）モッチ…！そこにいるのはモッチ？！'],
    '아빠!!! 아빠 목소리야!': ['Dad!!! That\'s Dad\'s voice!', '爸爸！！！是爸爸的声音！', 'パパ！！！パパの声だ！'],
    '이제 정말 코앞이야. 끝까지 같이 가자!': ['We\'re so close now. Let\'s go all the way together!', '真的就在眼前了。一起走到最后吧！', 'もうすぐそこだよ。さいごまでいっしょに行こう！'],
    '쿠르릉 행성. 차갑고 깜깜한 바람이 불어와요.': ['Planet Rumble. A cold, dark wind is blowing.', '轰隆星球。吹来又冷又黑的风。', 'ゴロゴロ星。冷たくて暗い風がふいてきます。'],
    '여기까지 오다니! 하지만 이 몽글몽글한 가족은 돌려줄 수 없다!': ['You made it this far! But I won\'t give back this fluffy family!', '居然来到这里！但这软绵绵的一家人我是不会还的！', 'ここまで来るとは！だが このふわふわの家族は返さないぞ！'],
    '우리 엄마 아빠야! 돌려줘!': ['They\'re my Mom and Dad! Give them back!', '那是我的爸爸妈妈！还给我！', 'ぼくのママとパパだ！返して！'],
    '으윽… 어째서 그렇게까지…': ['Ugh… why would you go this far…', '呜…为什么要做到这种地步…', 'ううっ…どうしてそこまで…'],
    '가족이니까! 엄마 아빠가 없으면 나는…': ['Because they\'re family! Without Mom and Dad, I…', '因为是家人啊！没有爸爸妈妈，我就…', '家族だから！ママとパパがいないと ぼくは…'],
    '…우리 행성은 늘 춥고 깜깜해. 서로 안아 주는 법도 몰라.': ['…Our planet is always cold and dark. We don\'t even know how to hug.', '…我们的星球总是又冷又黑。连怎么拥抱彼此都不知道。', '…ぼくらの星はいつも寒くて真っ暗。だきしめ合うやり方も知らないんだ。'],
    '망원경으로 너희 가족이 꼭 안고 있는 걸 봤어. 그 따뜻함이 갖고 싶었어…': ['I saw your family hugging through my telescope. I wanted that warmth…', '我用望远镜看到你们一家紧紧抱在一起。我也想要那份温暖…', 'ぼうえんきょうで 君の家族がぎゅっとだき合うのを見たんだ。そのあたたかさがほしかった…'],
    '그럼 데려가지 말고, 놀러 오면 되지 않니?': ['Then instead of taking us, why not just come visit?', '那就别带走我们，来玩不就好了吗？', 'それなら つれていかずに、遊びに来ればいいじゃない？'],
    '따뜻함은 빼앗는 게 아니라 나누는 거란다.': ['Warmth isn\'t something you take. It\'s something you share.', '温暖不是抢来的，而是要分享的哦。', 'あたたかさは うばうものじゃなくて、分け合うものなのよ。'],
    '우리가 안아 줄게! 자, 이렇게!': ['We\'ll hug you! Here, like this!', '我们来抱抱你！来，像这样！', 'ぼくたちがだきしめてあげる！ほら、こうやって！'],
    '모두가 주르를 꼬옥 안아 주자, 쿠르릉 행성에 처음으로 따뜻한 빛이 퍼졌어요.': ['When everyone hugged Zurr tight, warm light spread across Planet Rumble for the first time.', '大家紧紧抱住祖尔，轰隆星球第一次洒满了温暖的光。', 'みんながズールをぎゅっとだきしめると、ゴロゴロ星にはじめて あたたかい光が広がりました。'],
    '모찌야, 친구들이랑 여기까지 와 줘서 고마워. 정말 자랑스럽구나.': ['Mochi, thank you for coming all this way with your friends. We\'re so proud of you.', '麻糬，谢谢你和朋友们一路来到这里。我们真为你骄傲。', 'モッチ、友だちとここまで来てくれてありがとう。本当にほこらしいよ。'],
    '엄마! 아빠! 보고 싶었어요!!': ['Mom! Dad! I missed you so much!!', '妈妈！爸爸！我好想你们！！', 'ママ！パパ！会いたかった！！'],
    '이제 지구로 돌아가자! 다 같이!': ['Now let\'s go back to Earth! All together!', '现在回地球吧！大家一起！', 'さあ、地球に帰ろう！みんなで！'],
    '- THE END -  그 뒤로 쿠르릉 행성은 지구의 제일 친한 이웃이 되었답니다.': ['- THE END -  After that, Planet Rumble became Earth\'s best neighbor.', '- THE END -  从那以后，轰隆星球成了地球最要好的邻居。', '- THE END -  それからゴロゴロ星は、地球のいちばんなかよしの おとなりさんになりました。'],
    '무한 모드에서 챌린저 랭크에 도전해 보세요!': ['Try for the Challenger rank in Endless Mode!', '在无尽模式中挑战王者段位吧！', 'エンドレスモードでチャレンジャーランクをめざそう！'],
  };

  /* ---------- 숫자·이름이 끼어 있는 글자 ({}에 들어간 건 다시 번역해요) ---------- */
  const P = [
    ['Microsoft Edge가 오래됐어요 (버전 {}). Edge를 업데이트한 뒤 다시 켜 주세요.', ['Microsoft Edge is too old (version {0}). Please update Edge and restart.', 'Microsoft Edge 版本过旧（版本 {0}）。请更新 Edge 后重新打开。', 'Microsoft Edge が古いです（バージョン {0}）。Edge を更新してから開き直してください。']],
    ['하트 {}개', ['{0} Hearts', '{0} 颗爱心', 'ハート {0}こ']],
    ['공격력 +{}', ['Power +{0}', '攻击力 +{0}', '攻撃力 +{0}']],
    ['쿨타임 -{}%', ['Cooldown -{0}%', '冷却 -{0}%', '待ち時間 -{0}%']],
    ['자석 범위 {}', ['Magnet range {0}', '磁铁范围 {0}', 'マグネット範囲 {0}']],
    ['획득량 +{}%', ['Candy +{0}%', '获得量 +{0}%', 'かくとく量 +{0}%']],
    ['{}  (최대)', ['{0}  (MAX)', '{0}  （最大）', '{0}  （さいだい）']],
    ['이번 코스: {}', ['This course: {0}', '本次路线：{0}', '今回のコース：{0}']],
    ['코스가 바뀌었어! {}', ['The course changed! {0}', '路线变了！{0}', 'コースが変わった！{0}']],
    ['{} 등장! Q로 공격해!', ['{0} appears! Attack with Q!', '{0} 出现了！用 Q 攻击！', '{0} あらわる！Q で攻撃！']],
    ['{} 등장! 패턴을 보고 피하면서 Q!', ['{0} appears! Read the pattern, dodge, and use Q!', '{0} 出现了！看清招式，边躲边按 Q！', '{0} あらわる！パターンを見てよけながら Q！']],
    ['해냈다! {}을(를) 물리쳤어!', ['We did it! We beat {0}!', '成功了！打败了{0}！', 'やった！{0}をやっつけた！']],
    ['+{} 별사탕', ['+{0} Star Candy', '+{0} 星星糖', '+{0} こんぺいとう']],
    ['{}  보스: {}', ['{0}  Boss: {1}', '{0}  首领：{1}', '{0}  ボス：{1}']],
    ['최고 {}m', ['Best {0}m', '最佳 {0}m', 'さいこう {0}m']],
    ['별사탕 {}개가 들어왔어요! 고마워요 ♥', ['{0} Star Candy received! Thank you ♥', '收到 {0} 个星星糖！谢谢你 ♥', 'こんぺいとう {0}こが届いたよ！ありがとう ♥']],
    ['별사탕 {}개', ['{0} Star Candy', '{0} 个星星糖', 'こんぺいとう {0}こ']],
    ['Lv.{}  공격력 {}', ['Lv.{0}  Power {1}', 'Lv.{0}  攻击力 {1}', 'Lv.{0}  攻撃力 {1}']],
    ['경험치 {}/{}', ['XP {0}/{1}', '经验 {0}/{1}', 'けいけんち {0}/{1}']],
    ['{} 전용 업그레이드 · 다른 세계에서는 따로 사야 해요', ['Upgrades for {0} only · Buy them again in other worlds', '仅限{0}的升级 · 其他世界需要另外购买', '{0} だけのアップグレード · ほかの世界ではべつに買ってね']],
    ['달린 거리  {} m', ['Distance  {0} m', '奔跑距离  {0} m', '走ったきょり  {0} m']],
    ['별사탕 +{}  (보너스 +{})', ['Star Candy +{0}  (Bonus +{1})', '星星糖 +{0}  （加成 +{1}）', 'こんぺいとう +{0}  （ボーナス +{1}）']],
    ['별사탕 +{}', ['Star Candy +{0}', '星星糖 +{0}', 'こんぺいとう +{0}']],
    ['경험치 +{}   레벨 업! Lv.{}', ['XP +{0}   Level up! Lv.{1}', '经验 +{0}   升级！Lv.{1}', 'けいけんち +{0}   レベルアップ！Lv.{1}']],
    ['경험치 +{}', ['XP +{0}', '经验 +{0}', 'けいけんち +{0}']],
    ['{}-{} {}', ['{0}-{1} {2}', '{0}-{1} {2}', '{0}-{1} {2}']],   // 스테이지 번호 + 세계 이름 (맨 마지막에)
  ].map(([k, v]) => {
    const esc = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\{\\\}/g, '(.+?)');
    return [new RegExp('^' + esc + '$'), v];
  });
  // 여러 조각을 이어 붙인 글자는 나눠서 번역
  const SEPS = [' — ', ' · '];

  const IDX = { en: 0, zh: 1, ja: 2 };
  let lang = 'ko';
  const cache = new Map(), missing = new Set();
  function tr(s) {
    if (lang === 'ko' || typeof s !== 'string' || !/[가-힣]/.test(s)) return s;
    const key = lang + '\u0001' + s;
    if (cache.has(key)) return cache.get(key);
    const i = IDX[lang];
    let out = s;
    if (D[s]) out = D[s][i];
    else if (s.includes('   →   ') || s.includes('  |  ')) {
      const sep = s.includes('   →   ') ? '   →   ' : '  |  ';
      out = s.split(sep).map(trPad).join(sep);
    } else {
      let done = false;
      for (const [re, v] of P) {
        const m = s.match(re);
        if (m) { out = v[i].replace(/\{(\d)\}/g, (_, n) => tr(m[+n + 1])); done = true; break; }
      }
      if (!done) for (const sep of SEPS) if (s.includes(sep)) { out = s.split(sep).map(trPad).join(sep); break; }
    }
    if (/[가-힣]/.test(out)) missing.add(s);   // 아직 번역이 없는 글자 (확인용)
    cache.set(key, out);
    return out;
  }
  // 앞뒤 빈칸은 그대로 두고 가운데 글자만 번역
  function trPad(p) { const m = p.match(/^(\s*)([\s\S]*?)(\s*)$/); return m[1] + tr(m[2]) + m[3]; }
  function guess() {
    const n = ((navigator.languages && navigator.languages[0]) || navigator.language || 'ko').toLowerCase();
    if (n.startsWith('ko')) return 'ko';
    if (n.startsWith('zh')) return 'zh';
    if (n.startsWith('ja')) return 'ja';
    return 'en';
  }
  function set(l) {
    lang = LANGS.includes(l) ? l : 'ko';
    try { document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang; document.title = tr('모찌의') + ' ' + tr('우주 대모험'); } catch (e) {}
  }
  window.I18N = {
    LANGS, NAMES, tr, set, guess, missing,
    get lang() { return lang; },
    font: () => FONTS[lang],
    next: () => LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length],
  };
})();
