// The 2D pictures. Each returns HTML; most motion is CSS (animation delays in --d).
// The two robot scenes (back end, search) also have a short timeline in PLAY, run once by main.js.
// Colours mean the same thing in every picture: gold = you, teal = the company you rent from,
// lilac = the maker you hire, light blue = the visitor, red = danger.
import {ICON, WORKER, CRAWLER, isoWorld} from './iso.js';

const d = (s) => `style="--d:${s}s"`;
const zone = (cls, head, inner, delay = 0) => `<div class="zone ${cls} w" ${d(delay)}><p class="zh">${head}</p><div class="zb">${inner}</div></div>`;
const arr = (label, delay = 0, cls = '') => `<div class="arr ${cls} w" ${d(delay)}><i></i><span>${label}</span></div>`;
const globe = `<svg class="globe" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27"/><ellipse cx="32" cy="32" rx="12" ry="27"/><path d="M5 32h54M9 19h46M9 45h46"/></svg>`;
const srvBox = (inner = '', cls = '') => `<div class="m1 ${cls}"><i class="led"></i><div class="mb">${inner}</div></div>`;
const rooms = () => Array.from({length: 12}, (_, k) => `<i class="${k === 9 ? 'me' : 't' + (k % 5)}"></i>`).join('');
const db = (rows = '') => `<div class="db"><b></b><div class="dbr">${rows}</div></div>`;

