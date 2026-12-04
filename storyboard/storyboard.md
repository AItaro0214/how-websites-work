# Storyboard: ホームページのしくみと種類

## Overview
- Target viewer: ホームページの仕組みを初めて知る小規模事業のお客様
- Tone: 暗く高級感のあるデジタルなミニチュア都市、落ち着いた丁寧な説明
- Total steps: 15
- Estimated total seconds: 165 seconds (average 11s/step)
- Zone list: HOME（家+PC+ルーター）, NET（光の回線/パケット）, DC（データセンター/サーバーラック）, DOMAIN（光る住所の看板）, BUILDER（サイト作成ツールの浮遊UIパネル）, DEAL（依頼方法の3枚カード）

## S01 全体像を見渡す
camera: OVERVIEW, zone: 全体, from: 都市の斜め上高所 -> to: 同じ高さでわずかに近づく, duration: 10s, motion: ゆっくりしたease-in-outで静かに寄る
visible: HOME・NET・DC・DOMAIN・BUILDER・DEALの全ゾーンを薄く発光させる。強調はまだなく、黒いガラス床の反射だけを目立たせる。
on-screen text:
  - headline: 「ホームページのしくみ」
  - body:
    - 「ホームページは、どのように動いているのでしょうか。」
    - 「全体の流れを順番に見ていきます。」
animation: 都市全体にシアンの光線がゆっくり流れ、各ゾーンが順に一度だけ小さく光る。
transition: カメラがHOMEのPC画面へ近づき始め、他ゾーンが少し暗くなる。

## S02 表側の画面のしくみ
camera: CLOSE-UP, zone: HOME, from: PC正面のやや斜め上 -> to: PC画面にさらに寄る, duration: 12s, motion: ゆっくりしたease-inで画面へ寄る
visible: HOMEのPC画面を明るく強調。家とルーターは薄く表示。NET・DC・DOMAIN・BUILDER・DEALは暗くする。
on-screen text:
  - headline: 「見える部分の仕組み」
  - body:
    - 「画面の見た目はHTMLやCSSで作ります。」
    - 「動きや機能はJavaScriptで作ります。」
    - 「これらが表側（フロントエンド）です。」
animation: PC画面にHTML/CSSの文字が並び、レイアウトが組み上がる。続いてJavaScriptの短いコードが打ち込まれ、ボタンが動く見本が表示される。
transition: 画面の表面が半透明になり、カメラが画面の奥側へ回り込む。

## S03 裏側で動く処理
camera: CLOSE-UP, zone: HOME, from: PC画面の横 -> to: 画面の裏側をのぞく角度, duration: 11s, motion: ゆっくりしたease-in-outで横に回る
visible: HOMEのPC画面の裏側（内部の処理エリア）を金色の光で強調。表側の画面は半透明で残す。他ゾーンは暗いまま。
on-screen text:
  - headline: 「見えない裏側の処理」
  - body:
    - 「画面の裏では、決められた処理が動いています。」
    - 「この見えない部分をバックエンドと呼びます。」
animation: 画面の裏で歯車のような光のラインが回り、入力データが処理されて結果が表側へ返る流れを光の点で示す。
transition: 処理の光がコードの文字列へ変わり、画面中央に整列する。

## S04 言葉はコンピュータへの指示
camera: CLOSE-UP, zone: HOME, from: PC画面の正面近距離 -> to: コード文字のさらに近く, duration: 10s, motion: 一定速度でゆっくり寄る
visible: HOMEのPC画面内のコード文字だけを明るく強調。PC本体は薄く、他ゾーンは暗い。
on-screen text:
  - headline: 「言葉は指示文です」
  - body:
    - 「プログラミング言語は、コンピュータへの指示文です。」
    - 「コンピュータがその指示を読み込み、動きます。」
animation: 1行ずつコードが光り、読み込まれるたびに右側の小さな結果アイコン（表示・計算・保存）が点灯する。
transition: コード表示が消え、カメラがPCからルーターへ引いて視線を移す。

## S05 自宅のパソコンで公開？
camera: DOLLY-IN, zone: HOME, from: HOME全体が見える斜め上 -> to: ルーターと回線の出口, duration: 11s, motion: なめらかなease-in-outで前進
visible: HOMEのPC・ルーター・回線出口を強調。NETの光線がうっすら見え始める。DC・DOMAIN・BUILDER・DEALは暗い。
on-screen text:
  - headline: 「自宅PCで公開も可能」
  - body:
    - 「自宅のパソコンを世界に公開することも考えられます。」
    - 「ルーターを通して、世界中とつなげる仕組みです。」
