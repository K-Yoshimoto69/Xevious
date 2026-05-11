# Xevious-like Shooter Prototype

Browser only (no build tool) で動く最小シューティングです。

## 起動方法

`index.html` をブラウザで開くだけです。

## 操作

- 移動: 矢印キー
- ショット: Z
- リスタート: R

## 次の拡張候補

- 敵の隊列出現と弾発射
- 地上物レイヤー追加（空中/地上攻撃の分離）
- ボス戦
- 効果音/BGM
- TypeScript + Phaser への移行

## TypeScript + Phaser 版にするには

この環境では `npm` が見つからないため自動セットアップできませんでした。  
`npm` が使える状態になったら次を実行してください。

```bash
npm create vite@latest . -- --template vanilla-ts
npm install phaser
```

その後、`src/main.ts` に Phaser のシーン実装を移植すれば同じ構成で動かせます。