export const SCENES = {
  // the cover: a bundle of written files and a computer. The computer reads the text, and the page appears.
  intro: () => `<div class="sc intro2">
    <div class="desk">
      <div class="stack w" ${d(0.2)}>
        ${['photo.jpg', 'script.js', 'style.css'].map((n, k) => `<div class="paper p${3 - k}"><p class="fn">${n}</p></div>`).join('')}
        <div class="paper p0"><p class="fn">index.html</p>
          <code>&lt;h1&gt;さくら歯科&lt;/h1&gt;</code><code>&lt;p&gt;駅から徒歩3分&lt;/p&gt;</code><code>h1 { color: navy; }</code><code>&lt;button&gt;予約&lt;/button&gt;</code><i class="scan"></i></div>
      </div>
      <div class="feed w" ${d(0.6)}><i></i><i></i><i></i><span>読み込む</span></div>
      <div class="monitor w" ${d(0.4)}><div class="scr"><div class="pg2"><b>さくら歯科</b><i></i><i></i><span>予約する</span></div></div><div class="stand"></div></div>
    </div>
    <p class="cap2 w" ${d(3.2)}>書類に書いた文字を、パソコンが読み込むと<b>この画面</b>になります</p>
  </div>`,
  front: () => `<div class="sc flow">
    ${zone('z-code', '書いたもの（ファイル）', `<div class="code">
      <div class="cb html w" ${d(0.3)}><em>HTML</em><code>&lt;h1&gt;さくら歯科&lt;/h1&gt;<br>&lt;p&gt;駅から徒歩3分&lt;/p&gt;<br>&lt;button&gt;予約する&lt;/button&gt;</code><small>並び（骨組み）</small></div>
      <div class="cb css w" ${d(1.6)}><em>CSS</em><code>h1 { color: navy; }<br>button { background: gold; }</code><small>色・大きさ</small></div>
      <div class="cb js w" ${d(2.9)}><em>JavaScript</em><code>button.onclick = () =&gt;<br>&nbsp;&nbsp;show("受け付けました");</code><small>動き</small></div>
    </div>`)}
    ${arr('ブラウザ<br>（閲覧ソフト）<br>が読む', 0.6)}
    ${zone('z-view', '見る人の画面', `<div class="win"><div class="wbar"><i></i><i></i><i></i></div>
      <div class="page raw w" ${d(0.9)}><h4>さくら歯科</h4><p>駅から徒歩3分</p><button tabindex="-1">予約する</button></div>
      <div class="page styled" ${d(1.9)}><h4>さくら歯科</h4><p>駅から徒歩3分</p><button tabindex="-1">予約する</button><div class="toast">受け付けました</div></div>
    </div>`, 0.4)}
  </div>`,

  // the back end as a pixel robot: a signal arrives, the robot looks up the rule for that signal and carries it out.
  // The order of events is driven by PLAY.back below.
  back: () => `<div class="sc backbot">
    ${zone('z-view bb-view', '見る人の画面', `<div class="win"><div class="wbar"><i></i><i></i><i></i></div>
      <div class="form"><label>お名前</label><span class="in">山田</span><label>内容</label><span class="in">予約の日を変えたい</span><button tabindex="-1" class="send">送信</button><p class="done">送信しました</p></div></div>`)}
    <div class="bb-lane"><span class="req">合図：お問い合わせ</span></div>
    ${zone('z-hide bb-srv', 'サーバーの中（見えない部分）', `<div class="bb-in">
      <div class="bb-bot">${WORKER}</div>
      <p class="bubble bb-say" data-lock><span>この合図なら、確かめて、記録して、知らせるんだね！</span></p>
      <div class="rules"><p class="rh">決まりごと</p>
        <p class="r1"><b>お問い合わせ</b><span>確かめる → 記録する → 担当者に知らせる</span></p>
        <p class="r2"><b>ログイン</b><span>会員か確かめる</span></p>
        <p class="r3"><b>注文</b><span>在庫と金額を計算する</span></p></div>
      <div class="bb-out"><p class="o-chk"><i></i>確かめた</p><p class="o-db">${db('<i></i><i></i><i class="new"></i>')}記録した</p><p class="o-mail"><i class="env"></i>知らせた</p></div>
    </div><p class="bb-note">ロボットは、決まりどおりに動くプログラムのたとえです</p>`, 0.3)}
  </div>`,
  exec: () => `<div class="sc flow">
    ${zone('z-code', '指示文（JavaScript）', `<div class="lines">
      <p ${d(0.6)}><code>let total = 1200 * 3;</code><small>計算する</small></p>
      <p ${d(1.7)}><code>show(total + "円");</code><small>表示する</small></p>
      <p ${d(2.8)}><code>save(total);</code><small>保存する</small></p></div>`)}
    ${arr('上から<br>順に読む', 0.4)}
    ${zone('z-pc', 'コンピュータ', `<div class="pcbox">${ICON.pc()}<ul class="out">
      <li ${d(1.1)}><span>計算</span><b>3600</b></li>
      <li ${d(2.2)}><span>表示</span><b>3600円</b></li>
      <li ${d(3.3)}><span>保存</span><b>注文の記録 ＋1</b></li></ul></div>`, 0.3)}
  </div>`,

  home: () => net(false),
  danger: () => net(true),

  // one box = one server, the same rule as the 3D chapter: rental = one box cut into fixed rooms,
  // cloud = your gold share spread over many boxes, growing and shrinking with the visitors
  words: () => `<div class="sc words">
    <div class="dcb w" ${d(0.2)}><p class="dct may-out">データセンター（建物）</p>
      <div class="halls">
        <div class="hall rent w" ${d(0.9)}><p class="ht">レンタルサーバー</p>
          <div class="hv">${srvBox(rooms(), 'big')}</div>
          <p class="hn">1台の中を区切って、<br>たくさんの人で分け合う</p><p class="hm">決まった区画・定額が多い</p></div>
        <div class="hall cloud w" ${d(1.8)}><p class="ht">クラウド</p>
          <div class="hv"><div class="crowd2"><span>見に来る人</span><i><b></b></i></div><div class="row5">${[0.95, 0.7, 0.85, 0.55, 0.75].map((m, k) => srvBox(`<b class="use" style="--m:${m};--p:${-k * 0.15}s"></b>`)).join('')}</div></div>
          <p class="hn">何台分の力でも、<br>人の増減に合わせて伸び縮み</p><p class="hm">使った分を払うのが基本</p></div>
      </div>
    </div>
    <p class="key w" ${d(2.6)}><span class="kb"></span>箱1つ ＝ サーバー1台　<span class="kg"></span>金色 ＝ あなたが使う分</p>
  </div>`,
  hostTowers: () => towers({
    rows: ['ホームページのファイル', '増やす・減らす', '基本ソフトの更新と守り', '機械（サーバー本体）', '建物・電源・回線'],
    cols: [
      {name: '自宅のパソコン', icon: () => ICON.house(), who: ['y', 'y', 'y', 'y', 'y'], fee: '機械代・電気代など'},
      {name: 'レンタルサーバー', icon: () => srvBox(rooms(), 'sm'), who: ['y', 'c', 'c', 'c', 'c'], fee: '定額が多い', notes: {1: 'プランを選ぶ'}},
      {name: 'クラウド', icon: () => `<div class="row5 sm">${[0.9, 0.6, 0.8].map((m, k) => srvBox(`<b class="use" style="--m:${m};--p:${-k * 0.15}s"></b>`)).join('')}</div>`, who: ['y', 'y', 'y*', 'c', 'c'], fee: '使った分が基本', notes: {1: '設定ですぐ', 2: '任せられる種類もある'}},
    ],
    legend: ['自分（または頼んだ人）', '貸す会社'],
  }),

  cmsTowers: () => towers({
    rows: ['ページの中身', '安全対策', 'CMS 本体の更新', 'サーバー', 'ドメイン'],
    cols: [
      {name: 'WordPress 型', sub: '土地を借りて家を建てる', who: ['y', 'y', 'y', 'y', 'y'], fee: 'サーバー代＋ドメイン代', notes: {3: '借りる', 4: '借りる'}},
      {name: '一体型（Wix など）', sub: '家具付きの部屋を借りる', who: ['y', 'c', 'c', 'c', 'h'], fee: '月額（数千円から）', notes: {4: '会社経由か自分で'}},
    ],
    legend: ['自分（または頼んだ人）', 'サービスの会社'],
  }),

  domain: () => `<div class="sc domain">
    <div class="url w" ${d(0.2)}><span class="sch">https://</span><span class="dom">example.com</span><span class="pth">/about</span></div>
    <p class="dl w" ${d(1.0)}>この部分が<b>ドメイン</b></p>
    <div class="flow mini">
      <div class="plate w" ${d(1.5)}><span>example.com</span><small>表札</small></div>
      ${arr('結びつけた<br>サーバーへ案内', 2.0)}
      <div class="obj w" ${d(2.5)}>${ICON.server('#e7c98d')}<p>あなたのファイルがある<br>サーバー</p></div>
    </div>
  </div>`,

  domain2: () => `<div class="sc domain2">
    <div class="search w" ${d(0.2)}><p class="sh">ドメインを探す</p>
      <div class="row taken w" ${d(0.7)}><code>example.com</code><b>取得済み</b></div>
      <div class="row free w" ${d(1.4)}><code>your-office.jp<small>（例）</small></code><b>取得できます</b></div>
    </div>
    <div class="plate big w" ${d(2.1)}><span>your-office.jp</span><small>ここが私の事務所の表札であり、連絡先です</small></div>
    <ul class="likes">${['事務所の表札', '電話番号', '商標'].map((s, i) => `<li class="w" ${d(2.6 + i * 0.15)}>${s}</li>`).join('')}</ul>
  </div>`,

  overview: () => `<div class="sc overview"><ol class="ov4">
    ${[[ICON.files(), '作る', 'ファイルを書く'], [ICON.dc(), '置く', '借りたサーバーへ'], ['<div class="plate sm"><span>example.com</span></div>', '名前', 'ドメインで案内'], [ICON.phone(), '見る', 'インターネットで届く']]
      .map(([ic, h, s], i) => `<li class="w" ${d(0.3 + i * 0.5)}><b>${i + 1}</b><div class="ic">${ic}</div><p>${h}</p><small>${s}</small></li>`).join('')}
  </ol></div>`,

  cms: () => `<div class="sc flow cms">
    ${zone('z-you', '更新する人のパソコン', `<div class="admin"><p class="ah">管理画面</p>
      <label>タイトル</label><span class="in type"><span>年末年始の営業時間</span></span>
      <label>本文</label><span class="in tall"><i></i><i></i></span>
      <button tabindex="-1" class="pub">公開する</button></div>`)}
    ${arr('入力を<br>送る', 2.4)}
    ${zone('z-co', 'サーバーの中', `<div class="engine">
      <div class="part cmsp w" ${d(2.7)}><b>CMS</b><small>組み立てるソフト</small></div>
      <div class="part w" ${d(2.9)}>${db('<i></i><i></i><i class="new">年末年始の営業時間</i>')}<small>データベース</small></div>
      <div class="part tpl w" ${d(3.1)}><div class="tp"><i></i><i></i><i></i></div><small>型（テンプレート）</small></div>
    </div>`, 0.2)}
    ${arr('組み立てて<br>届ける', 4.0)}
    ${zone('z-view', '見る人のスマホ', `<div class="phone"><div class="pg"><p class="pgh">さくら歯科</p><p class="news">お知らせ<b>年末年始の営業時間</b></p><i></i><i></i></div></div>`, 0.4)}
  </div>`,

  wp: () => `<div class="sc assemble">
    <div class="parts">
      <div class="part y w" ${d(0.3)}><div class="plate sm"><span>example.com</span></div><b>ドメイン</b><small>借りる</small></div>
      <span class="plus w" ${d(0.7)}>＋</span>
      <div class="part y w" ${d(0.9)}>${ICON.server()}<b>サーバー</b><small>借りる（レンタルサーバー・クラウド）</small></div>
      <span class="plus w" ${d(1.3)}>＋</span>
      <div class="part y w" ${d(1.5)}><div class="soft">WordPress</div><b>CMS</b><small>無料のソフトを入れる</small></div>
    </div>
    <div class="result w" ${d(2.3)}><p>あなたのホームページ</p><em>そろえるのも手入れも、自分</em></div>
  </div>`,

  wix: () => `<div class="sc pack">
    <div class="box w" ${d(0.2)}><p class="bh">一体型サービス（Wix など）</p>
      <div class="inside">
        <div class="cell w" ${d(0.8)}>${ICON.server()}<b>サーバー</b></div>
        <div class="cell w" ${d(1.1)}><div class="soft co">CMS 本体</div><b>作成ツール</b></div>
      </div>
      <p class="lock w" ${d(1.6)}>手入れはサービスの会社</p>
      <div class="door w" ${d(2.2)}><b>編集画面</b><span>あなたが触るのはここだけ</span></div>
    </div>
    <div class="fee w" ${d(2.8)}>月額料金（数千円から）を払い続ける</div>
  </div>`,

  order: () => {
    const C = [
      {no: '01', t: 'まとめて依頼', price: '数十万〜数百万円', a: ['m', '作る'], b: ['y', '管理・修正は自分で'], pay: '一括で支払う'},
      {no: '02', t: '保守まで依頼', price: '制作費 ＋ 月額・更新費', a: ['m', '作る'], b: ['m', '保守も任せる'], pay: '毎月・更新ごとに支払う'},
      {no: '03', t: '作るだけ依頼', price: '制作費 ＋ ツールの月額', a: ['m', '作る'], b: ['c', '月額制ツールで楽に保つ'], pay: 'ツールに毎月支払う'},
    ];
    return `<div class="sc order">
      <div class="legend w" ${d(0.1)}><span class="k y">自分</span><span class="k m">頼んだ制作者</span><span class="k c">ツールの会社</span></div>
      <div class="cards">${C.map((c, i) => `<div class="card w" ${d(0.4 + i * 0.4)}><p class="no">${c.no}</p><p class="ct">${c.t}</p><p class="price">${c.price}</p>
        <div class="tl"><div class="seg ${c.a[0]}"><small>公開まで</small>${c.a[1]}</div><div class="seg ${c.b[0]}"><small>公開後</small>${c.b[1]}</div></div><p class="pay">${c.pay}</p></div>`).join('')}</div>
    </div>`;
  },

  summary: () => `<div class="sc summary w" ${d(0.2)}><table>
    <thead><tr><th>形</th><th>お金</th><th>公開後の手間</th></tr></thead>
    <tbody>
      <tr><th><i class="dot y"></i>WordPress<small>＋サーバー・ドメイン</small></th><td>安く維持しやすい</td><td>手作業で更新。安全対策も自分で</td></tr>
      <tr><th><i class="dot c"></i>一体型サービス<small>Wix など</small></th><td>月額数千円〜、かかり続ける</td><td>手作業で更新。サーバー管理は不要</td></tr>
      <tr><th><i class="dot m"></i>まとめて依頼</th><td>数十万〜数百万円</td><td>サーバー管理や修正は自分で</td></tr>
      <tr><th><i class="dot m"></i>保守まで依頼</th><td>制作費＋月額・更新費</td><td>保守も任せられる</td></tr>
      <tr><th><i class="dot m"></i>作るだけ依頼</th><td>制作費＋ツールの月額</td><td>月額制ツールで楽に保つ</td></tr>
    </tbody></table></div>`,

  // search: a crawler robot walks past three pages and thinks aloud; the order of events is in PLAY.seo
  seo: () => `<div class="sc seo2">
    <div class="se-main">
      <div class="se-pages">
        <div class="sp p0"><p class="u">a-shika.example</p><b>必ず治る！日本一安い！</b><span>くわしくはお電話で</span><em class="tag">優先度：低め</em></div>
        <div class="sp p1"><p class="u">b-shika.example/kids</p><b>小児歯科のご案内</b><span>お子さま連れでも安心の個室</span><em class="tag">「子ども 歯医者」に近い</em></div>
        <div class="sp p2"><p class="u">c-shika.example</p><b>駅から徒歩3分</b><span>土日も診療しています</span><em class="tag">「駅近 土日」に近い</em></div>
      </div>
      <div class="se-track"><div class="se-bot">${CRAWLER}</div></div>
      <p class="bubble se-say" data-lock><span>「必ず治る」「日本一安い」と書いてあるけど、確かめられる根拠が見当たらない。ちょっと怪しいから、優先順位は低めにしておこう</span></p>
      <p class="se-note">ロボットの考えは、検索エンジンの判断をたとえたイメージです</p>
    </div>
    <div class="se-side">
      <div class="rank2"><p class="sh">「子ども 歯医者」と調べると</p><ol><li class="r-b">B　小児歯科のご案内</li><li class="r-c">C　駅から徒歩3分</li><li class="r-a">A　必ず治る！日本一…</li></ol></div>
      <ul class="tips">${['調べる人の言葉で書く', '題名と見出しを整える', 'スマホで見やすく、速く', 'ほかのサイトから紹介される'].map((s) => `<li>${s}</li>`).join('')}</ul>
    </div>
  </div>`,
  entry: () => `<div class="sc entry">
    <div class="hub">
      <svg class="rays" viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true">${[[22, 12], [138, 12], [22, 88], [138, 88]].map(([x, y], i) => `<line x1="${x}" y1="${y}" x2="80" y2="50" ${d(1.3 + i * 0.25)}/>`).join('')}</svg>
      ${[['検索エンジン', 'a'], ['AI の回答', 'b'], ['求人ページ', 'c'], ['SNS', 'e']].map(([s, k], i) => `<div class="src ${k} w" ${d(0.3 + i * 0.25)}><span>${s}</span></div>`).join('')}
      <div class="core w" ${d(1.0)}><b>公式のホームページ</b><small>最後に確かめる場所</small></div>
    </div>
    <p class="note w" ${d(2.6)}>どの入り口から来た人も、最後は公式のホームページで確かめます。受け止める場所として整えておくことが大切です。</p>
  </div>`,

  cloudMeter: () => `<div class="sc meter w" ${d(0.8)}>
    <p class="mh">クラウドの使い方（例）</p>
    <div class="bar"><span>見に来る人</span><i><b id="m-vis"></b></i></div>
    <div class="bar g"><span>使うサーバーの量</span><i><b id="m-use"></b></i></div>
    <p class="mf">料金 ＝ 使った分（が基本）</p>
  </div>`,

  // still pictures for steps 7-11 when 3D is unavailable, lost or far too slow: the same content, drawn flat
  still_out: () => `<div class="sc still">
    <p class="st-h">データセンター（建物）</p>
    <div class="st-dc">${ICON.dc()}</div>
    <ul class="st-tags">${['停電に備えた電源', '熱を逃がす冷房', '入館の管理', '太い回線'].map((s) => `<li>${s}</li>`).join('')}</ul>
  </div>`,
  still_in: () => `<div class="sc still">
    <div class="st-row">
      <div class="st-rack">${Array.from({length: 6}, (_, k) => `<i class="${k === 3 ? 'pull may-out' : ''}"></i>`).join('')}</div>
      <div class="st-rack">${'<i></i>'.repeat(6)}</div><div class="st-rack">${'<i></i>'.repeat(6)}</div>
    </div>
    <p class="st-cap"><b class="k1">ラック</b>＝ サーバーを差す棚　<b class="k2">サーバー</b>＝ 1台のコンピュータ（金の枠）</p>
  </div>`,
  still_files: () => `<div class="sc flow">
    <div class="obj">${ICON.files()}<p>あなたのファイル</p></div>
    ${arr('置く')}
    <div class="obj"><div class="st-slab"><i></i></div><p>借りたサーバー</p></div>
    ${arr('アクセス', 0, 'rev')}
    <div class="obj">${ICON.phone()}<p>見る人</p></div>
  </div>`,
  still_rental: () => `<div class="sc still">
    <p class="st-h">1台のサーバーの中</p>
    ${srvBox(rooms(), 'big xl')}
    <p class="st-cap"><b class="k3">金色</b>＝ あなたの区画　<b class="k4">ほかの色</b>＝ ほかの利用者</p>
  </div>`,
  still_cloud: () => `<div class="sc still">
    <div class="crowd2"><span>見に来る人</span><i><b></b></i></div>
    <div class="row5 lg">${[0.95, 0.7, 0.85, 0.55, 0.75, 0.9, 0.6].map((m, k) => srvBox(`<b class="use" style="--m:${m};--p:${-k * 0.15}s"></b>`)).join('')}</div>
    <p class="st-cap"><b class="k3">金色</b>＝ あなたが使う分。何台分にもまたがり、人の増減で伸び縮みします</p>
  </div>`,
};

