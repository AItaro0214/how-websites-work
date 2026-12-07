// The 18 steps: text, camera, world state, anchored labels and side overlays.
// cam(w) returns world-space {pos, target, fov, inside?}; w.at(frame, [x, y, z]) converts from a zone's local frame.
// `inside` ('house' | 'dc') makes the camera walk through that building's doorway when entering or leaving.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const pros = (items) => `<ul class="pc">${items.map(([k, s]) => `<li class="${k === '○' ? 'pro' : 'con'}"><b>${k === '○' ? '良い点' : '注意点'}</b><span>${s}</span></li>`).join('')}</ul>`;
const LIT = {racks: 'on', files: 'placed', sign: 'lit'};

export const STEPS = [
  {
    kicker: 'INTRODUCTION', title: 'ホームページの、しくみ。',
    body: ['毎日のように見ているホームページは、どこで、どのように動いているのでしょうか。', '夜の街に見立てて、順番にご案内します。'],
    cam: () => ({pos: V(-40, 58, 66), target: V(2, 0, -2), fov: 40}),
    state: {net: 0.5, visitors: 0.5},
    labels: [{a: 'house', t: '自宅', s: 'HOME'}, {a: 'globe', t: 'インターネット', s: 'NETWORK'}, {a: 'dc', t: 'データセンター', s: 'SERVER'}, {a: 'builder', t: '作成ツール', s: 'BUILDER'}],
  },
  {
    kicker: '01 ── 表側', title: '目に見えている部分',
    body: ['ホームページの画面は、HTML や CSS という言葉で、文章の並びや色・形を決めています。', 'ボタンを押すと動く、といった動きや機能は JavaScript で書きます。', 'この目に見える側を、フロントエンドと呼びます。'],
    cam: (w) => ({pos: w.at('house', [1.35, 2.05, 0.8]), target: w.at('house', [0.3, 1.74, -1.55]), fov: 38, inside: 'house'}),
    state: {screen: 'code', layers: 1, focus: ['HOME'], layersAt: 5.2},
  },
  {
    kicker: '02 ── 裏側', title: '見えない裏側の処理',
    body: ['画面の裏では、あらかじめ決められた処理が動いています。', 'たとえば、お問い合わせの受け付けや、会員かどうかの確認です。', '利用する人からは見えないこの部分を、バックエンドと呼びます。'],
    cam: (w) => ({pos: w.at('house', [2.45, 2.35, -0.55]), target: w.at('house', [0.3, 1.9, -1.95]), fov: 42, inside: 'house'}),
    state: {screen: 'site', layers: 0.55, backend: 1, focus: ['HOME']},
    labels: [{a: 'backend', t: 'バックエンド', s: 'BACK END'}],
  },
  {
    kicker: '03 ── 言葉の正体', title: 'コンピュータへの指示文',
    body: ['HTML や JavaScript などの言葉は、どれもコンピュータへの指示文です。', 'パソコンは書かれた指示を読み込み、その通りに計算し、表示し、保存します。'],
    cam: (w) => ({pos: w.at('house', [0.02, 1.74, -0.18]), target: w.at('house', [0.02, 1.72, -1.79]), fov: 40, inside: 'house'}),
    state: {screen: 'exec', exec: 1, focus: ['HOME']},
  },
  {
    kicker: '04 ── 公開する', title: '自宅のパソコンを、世界へ',
    body: ['指示文の入ったパソコンを公開すれば、自宅のルーターを通って世界中とつながり、誰でも見られるようになります。', '仕組みのうえでは、自宅のパソコンでも公開はできるのです。'],
    cam: () => ({pos: V(-37, 7, 24), target: V(-8, 9, 6), fov: 46}),
    state: {screen: 'public', routes: {home: 1, visitors: 0.8}, visitors: 1, net: 1, focus: ['HOME']},
    labels: [{a: 'house', t: '自宅のルーターから', s: 'ROUTER'}, {a: 'globe', t: '世界中とつながる', s: 'INTERNET'}],
  },
  {
    kicker: '05 ── その危険', title: '誰でも、近づけてしまう',
    body: ['公開したパソコンには、回線を通って世界中からアクセスできます。悪意のあるアクセスも例外ではありません。', 'できなくはありませんが、複雑な安全対策を、休まず意識し続ける必要があります。'],
    cam: (w) => ({pos: w.at('house', [-0.85, 2.0, 1.0]), target: w.at('house', [-2.45, 1.55, -0.2]), fov: 46, inside: 'house'}),
    state: {screen: 'attack', routes: {home: 1, visitors: 1}, routeMode: 'attack', attack: 1, visitors: 1, net: 1, focus: ['HOME']},
    overlay: `<div class="ov warn"><p class="ov-h">ずっと続ける対策の例</p><ul class="chips"><li>ソフトの更新</li><li>不正アクセスの見張り</li><li>攻撃の遮断</li><li>データの控え</li></ul></div>`,
  },
  {
    kicker: '06 ── サーバー', title: 'コンピュータを貸すビル',
    body: ['そこで、サーバーと呼ばれる大きく高性能なコンピュータを、企業や個人に貸し出すサービスがあります。それが、レンタルサーバーやクラウドです。', 'サーバーは、データセンターと呼ばれる建物の中に置かれています。'],
    cam: (w) => ({pos: w.at('dc', [12, 6.5, 27]), target: w.at('dc', [-1.8, 4.6, 2]), fov: 42}),
    state: {routes: {dc: 0.5}, net: 0.7, focus: ['DC']},
    labels: [{a: 'dc', t: 'データセンター', s: 'DATA CENTER'}],
  },
  {
    kicker: '07 ── 中に入る', title: 'ずらりと並ぶサーバー',
    body: ['中には、高性能なコンピュータがずらりと並んでいます。', 'レンタルサーバーやクラウドを借りた人は、この中の一部を、自分の場所として使います。'],
    cam: (w) => ({pos: w.at('dc', [0, 1.75, 2.2]), target: w.at('dc', [0, 1.2, -6]), fov: 46, inside: 'dc', dur: 5.2}),
    state: {racks: 'boot', bootAt: 4.2, routes: {dc: 0.6}, net: 0.7, focus: ['DC']},
    labels: [{a: 'hall', t: 'サーバー', s: 'SERVERS', delay: 5.2}],
  },
  {
    kicker: '08 ── ファイルを置く', title: '事務所を借りるように',
    body: ['ほとんどの人は、先ほどの言葉で書いた数個のファイルをサーバーに置き、見る人にはそこへアクセスしてもらいます。', '自宅の住所を公開してそこで仕事をする代わりに、事務所を借りて拠点にするのと似ています。'],
    cam: (w) => ({pos: w.at('dc', [-0.45, 1.7, 1.4]), target: w.at('dc', [0.75, 1.4, -0.15]), fov: 44, inside: 'dc'}),
    state: {racks: 'on', files: 'fly', routes: {upload: 1, dc: 1, dcIn: 1, visitors: 0.7}, routeMode: 'serve', visitors: 1, net: 1, focus: ['DC']},
    labels: [{a: 'rackFocus', t: '置いたファイル', s: 'YOUR FILES', delay: 3.6}],
    overlay: `<div class="ov analogy"><div class="an no"><span class="ic">⌂</span><p>自宅の住所を公開して<br>そこで仕事をする</p></div><div class="arrow">→</div><div class="an yes"><span class="ic">▦</span><p>事務所を借りて<br>拠点にする</p></div></div>`,
  },
  {
    kicker: '09 ── ドメイン', title: '自分だけの URL',
    body: ['専用の URL を持つために、独自ドメインを借りることもできます。', '「https://example.com」なら、example.com の部分がドメインです。'],
    cam: (w) => ({pos: w.at('sign', [1.8, 3.4, 6.2]), target: w.at('sign', [0, 1.1, 0]), fov: 40}),
    state: {racks: 'on', files: 'placed', sign: 'type', routes: {sign: 1}, focus: ['DOMAIN', 'DC']},
    labels: [{a: 'sign', t: '独自ドメイン', s: 'DOMAIN', delay: 1.4}],
  },
  {
    kicker: '10 ── 表札と連絡先', title: '早い者勝ちの表札',
    body: ['ドメインは、商標や電話番号に似ています。同じものは一つしかなく、早い者勝ちです。', '「ここが私の事務所の表札であり、連絡先です」と示す役割を持ちます。'],
    cam: (w) => ({pos: w.at('sign', [-0.35, 0.62, 3.3]), target: w.at('sign', [-0.25, 0.72, 0]), fov: 40, maxPull: 1.05}),
    overlayPos: 'low',
    state: {...LIT, sign: 'plate', focus: ['DOMAIN']},
    overlay: `<div class="ov like"><p class="ov-h">ドメインに似ているもの</p><ul class="chips gold"><li>事務所の表札</li><li>電話番号</li><li>商標</li></ul><p class="ov-n">同じ名前は一つだけ。先に取った人のものになります。</p></div>`,
  },
  {
    kicker: '11 ── ここまで', title: 'しくみの全体像',
    body: ['言葉で書いたファイルを、借りたサーバーに置く。', '独自ドメインを表札にして、インターネットを通じて見に来てもらう。', 'ホームページは、おおむねこの仕組みで動いています。'],
    cam: () => ({pos: V(34, 30, 50), target: V(2, 3, -6), fov: 42}),
    state: {...LIT, routes: {dc: 1, sign: 1, visitors: 1}, routeMode: 'serve', visitors: 1, net: 1, focus: ['DC', 'DOMAIN']},
    labels: [{a: 'house', t: '① 作る', s: 'MAKE'}, {a: 'dc', t: '② サーバーに置く', s: 'HOST'}, {a: 'sign', t: '③ ドメインで案内', s: 'DOMAIN'}, {a: 'visitors', t: '④ 見に来てもらう', s: 'VISIT'}],
  },
  {
    kicker: '12 ── 作り方①', title: 'WordPress という道具',
    body: ['コードを見たり書いたりせずに、直感的にホームページを操作できる道具があります。その代表が WordPress です。'],
    cam: (w) => ({pos: w.at('wp', [0.35, 2.55, 4.7]), target: w.at('wp', [0.05, 1.95, 0]), fov: 40}),
    state: {...LIT, wp: 1, focus: ['BUILDER']},
    labels: [{a: 'wpServer', t: 'レンタルサーバー', s: 'SERVER'}, {a: 'wpSign', t: 'ドメイン', s: 'DOMAIN'}],
    overlay: `<div class="ov list">${pros([['○', 'レンタルサーバーやクラウドとドメインを借りるだけで、安く維持できる'], ['○', '手で操作するので、人が直しやすい'], ['△', 'PHP という言語で作られており、近年はセキュリティのリスクが高まっている'], ['△', '手作業が前提で、AI などで手早く直すのは難しい'], ['△', 'セキュリティ対策も、自分で操作する必要がある']])}</div>`,
  },
  {
    kicker: '13 ── 作り方②', title: 'サーバーと道具が一体のサービス',
    body: ['月額料金を払えば、サーバーと作成ツールをセットで借りられるサービスもあります。Wix などがその例です。'],
    cam: (w) => ({pos: w.at('wix', [-0.35, 2.55, 4.7]), target: w.at('wix', [0.05, 1.95, 0]), fov: 40}),
    state: {...LIT, wix: 1, focus: ['BUILDER']},
    labels: [{a: 'wixCloud', t: 'サーバー込み', s: 'ALL IN ONE'}],
    overlay: `<div class="ov list">${pros([['○', '直感的に作れる'], ['○', 'レンタルサーバーなどを別に借りなくてよい'], ['△', '作成はやはり手作業なので、手間がかかる'], ['△', '月額数千円からの費用が、かかり続ける']])}</div>`,
  },
  {
    kicker: '14 ── 人に頼む', title: '頼み方は、おおむね3つ',
    body: ['作成を人に頼む場合の頼み方は、おおむね3種類です。', '費用の払い方と、公開後の管理を誰が担うかが違います。'],
    cam: (w) => ({pos: w.at('deal', [-1.5, 2.3, 7.4]), target: w.at('deal', [-1.25, 1.75, 0]), fov: 42}),
    state: {...LIT, deal: 1, focus: ['DEAL']},
    compact: true,
  },
  {
    kicker: 'SUMMARY', title: '自分に合う形を選ぶ',
    body: ['仕組みと手間、費用のつり合いを見て、目的に合う形を選ぶことが大切です。'],
    cam: () => ({pos: V(-40, 60, 70), target: V(4, 0, -3), fov: 40}),
    state: {...LIT, deal: 1, wp: 1, wix: 1, routes: {dc: 0.6, sign: 0.6, visitors: 0.5}, routeMode: 'serve', visitors: 0.7, net: 0.8, focus: ['DC', 'DOMAIN', 'BUILDER', 'DEAL']},
    overlay: `<div class="ov table"><table>
      <thead><tr><th>形</th><th>お金</th><th>公開後の手間</th></tr></thead>
      <tbody>
        <tr><th>WordPress<small>＋サーバー・ドメイン</small></th><td>安く維持しやすい</td><td>手作業で更新。安全対策も自分で</td></tr>
        <tr><th>一体型サービス<small>Wix など</small></th><td>月額数千円〜、かかり続ける</td><td>手作業で更新。サーバー管理は不要</td></tr>
        <tr><th>まとめて依頼</th><td>数十万〜数百万円</td><td>サーバー管理や修正は自分で</td></tr>
        <tr><th>保守まで依頼</th><td>制作費＋月額・更新費</td><td>保守も任せられる</td></tr>
        <tr><th>作るだけ依頼</th><td>制作費＋ツールの月額</td><td>月額制ツールで楽に保つ</td></tr>
      </tbody></table></div>`,
  },
  {
    kicker: 'APPENDIX ── 見つけてもらう', title: '検索で上に出るための工夫',
    body: ['Google などの検索エンジンは、世界中のページを自動で巡回して集め、調べられた言葉に合うものから順に並べています。', 'この順位で上に出やすくする工夫を、SEO（検索エンジン最適化）と呼びます。', '中身の分かりやすさ、スマホでの見やすさ、表示の速さ、ほかのサイトからの紹介などが、順位を決める手がかりになります。'],
    cam: () => ({pos: V(34, 46, -52), target: V(0, 4, -6), fov: 50}),
    state: {...LIT, routes: {dc: 1, sign: 1, visitors: 1}, routeMode: 'serve', visitors: 1, net: 1, focus: ['DC', 'DOMAIN']},
    overlayPos: 'high',
    labels: [{a: 'globe', t: '検索エンジン', s: 'SEARCH'}, {a: 'visitors', t: '調べる人', s: 'VISITORS'}],
    overlay: `<div class="ov like"><p class="ov-h">SEOの工夫の例</p><ul class="chips gold"><li>調べる人の言葉で書く</li><li>題名と見出しを整える</li><li>スマホで見やすく、速く</li><li>ほかのサイトから紹介される</li></ul></div>`,
  },
  {
    kicker: 'APPENDIX ── 入り口の変化', title: '検索だけが入り口ではない',
    body: ['いまはホームページの数があまりに多く、検索結果から直接たどり着いてもらうのは簡単ではありません。', 'そのため、AI に質問して回答の中で紹介される、求人ページや SNS の投稿から公式サイトへ移る、といった道筋で見られることが多くなっています。'],
    cam: () => ({pos: V(-62, 50, -34), target: V(-4, 12, -8), fov: 50}),
    state: {...LIT, routes: {dc: 1, sign: 1, visitors: 1}, routeMode: 'serve', visitors: 1, net: 1, focus: ['DC', 'DOMAIN']},
    labels: [{a: 'visitors', t: 'さまざまな入り口から', s: 'ENTRY POINTS'}],
    overlay: `<div class="ov like"><p class="ov-h">ホームページへの入り口</p><ul class="chips gold"><li>検索エンジン</li><li>AI検索・AIの回答</li><li>求人ページ</li><li>SNS</li></ul><p class="ov-n">どの入り口から来た人も、最後は公式のホームページで確かめます。受け止める場所として整えておくことが大切です。</p></div>`,
  },
];