animation: PCからルーターへ、ルーターからNETへシアンの光パケットが流れ、世界へ広がる線が伸びる。
transition: 広がった光線が一度止まり、警告色の赤みを帯びた光が回線に混ざる。

## S06 自宅公開の危険性
camera: CLOSE-UP, zone: HOME, from: ルーターの正面近距離 -> to: ルーターのポート部分へさらに寄る, duration: 12s, motion: 短いease-inで寄り、警告時にわずかに止まる
visible: HOMEのルーターと回線ポートを強調。NETから戻る多数の細い光線を赤みのある色で表示。PCは暗めに残す。他ゾーンは暗い。
on-screen text:
  - headline: 「自宅公開は危険です」
  - body:
    - 「回線を通って誰でもそのPCに近づけてしまいます。」
    - 「複雑な安全対策を常に続ける必要があります。」
animation: 外部から多数の光パケットがルーターへ押し寄せ、ルーターに警告パルスが点滅する。鍵アイコンが複数現れ、常時点検が必要な様子を示す。
transition: 警告光が引き、カメラがNETを越えてDCへ移動する。

## S07 サーバーを借りる
camera: DOLLY-IN, zone: DC, from: DCの外観が見える斜め上 -> to: サーバーラックの列の前, duration: 11s, motion: 安定したease-in-outで前進
visible: DCのサーバーラック列を明るく強調。HOMEは遠景で薄く残す。NETはDCへ向かう光線だけ表示。DOMAIN・BUILDER・DEALは暗い。
on-screen text:
  - headline: 「サーバーを借りる」
  - body:
    - 「大きく高性能なコンピュータを借りるサービスがあります。」
    - 「レンタルサーバーやクラウドがその例です。」
animation: 暗かったラックが順に点灯し、天井の光ラインが安定した稼働を示す。「レンタルサーバー」「クラウド」のラベルがラック群に浮かぶ。
transition: カメラが1台のラック正面へ寄り、ファイルのアイコンが現れる。

## S08 ファイルを置いて公開
camera: CLOSE-UP, zone: DC, from: ラック正面 -> to: ラック内のファイル置き場, duration: 12s, motion: ゆっくりしたease-inで寄る
visible: DCの1台のラックとその中のファイル置き場を強調。NETの来訪者の光線をうっすら表示。HOME・DOMAIN・BUILDER・DEALは暗い。
on-screen text:
  - headline: 「借りた場所に置く」
  - body:
    - 「作ったファイルをサーバーに置き、そこへアクセスしてもらいます。」
    - 「自宅住所を公開せず、事務所を借りるイメージです。」
animation: HTML/CSS/JSのファイルアイコンがラック内に収まり、外部からの光パケットがNETを通ってそのファイルへ届く。HOMEの家アイコンが小さく引き、事務所アイコンが前に出る。
transition: ラックの上に空の看板フレームが浮かび、カメラがDOMAINへ向かう。

## S09 独自ドメインとは
camera: DOLLY-IN, zone: DOMAIN, from: DOMAIN看板の斜め上 -> to: 看板の正面, duration: 10s, motion: なめらかなease-in-outで前進
visible: DOMAINの光る看板を強調。DCは背景で薄く表示。NETの線は看板とDCを結ぶ1本だけ表示。HOME・BUILDER・DEALは暗い。
on-screen text:
  - headline: 「独自ドメインとは」
  - body:
    - 「専用のURLを使うために、独自ドメインを借ります。」
    - 「住所にあたる名前を決めるイメージです。」
animation: 看板に「example.jp」のような文字が1文字ずつ光って表示され、看板とDCの間に接続線が結ばれる。[要確認] 画面内の例示ドメイン表記は仮の例です。
transition: カメラが看板の文字と金具部分にさらに寄る。

## S10 ドメインは表札と連絡先
camera: CLOSE-UP, zone: DOMAIN, from: 看板の正面 -> to: 看板の表札部分の至近距離, duration: 11s, motion: ゆっくりしたease-inで寄る
visible: DOMAINの看板表札を強調。小さな「先着順」の刻印が光る。DCとNETは暗めに残す。他ゾーンは暗い。
on-screen text:
  - headline: 「表札と連絡先」
  - body:
    - 「商標や電話番号のように、早い者勝ちです。」
    - 「事務所の表札と連絡先の役割を持ちます。」
animation: 看板に表札フレームがはまり、電話番号風アイコンと商標風スタンプが並んで表示される。最後に「先着順」の印が一度光る。
transition: カメラがゆっくり引き始め、HOME・NET・DC・DOMAINが同時に視界に入る。