// The internet as one wide voxel map: relay machines in a mesh, and around them servers of many companies (told apart
// by shape and colour only, no real logos) and computers and phones of every age. The home connects at the front left.
const R = '#4a5262';
const DEV = {
  hub: () => [[0, 0, 0, 0.9, 0.9, 0.45, R, {top: '#5c6677'}], [0.3, 0.9, 0.15, 0.3, 0.04, 0.15, '#7ed69a', {fy: '#7ed69a'}]],
  oldpc: () => [[0, 0, 0, 0.8, 1.3, 1.7, '#d8cfb4'], [1.0, 0, 0, 1.5, 1.3, 1.3, '#d8cfb4'], [1.15, 1.3, 0.2, 1.2, 0.05, 0.9, '#2f4f3a', {fy: '#3f7f55'}]],
  laptop: (c = '#aeb6c2', scr = '#5aa7d6') => [[0, 0, 0, 1.8, 1.3, 0.15, c], [0, 0, 0.15, 1.8, 0.12, 1.15, c, {fy: scr}]],
  phone: (scr = '#9fc2ff') => [[0, 0, 0, 0.7, 0.14, 1.3, '#2b3340', {fy: scr}]],
  flip: () => [[0, 0, 0, 0.6, 0.6, 0.22, '#8c6f76'], [0, 0, 0.22, 0.6, 0.1, 0.75, '#8c6f76', {fy: '#cfe8c0'}]],
  tablet: () => [[0, 0, 0, 1.2, 0.14, 1.6, '#e3e7ee', {fy: '#6ea8fe'}]],
  tv: () => [[0.6, 0.2, 0, 0.6, 0.5, 0.25, '#3a4352'], [0, 0.45, 0.25, 1.9, 0.12, 1.1, '#2b3340', {fy: '#3d6e8f'}]],
  rack: (c, led) => { const b = [[0, 0, 0, 1.1, 1.1, 2.8, c]]; for (let i = 0; i < 4; i++) b.push([0.15, 1.1, 0.35 + i * 0.6, 0.8, 0.04, 0.12, led, {fy: led}]); return b; },
  bldg: (c, win) => { const b = [[0, 0, 0, 2.6, 1.8, 1.6, c]]; for (let i = 0; i < 3; i++) b.push([0.25 + i * 0.8, 1.8, 0.6, 0.5, 0.04, 0.5, win, {fy: win}]); return b; },
  dome: (c) => [[0, 0, 0, 2, 2, 0.6, c], [0.4, 0.4, 0.6, 1.2, 1.2, 0.5, c], [0.7, 0.7, 1.1, 0.6, 0.6, 0.3, c]],
  router: () => [[0, 0, 0, 0.9, 0.6, 0.35, '#3a4352'], [0.15, 0.1, 0.35, 0.08, 0.08, 0.6, '#3a4352'], [0.65, 0.1, 0.35, 0.08, 0.08, 0.6, '#3a4352']],
  house: () => [[0, 0, 0, 2.2, 2.2, 1.4, '#d9d4c8'], [0.3, 2.2, 0.5, 0.7, 0.05, 0.5, '#ffd98a', {fy: '#ffd98a'}], [2.2, 0.6, 0.5, 0.05, 0.7, 0.5, '#ffd98a', {fx: '#ffd98a'}],
    [-0.15, -0.15, 1.4, 2.5, 2.5, 0.3, '#b8664f'], [0.2, -0.15, 1.7, 1.8, 2.5, 0.3, '#b8664f'], [0.55, -0.15, 2.0, 1.1, 2.5, 0.3, '#b8664f']],
};
function net(danger) {
  const H = [[6, 3], [12, 2], [18, 4], [9, 8], [15, 9], [21, 10], [5, 12], [12, 14], [18, 15]];
  const mesh = [[0, 1], [1, 2], [0, 3], [1, 3], [1, 4], [2, 4], [2, 5], [3, 4], [4, 5], [3, 6], [3, 7], [4, 7], [4, 8], [5, 8], [7, 8], [6, 7]];
  const items = H.map(([x, y]) => ({x, y, boxes: DEV.hub(), k: 'hubg'}));
  const dev = (x, y, boxes, hub, k = '') => { items.push({x, y, boxes, k}); return [[x + 0.5, y + 0.5], H[hub], 'leaf']; };
  const leaves = [
    dev(10, -1.5, DEV.rack('#2f5d9e', '#9fc2ff'), 1), dev(11.5, -1.5, DEV.rack('#2f5d9e', '#9fc2ff'), 1), dev(13, -1.5, DEV.rack('#2f5d9e', '#9fc2ff'), 1),
    dev(17, -0.5, DEV.bldg('#c0602f', '#ffd9a0'), 2), dev(22.5, 5.5, DEV.rack('#3c8a5a', '#b6f0c8'), 2), dev(22.5, 7, DEV.rack('#3c8a5a', '#b6f0c8'), 5),
    dev(24.5, 9.5, DEV.dome('#7a4fa0'), 5), dev(2, 1, DEV.oldpc(), 0), dev(1.5, 5, DEV.laptop(), 0),
    dev(8.5, 11, DEV.phone(), 3), dev(10, 11.5, DEV.phone('#c39bff'), 3), dev(14, 17, DEV.flip(), 7), dev(17.5, 18, DEV.tablet(), 8),
    dev(22, 14, DEV.tv(), 8), dev(23, 12.3, DEV.laptop('#3a4352', '#7ed69a'), 5),
  ];
  if (danger) leaves.push(dev(15.5, 6, DEV.laptop('#7a2e2a', '#ff6b5e'), 4, 'bad'), dev(19.5, 12.5, DEV.laptop('#7a2e2a', '#ff6b5e'), 5, 'bad'));
  items.push({x: 0, y: 15, boxes: DEV.house(), k: danger ? 'home alarm' : 'home'}, {x: 3, y: 14.2, boxes: DEV.router(), k: 'home'});
  const links = [...mesh.map(([a, b]) => [H[a], H[b], 'mesh']), ...leaves, [[1.1, 15.6], [3.4, 14.5], 'homeln'], [[3.4, 14.5], H[6], 'homeln']];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pk = (path, cls, dur, begin) => ({path, cls, dur, begin, still: reduce});
  const packets = [
    pk([H[0], H[1], H[2], H[5]], 'blue', 5, 0.4), pk([H[3], H[4], H[8]], 'blue', 4, 1.2), pk([H[7], H[4], H[1]], 'blue', 4.5, 2),
    pk([[1.1, 15.6], [3.4, 14.5], H[6], H[3], [9, 11.5]], 'gold', 4, 0.8), pk([[1.1, 15.6], [3.4, 14.5], H[6], H[7], H[8], [18, 18.1]], 'gold', 5, 2.2),
  ];
  if (danger) packets.push(pk([[16, 6.5], H[4], H[3], H[6], [3.4, 14.5], [1.1, 15.6]], 'red', 3.2, 0.3), pk([[20, 13], H[8], H[7], H[6], [3.4, 14.5], [1.1, 15.6]], 'red', 3.6, 1.4));
  const marks = [{id: 'home', x: 1.1, y: 16.1, z: 2.6}, {id: 'router', x: 3.4, y: 14.6, z: 1.1}, {id: 'srv', x: 12, y: -1, z: 3.2}, {id: 'srv2', x: 18.3, y: 0.4, z: 2},
    {id: 'old', x: 2.8, y: 1.6, z: 2}, {id: 'mob', x: 9.5, y: 11.6, z: 1.6}, {id: 'hub', x: 12.4, y: 14.4, z: 0.6}, {id: 'bad1', x: 16.4, y: 6.6, z: 1.5}, {id: 'bad2', x: 20.4, y: 13.1, z: 1.5}];
  const {svg, pos} = isoWorld({items, links, packets, marks});
  const lab = (id, t, cls = '') => `<span class="mk ${cls}" style="left:${pos[id][0].toFixed(1)}%;top:${pos[id][1].toFixed(1)}%">${t}</span>`;
  return `<div class="sc net2 ${danger ? 'danger' : ''}">
    <p class="nh w" ${d(0.1)}><b>インターネット</b>　世界中の機械が、網の目のようにつながっています</p>
    <div class="map w" ${d(0.2)}><div class="mapin">${svg}
      ${lab('srv', '会社Aのサーバー')}${lab('srv2', '会社Bのサーバー')}${lab('old', '昔のパソコン')}${lab('mob', 'スマホ')}${lab('hub', '中継する機械')}
      ${lab('router', 'ルーター')}${lab('home', danger ? '自宅のパソコン' : '自宅のパソコン', 'gold')}
      ${danger ? lab('bad1', '悪意のあるアクセス', 'red') + lab('bad2', '悪意のあるアクセス', 'red') : ''}
    </div></div>
  </div>`;
}
function towers({rows, cols, legend}) {
  const n = rows.length;
  return `<div class="sc towers">
    <div class="legend w" ${d(0.1)}><span class="k y">${legend[0]}</span><span class="k c">${legend[1]}</span></div>
    <div class="tw">${cols.map((c, ci) => `<div class="col">
      ${c.icon ? `<div class="ci w" ${d(0.15 + ci * 0.2)}>${c.icon()}</div>` : ''}<p class="cn w" ${d(0.2 + ci * 0.2)}>${c.name}${c.sub ? `<small>${c.sub}</small>` : ''}</p>
      <div class="stack">${rows.map((r, ri) => {
        const w = c.who[ri], who = w[0], note = c.notes?.[ri];
        return `<div class="blk ${who}" style="--d:${(0.5 + ci * 0.35 + (n - 1 - ri) * 0.12).toFixed(2)}s"><span>${r}</span>${note ? `<small>${note}</small>` : ''}</div>`;
      }).join('')}</div>
      <p class="fee w" ${d(1.6 + ci * 0.2)}>${c.fee}</p>
    </div>`).join('')}</div>
  </div>`;
}

