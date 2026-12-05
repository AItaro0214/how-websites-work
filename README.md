# ホームページの、しくみ。

ホームページがどのような仕組みで動いているのか、どんな作り方・頼み方があるのかを、3Dの街のミニチュアで順番に解説するページです。「進む」「戻る」ボタン（またはキーボードの ← →）で進めます。

## 中身
- `index.html`, `css/`, `js/` … 解説ページ本体（Three.js + GSAP、ビルド不要の静的ファイル）
- `js/steps.js` … 16ステップの文章・カメラ・演出の設定
- `assets/models/*.glb` … Blender で作った3Dモデル（`blender/build_assets.py` で再生成できます）
- `assets/video/` … 軽量表示で使う背景の映像（各ステップの移動 `go_NN.mp4` と繰り返し `loop_NN.mp4`、カメラの記録 `poses.json`）。ページを `?capture` 付きで開き、1コマずつ描いて書き出したものです
- `assets/audio/bgm.m4a` … BGM（自作。最初のクリックかキー操作で鳴り始め、右上のボタンで止められます）

## 表示のしかた
- 速いPCとスマホでは、街をすべて3Dで描きます。
- 内蔵GPUなどで3Dが重いPCでは、自動で「軽量表示」になります。街は前もって書き出した映像を流し、データの流れや地球儀だけを3Dで重ねます。
- 右下のボタンで「3Dで表示」と「軽量表示」を切り替えられます。

## 手元で見る
静的ファイルなので、任意のWebサーバーで開けます。

```
python -m http.server 8000
```

## 使っているもの
- [Three.js](https://threejs.org/)（MIT License, `vendor/three/LICENSE`）
- [GSAP](https://gsap.com/)（Standard License）
- 地面のテクスチャ：[Poly Haven](https://polyhaven.com/)（CC0）の asphalt_02 / rectangular_paving / leafy_grass / brushed_concrete
- フォント：Google Fonts の Zen Kaku Gothic New / Shippori Mincho B1 / JetBrains Mono（SIL Open Font License）