## S11 ここまでのしくみ
camera: PULL-OUT, zone: 全体, from: DOMAINの近距離 -> to: 都市全体が見える斜め上, duration: 11s, motion: ゆっくりしたease-outで引く
visible: HOME・NET・DC・DOMAINを同時に明るく表示。BUILDER・DEALはまだ薄暗い。
on-screen text:
  - headline: 「ここまでの流れ」
  - body:
    - 「作ったファイルをサーバーに置きます。」
    - 「ドメインで住所を決め、インターネットでつなげます。」
animation: HOMEのPCから作られたファイルがNETを通ってDCへ移動し、DOMAINの看板が点灯して全体が1つの流れとして光る。
transition: 流れの光が落ち着き、カメラがBUILDERゾーンの浮遊パネルへ移動する。

## S12 WordPressという選択肢
camera: CLOSE-UP, zone: BUILDER, from: 浮遊UIパネルの斜め前 -> to: WordPressパネルの正面, duration: 12s, motion: ゆっくりしたease-in-outで寄る
visible: BUILDERのWordPressを示すUIパネルを強調。DCとDOMAINの小さなアイコンをパネル横に表示。HOME・NET・DEALは暗い。
on-screen text:
  - headline: 「WordPressの特徴」
  - body:
    - 「サーバーとドメインを借りれば、安く保てます。」
    - 「PHP製で安全対策は自分で行う必要があります。」
    - 「手動操作で、人は直しやすいですが手早くは直せません。」
animation: パネルに編集画面が開き、手動で直すカーソル動作が表示される。隣にPHPのラベルと警告マークが出て、鍵アイコンを手で回す操作が示される。
transition: WordPressパネルが横にスライドし、別の一体型パネルが前に出る。

## S13 Wixなどの一体型サービス
camera: CLOSE-UP, zone: BUILDER, from: パネル群の斜め前 -> to: 一体型サービスのパネル正面, duration: 11s, motion: 一定速度でゆっくり横移動して寄る
visible: BUILDERのWix型一体型パネルを強調。DC（レンタルサーバー）のアイコンに「不要」の薄い表示を重ねる。WordPressパネルは背景で小さく残す。他ゾーンは暗い。
on-screen text:
  - headline: 「一体型サービス」
  - body:
    - 「作成ツールとサーバーがセットで使えます。」
    - 「直感的ですが作成は手動で手間がかかります。」
    - 「月額数千円からの費用がかかり続けます。」
animation: 1枚のパネル内で「作成ツール」と「クラウド」が合体するアニメーションが流れる。月額料金のメーターがゆっくり増える表示が出る。
transition: パネルが縮小し、カメラがDEALゾーンの3枚カードへ移動する。

## S14 作成を頼む3つの方法
camera: DOLLY-IN, zone: DEAL, from: 3枚カードが見える斜め上 -> to: カード群の正面, duration: 12s, motion: ゆっくりしたease-in-outで前進
visible: DEALの3枚カードを明るく強調。BUILDER・DCは背景で薄く表示。HOME・NET・DOMAINは暗い。
on-screen text:
  - headline: 「頼み方は3種類」
  - body:
    - 「① まとめて支払い、管理や修正は自分で行います。」
    - 「② 月額や更新も払い、保守も頼みます。」
    - 「③ 作るだけ頼み、月額ツールで楽に保ちます。」
animation: 3枚のカードが順に手前へ出る。①に「数十万〜数百万」[要確認]の金額帯ラベル、②に継続支払いの矢印、③に作成完了後の月額ツールアイコンが表示される。
transition: 3枚のカードが並んだまま少し引き、都市全体が背景に戻る。

## S15 比較とまとめ
camera: OVERVIEW, zone: 全体, from: DEALのやや引き -> to: 都市全体の斜め上定位置, duration: 11s, motion: ゆっくりしたease-outで引いて停止
visible: 全ゾーンを再び薄く発光させ、DEALの3枚カードとBUILDER・DC・DOMAINを少し強めに表示。HOMEは安全な選択肢として落ち着いた光で残す。
on-screen text:
  - headline: 「自分に合う形を選ぶ」
  - body:
    - 「仕組みと手間、費用のバランスで選べます。」
    - 「目的に合う方法を選ぶことが大切です。」
animation: DC・DOMAIN・BUILDER・DEALが順に一度光り、最後に3枚カードが並んで比較の表のように整列する。全体に柔らかいシアンと金色の光が残る。
transition: 動きは止まり、最後の定位置でフェードアウトして終了。

## Open questions
- S09: 例示ドメイン表記（`example.jp`）を画面に出すか。出す場合の文字列は要確認（デフォルト: 例示は出さず「あなたのドメイン」表示）。
- S14: ①の金額帯を画面に出すか。原文の「数十万から数百万」をそのまま表示するか要確認（デフォルト: 原文どおり表示）。
