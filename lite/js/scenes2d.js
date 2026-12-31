// The 2D pictures. Each returns HTML; the motion is CSS (animation delays in --d), so nothing runs in JS after drawing.
// Colours mean the same thing in every picture: gold = you, teal = the company you rent from,
// lilac = the maker you hire, light blue = the visitor, red = danger.
import {ICON} from './iso.js';

const d = (s) => `style="--d:${s}s"`;
const zone = (cls, head, inner, delay = 0) => `<div class="zone ${cls} w" ${d(delay)}><p class="zh">${head}</p><div class="zb">${inner}</div></div>`;
const arr = (label, delay = 0, cls = '') => `<div class="arr ${cls} w" ${d(delay)}><i></i><span>${label}</span></div>`;
const globe = `<svg class="globe" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27"/><ellipse cx="32" cy="32" rx="12" ry="27"/><path d="M5 32h54M9 19h46M9 45h46"/></svg>`;
const srvBox = (inner = '', cls = '') => `<div class="m1 ${cls}"><i class="led"></i><div class="mb">${inner}</div></div>`;
const rooms = () => Array.from({length: 12}, (_, k) => `<i class="${k === 9 ? 'me' : 't' + (k % 5)}"></i>`).join('');
const db = (rows = '') => `<div class="db"><b></b><div class="dbr">${rows}</div></div>`;

export const SCENES = {
  intro: () => `<div class="sc intro">
    <div class="hero">
      <div class="obj w" ${d(0.2)}>${ICON.phone()}<p>見る人</p></div>
      ${arr('インターネット', 0.7, 'long')}
      <div class="obj w" ${d(1.1)}><div class="float">${ICON.files()}</div>${ICON.dc()}<p>ファイルを置いた<br>コンピュータ</p></div>
    </div>
    <ol class="toc">${['中身', '置き場所', '名前', '作り方', '頼み方'].map((s, i) => `<li class="w" ${d(1.6 + i * 0.12)}><b>${i + 1}</b>${s}</li>`).join('')}</ol>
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

  back: () => `<div class="sc flow">
    ${zone('z-view', '見る人の画面', `<div class="win"><div class="wbar"><i></i><i></i><i></i></div>
      <div class="form"><label>お名前</label><span class="in">山田</span><label>内容</label><span class="in tall">予約の日を変えたい</span><button tabindex="-1" class="send">送信</button><p class="done">送信しました</p></div></div>`)}
    ${arr('送信', 0.9)}
    ${zone('z-hide', 'サーバーの中（見えない部分）', `<ol class="proc">
      <li ${d(1.4)}><b>1</b>受け取る</li>
      <li ${d(2.1)}><b>2</b>入力を確かめる<small>空欄はないか・会員か</small></li>
      <li ${d(2.8)}><b>3</b>データベースに記録${db('<i></i><i></i><i class="new"></i>')}</li>
      <li ${d(3.5)}><b>4</b>担当者にメールで知らせる</li></ol>`, 0.5)}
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
    <div class="dcb w" ${d(0.2)}><p class="dct">データセンター（建物）</p>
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

  overview: () => `<div class="sc overview"><ol>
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

  seo: () => `<div class="sc seo">
    <div class="crawl w" ${d(0.2)}><p class="sh">1　巡回して集める</p><div class="pages">${Array.from({length: 12}, (_, i) => `<i ${d(0.4 + i * 0.12)}></i>`).join('')}</div></div>
    <div class="rank w" ${d(1.2)}><p class="sh">2　言葉に合う順に並べる</p><div class="q">近くの 歯医者</div>
      <ol><li>Aデンタル</li><li class="you">あなたのページ</li><li>B歯科</li><li>C医院</li></ol></div>
    <ul class="tips">${['調べる人の言葉で書く', '題名と見出しを整える', 'スマホで見やすく、速く', 'ほかのサイトから紹介される'].map((s, i) => `<li class="w" ${d(2.4 + i * 0.15)}>${s}</li>`).join('')}</ul>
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
      <div class="st-rack">${Array.from({length: 6}, (_, k) => `<i class="${k === 3 ? 'pull' : ''}"></i>`).join('')}</div>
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

function net(danger) {
  const crowd = Array.from({length: 4}, (_, i) => {
    const bad = danger && (i === 1 || i === 3);
    return `<div class="dev ${bad ? 'bad' : ''} w" ${d(0.9 + i * 0.15)}>${ICON.phone(bad ? '#ff6b5e' : '#9fc2ff')}${bad ? '<em>悪意のあるアクセス</em>' : ''}</div>`;
  }).join('');
  return `<div class="sc net ${danger ? 'danger' : ''}">
    <div class="node home w" ${d(0.1)}><div class="hp">${ICON.house()}<div class="mini">${ICON.pc()}</div></div><p>自宅のパソコン</p></div>
    <div class="link w" ${d(0.4)}><i></i><i></i><i></i></div>
    <div class="node w" ${d(0.5)}>${ICON.router()}<p>ルーター</p></div>
    <div class="link w" ${d(0.6)}><i></i><i></i><i></i></div>
    <div class="node w" ${d(0.7)}>${globe}<p>インターネット</p></div>
    <div class="link w" ${d(0.8)}><i></i><i></i><i></i></div>
    <div class="node crowd"><div class="devs">${crowd}</div><p>世界中の見る人</p></div>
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
