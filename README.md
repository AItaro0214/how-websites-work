# ホームページの、しくみ。

ホームページがどのような仕組みで動いているのか、どんな作り方・頼み方があるのかを、3Dの街のミニチュアで順番に解説するページです。「進む」「戻る」ボタン（またはキーボードの ← →）で進めます。

## 中身
- `index.html`, `css/`, `js/` … 解説ページ本体（Three.js + GSAP、ビルド不要の静的ファイル）
- `js/steps.js` … 15ステップの文章・カメラ・演出の設定
- `assets/models/*.glb` … Blender で作った3Dモデル（`blender/build_assets.py` で再生成できます）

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