// ---------------------------------------------------------------- timelines for the robot scenes
// at(ms, fn) schedules a step (main.js cancels them when the step changes). With reduced motion, end() shows the
// finished picture at once.
const say = (root, sel, text) => { const b = root.querySelector(sel); b.classList.remove('pop'); void b.offsetWidth; b.querySelector('span').textContent = text; b.classList.add('pop'); };
const on = (root, sel, cls = 'on') => root.querySelector(sel)?.classList.add(cls);

export const PLAY = {
  back(root, at, reduce) {
    const T = ['「お問い合わせ」の合図が来たぞ', 'この合図なら、確かめて、記録して、知らせるんだね！', 'できた。画面には「送信しました」と返そう'];
    const end = () => { ['.send', '.req', '.r1', '.o-chk', '.o-db', '.o-mail', '.done'].forEach((s) => on(root, s)); on(root, '.req', 'gone'); say(root, '.bb-say', T[1]); };
    if (reduce) return end();
    root.querySelector('.bb-say span').textContent = '合図を待っています';
    at(600, () => on(root, '.send'));
    at(900, () => on(root, '.req'));
    at(1150, () => on(root, '.req', 'go'));
    at(2200, () => { on(root, '.req', 'gone'); on(root, '.bb-bot', 'got'); say(root, '.bb-say', T[0]); });
    at(3300, () => { on(root, '.r1'); say(root, '.bb-say', T[1]); });
    at(4700, () => on(root, '.o-chk'));
    at(5300, () => on(root, '.o-db'));
    at(5900, () => on(root, '.o-mail'));
    at(6800, () => { on(root, '.done'); say(root, '.bb-say', T[2]); });
  },
  seo(root, at, reduce) {
    const main = root.querySelector('.se-main'), bot = root.querySelector('.se-bot');
    const T = ['「必ず治る」「日本一安い」と書いてあるけど、確かめられる根拠が見当たらない。ちょっと怪しいから、優先順位は低めにしておこう',
      'お子さま連れの家族向けのページだな。「子ども 歯医者」と調べる人に近そうだ',
      '駅から近くて土日も開いている、と分かる。「駅近 土日 歯医者」に合いそうだ',
      '読んだ内容をもとに、調べた言葉に合う順で並べておこう'];
    const go = (x) => { main.style.setProperty('--x', x); bot.classList.add('walk'); };
    const look = (k) => { bot.classList.remove('walk'); on(root, `.p${k}`, 'look'); say(root, '.se-say', T[k]); };
    if (reduce) { main.style.setProperty('--x', 0.84); [0, 1, 2].forEach((k) => on(root, `.p${k}`, 'done')); on(root, '.rank2', 'ranked'); say(root, '.se-say', T[3]); return; }
    root.querySelector('.se-say span').textContent = 'ページを読みに行ってきます';
    at(300, () => go(0.17)); at(1600, () => look(0));
    at(4600, () => { on(root, '.p0', 'done'); go(0.5); }); at(5900, () => look(1));
    at(8600, () => { on(root, '.p1', 'done'); go(0.84); }); at(9900, () => look(2));
    at(12600, () => { on(root, '.p2', 'done'); on(root, '.rank2', 'ranked'); say(root, '.se-say', T[3]); });
  },
};
