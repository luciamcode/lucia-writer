# AGENTS.md — Lucia Writer 開発引き継ぎ書

このファイルは、Lucia Writer の開発に関わる人間とAI（Antigravity、ChatGPT、Museなど）への共通の引き継ぎ書です。作業前に必ず読んでください。利用者向けの説明は `README.md` にあります。

## プロジェクト概要

- Lucia専用のオフラインテキストエディタ（Androidアプリ）。原稿1件の編集・自動保存、TXT/MD入出力、自作JavaScript拡張機能によるテキスト変換が中心。
- 構成: Capacitor 7 / HTML / CSS / JavaScript ＋ Android標準ファイル選択のための小さなJavaプラグイン（`android-template/`）。
- アプリID: `jp.lucia.writer`（変更禁止。上書き更新ができなくなる）
- バージョン名: `package.json` の `version`。versionCode はCIの実行番号で自動的に増える。
- アプリ本体は完全オフライン。通信・広告・アカウント・外部AI連携を勝手に追加しないこと。INTERNET権限は意図的に除去されている。

## 絶対に守ること

1. **このリポジトリは公開されている。** 原稿、個人的な拡張機能、個人情報、テスト用の実データは絶対にコミットしない。テストデータは架空の最小限のものだけを使う。
2. **秘密情報をコミットしない。** 署名鍵（`*.p12` / `*.keystore` / `*.jks`）、パスワード、トークン、base64化した鍵文字列を、コード・ログ・Issue・PRのどこにも書かない。
3. **署名鍵は既に存在し、GitHub Secrets（`ANDROID_KEYSTORE_BASE64` / `ANDROID_KEYSTORE_PASSWORD`）に登録済み。** 鍵を再生成すると署名が変わり、既存アプリへの上書き更新ができなくなる。`.github/workflows/create-signing-key.yml` は二度と実行しない（公開リポジトリでは動かないガード付きだが、条件を外す変更も禁止）。
4. **ワークフロー（`.github/workflows/`）とSecretsまわりの変更は、所有者の承認を得てから。** 特にSecretsの値を表示・出力するような変更は禁止。
5. **ユーザーデータを壊さない。** 原稿と拡張機能は端末内 `localStorage` のキー `lucia-writer-v1` に保存されている。保存形式を変える場合は、旧形式からの移行処理を必ず用意し、移行できない場合でも既存データを消さないこと。
6. **拡張機能の実行境界を弱めない。** ユーザーコードは `sandbox=allow-scripts`（allow-same-originなし）の隔離フレーム内のWorkerでのみ実行し、CSPで通信を禁止している。`www/runner.html` / `www/runner.js` / CSPの変更は慎重に。

## ディレクトリ構成

| パス | 内容 |
| --- | --- |
| `www/index.html` / `www/style.css` | 画面とスタイル（日本語UI、ライト/ダーク切替） |
| `www/app.js` | アプリ本体（編集、自動保存、ファイル入出力、拡張機能UI） |
| `www/core.js` | 検証・変換などの純粋ロジック（Nodeテスト対象） |
| `www/runner.html` / `www/runner.js` | 拡張機能の隔離実行環境 |
| `android-template/` | Android用Javaプラグイン（ビルド時に生成先へコピーされる） |
| `scripts/prepare-android.cjs` | Androidプロジェクト生成、Manifest調整、versionCode設定、Capacitor sync |
| `tests/core.test.cjs` | Node単体テスト |
| `tests/browser_smoke.py` | ブラウザ操作テスト |
| `.github/workflows/build-apk.yml` | 手動実行のみのAPKビルド＋署名＋検証 |

`android/` と `node_modules/` は生成物なのでコミットしない（`.gitignore` 済み）。

## 開発コマンド

```bash
npm ci            # 依存関係の取得（package-lock.json で固定）
npm test          # 単体テスト
python3 -m http.server 8000 --directory www   # ブラウザ確認（ファイル入出力はブラウザ方式になる）
npm run android:prepare   # Androidプロジェクト生成（要: ローカルAndroid SDK）
```

- Node.js 22 / Java 21 / Android SDK 35 が前提。
- ブラウザ確認では自動保存がオリジンごとに分かれる。実機のデータとは別物。

## ビルドとリリース

- APKビルドは GitHub Actions の「APKを作る」ワークフローを**手動実行**する（pushでは動かない）。成果物 `LuciaWriter-APK`（APK入りZIP）は7日間保持。
- 署名はSecretsの鍵でCIが行い、`apksigner verify` まで通ることが成功条件。
- 更新はアンインストールせず上書きインストールする。更新前に原稿と拡張機能JSONのバックアップを取る運用。
- CIで `sdkmanager` を呼ぶときはフルパス（`$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager`）を使う。ランナーのPATHに無い。
- 将来Capacitorを上げてcompileSdkが37になったら、SDKパッケージ名は `platforms;android-37.0`（マイナーバージョン付き）。`platforms;android-37` は存在しない。

## 変更の進め方（複数AI・複数人で触る場合）

- `main` を直接書き換えず、作業用ブランチで変更し、差分を確認してから取り込む。複数のAIが同時に `main` を触らない。
- 1つの変更は1つの目的に絞る。ついでのリファクタリングや整形を混ぜない。
- 変更したら `npm test` を通す。UIや保存形式に触れたら、ブラウザ確認と、可能なら実機確認の観点をPRや報告に書く。
- 大きな機能追加（画面追加、データモデル変更）は、実装前に設計を所有者と相談する。既存データの移行方法を設計に含めること。

## 現在の方向性（2026-12-22時点）

- 別アプリ「執筆ノ間」（タブ／プロジェクト管理、アウトライナー、タグ、没箱などを持つ構成・断片管理ツール）の機能を、Lucia Writerへ統合する構想がある。設計は所有者とChatGPTの間で相談中なので、統合の実装は設計が固まってから着手すること。データモデルをいきなり一本化せず、まず別画面として移植し、後から橋渡し（ノード⇔原稿の行き来）を付ける段階案が有力。
- スマホ中心の開発（GitSync等）を想定しているため、ビルドはCI任せで完結する形を維持する。
