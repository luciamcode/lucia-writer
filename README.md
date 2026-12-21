# Lucia Writer — Android 試作版 v0.1.0

Lucia専用のオフラインテキストエディタ。HandyFlowyのように、自作JavaScriptを登録して育てていく仕組みを目指したオリジナルアプリ。Capacitor 7 / HTML / CSS / JavaScript と、Android標準ファイル選択のための小さなJavaプラグインで構成。

## できること
- 日本語UI、大きめのボタン、ライト／ダーク切替、文字数表示。
- 原稿1件を端末内に自動保存（アプリを閉じても復元）。上限は100万UTF-16コード単位。
- UTF-8のTXT・MDファイルを開く／保存する。Markdownはテキストとして編集（プレビューなし）。
- JavaScript拡張機能の追加・編集・削除、個別JS保存、JSON全件バックアップ、JS・JSON読込（追加方式）。
- 選択範囲または全文の変換、結果確認、反映、直後の変換取り消し。
- 三点リーダー統一、行末空白除去、連続空行整理のサンプルを同梱。
- 通信不要。外部AI、API、広告、アカウント登録なし。Androidのファイル選択で端末内を選べばオフラインで入出力できる。

## 0. 無料で使う条件
GitHub Freeの非公開リポジトリと標準Linuxランナーの無料枠内でビルドする構成。実行は手動のみ（pushのたびに課金されない）。無料枠は変更される可能性があるためGitHubの Settings → Billing and licensing で使用量・上限を確認し、追加課金を希望しない場合は支出を許可しない設定にする。APKは自分用に直接インストールするのでGoogle Playへの登録・公開は不要。開発時の依存取得とAPKビルド／ダウンロードにはインターネットが必要。アプリ本体の利用はオフライン。

## 1. 最初にGitHubへ置く（スマホ中心）
1. GitHubで **Private（非公開）** の空リポジトリを作る。例: lucia-writer。READMEの自動作成は不要。
2. このZIPを展開。LuciaWriter フォルダの **中身** をリポジトリのルートに置く。隠しフォルダ .github と .gitignore も必ず含める。package.json と .github が同じ階層になること。
3. GitSyncでリポジトリを接続／クローンしたローカルフォルダにファイルをコピーし、コミットしてpush。既存履歴と競合しないよう新規リポジトリで行う。初回はスマホのファイル管理アプリで隠しファイルの表示を有効化。GitHubの認証でワークフローファイルのpushが拒否されたら、利用する認証方式にActionsワークフロー更新権限があるか確認する（個人アクセストークンを使う場合は対象リポジトリだけに必要最小限の権限を付ける）。GitSyncの操作名はバージョンにより異なる。
4. GitHubのブラウザ画面でリポジトリの Actions に「初回だけ署名鍵を作る」「APKを作る」が出ていることを確認。表示されない場合、.github/workflows がアップロードされているか、Actionsが有効かを確認。

## 2. 初回のみ：同じ署名でずっと更新するための準備
**署名鍵を紛失すると同じアプリとして上書き更新できない。鍵、パスワード、Base64文字列はいずれも秘密。公開リポジトリやチャット、ソースコードには貼りつけない。**
1. 非公開リポジトリの Actions → 初回だけ署名鍵を作る → Run workflow。
2. 入力欄に CREATE と入力し、Run workflow。完了した実行ページの Artifacts から PRIVATE-signing-key をダウンロード。
3. ZIPを安全な場所で展開。lucia.p12 が署名鍵、ANDROID_KEYSTORE_PASSWORD.txt がパスワード、ANDROID_KEYSTORE_BASE64.txt が鍵をGitHub Secretsに登録するための文字列。
4. GitHubリポジトリの Settings → Secrets and variables → Actions → New repository secret を2回使い、以下を登録する。文字列の先頭末尾に空白・改行を加えない。
   - Name: ANDROID_KEYSTORE_BASE64 / Secret: 同名txtの全内容
   - Name: ANDROID_KEYSTORE_PASSWORD / Secret: 同名txtの全内容
5. 鍵をオフラインまたは暗号化した安全な保管先（例：パスワード保管庫、暗号化バックアップ）に保存。登録確認後、GitHub上の署名鍵Artifactを削除し、不要な展開ファイルやクリップボードを消去する。Artifactは1日で期限切れになるが、ダウンロードしたコピーは自動消去されない。
6. **このワークフローは二度と実行しない。** 再生成すると署名が変わる。秘密情報をソースと一緒にpushしない。

GitHub上に鍵を一時的に置きたくない場合は、PCやAndroid上の利用可能なJDKのkeytoolで自分で生成してもよい。署名鍵の形式はPKCS12、エイリアス lucia、鍵パスワードとストアパスワードは同じにする。base64を1行に変換し、上記2つのSecretsに登録。

## 3. APKを生成してインストール
1. GitHubの Actions → APKを作る → Run workflow（ブランチ main 等を指定）。数分〜十数分以上かかる場合あり。
2. 成功した実行の Artifacts → LuciaWriter-APK をダウンロード。これはAPK入りZIPなので展開する。
3. 展開した LuciaWriter.apk をAndroidのファイル管理アプリから開く。Androidの「この提供元のアプリを許可」が求められたら、自分で作成したAPKであることを確認して許可し、インストールする。不要になったら許可をオフにする。
4. インストールしたLucia Writerを起動。テスト原稿で保存、読み込み、再起動後の自動保存、拡張機能を試す。Playプロテクトの警告や端末独自制限が出る場合は、内容を確認し、不明な警告をむやみに回避しない。

APKは7日間保存される。必要なAPKは自分の端末に保存しておく。

## 4. 更新方法
- www/index.html、style.css、app.js等を必要に応じて編集。GitSyncでcommit/pushして「APKを作る」を再実行。
- 新規APKをアンインストールせずに上書きインストールする。アプリID jp.lucia.writer と署名鍵を維持し、同じリポジトリ・ワークフローを使う。versionCode はビルド実行番号で増加する。過去の実行の再実行では番号は増えないため、新しい手動実行を使う。
- バージョン名は package.json の version を変更できる。更新前にTXT/MD、JSONのバックアップを取る。
- 拡張機能を追加するだけなら、APKを作り直す必要はない。原稿や設定はAndroid端末内のWebViewストレージに保持。アンインストール・データ消去で消える。アプリのシステムバックアップに依存しないこと。

## 5. 拡張機能の作り方
アプリの「拡張機能」→「＋ 新規」→ 名前とコードを入力 → 登録。
共通仕様は function run(text) が文字列を返すこと。例：

```javascript
function run(text) {
  return text.replace(/…+/g, "……");
}
```

正規表現、文字列操作、配列、JSONなどの処理に対応。Promiseで文字列を返す非同期処理も可。処理時間が3秒を超えると中止する。アプリに変更を反映する前にプレビューする。戻り値が文字列でない場合はエラー。通信・DOM操作・端末ファイルアクセスなどは拡張機能から利用できない設計。

### 拡張の受け渡し
コードだけの UTF-8 .js を読み込めば、そのファイル名を拡張名として追加できる。全件保存は JSON。
```json
{
  "format": "lucia-writer-extensions",
  "version": 1,
  "extensions": [
    {"name": "空白除去", "code": "function run(text) { return text.trim(); }"}
  ]
}
```
同名でも別の拡張として追加される。登録上限は100件、1スクリプト5万UTF-16コード単位。端末ストレージ容量の制約により上限より前に自動保存が失敗する場合がある。

### 実行境界
原稿を扱う主画面から、sandbox=allow-scripts（allow-same-originなし）の隔離フレームへ文字列だけを渡す。フレームは別オリジンのBlob Workerを生成し、ユーザーコードはWorker内のみで動く。CSPは connect-src 'none'、主画面も通信禁止。Android INTERNET権限はテンプレートから除去。Workerを終了するタイムアウトと結果文字数制限を備える。いずれもブラウザ／WebView実装に依存し、悪意あるコードに対する完全な安全性を保証するものではない。自分で書いた、または確認できるコードだけを登録する。

## 6. 開発者向け
Node.js 22、Java 21、Android SDK 35。依存関係は package-lock.json で固定。ローカルにAndroid SDKがある環境では npm ci → npm test → npm run android:prepare → android/gradlew assembleRelease でローカルビルド可能（別途署名必要）。
android/ は生成物なのでリポジトリに入れない。scripts/prepare-android.cjs が生成、Javaファイルコピー、Manifest調整、versionCode設定、Capacitor sync を実行する。
ブラウザ確認は www を静的HTTPサーバーで配信（例：python -m http.server 8000 --directory www）。Android標準ファイル画面の代わりにブラウザのファイル選択／ダウンロードを使用。ブラウザ版は配信元オリジンごとに自動保存が別になる。PWAとしては構成していない。

## 7. 初回実機確認チェック
- 日本語入力とダークモード、縦画面レイアウト
- TXT / MD の読込、端末内保存、再読込（改行・文字化けの確認）
- アプリ終了からの復元
- サンプル拡張を実行し、変換前プレビュー、取消、反映、直後の戻す
- 任意の拡張を登録、JS/JSON保存・読込
- 無限ループ拡張 function run(text) { while(true) {} } がタイムアウトすること
- 機内モードでも上記主要操作が可能か確認
- 同じ署名の次ビルドで上書きして原稿が残るか確認

試作段階につき、正式な複数原稿管理、全文履歴、アウトライン、AI連携は未実装。端末上でのストレージ破損・強制終了等に備え、原稿と拡張機能を外部ファイルへ定期保存してね。

## 検証状況（2026-12-21）
Nodeの単体テスト3件、Chromiumでのブラウザ操作テスト（選択範囲・保存復元・拡張・ファイル入出力・変換取り消し・通信禁止・タイムアウト）、Capacitor依存関係の取得とAndroidプロジェクトの生成を確認。Android SDKがない環境のため、署名付きAPKの生成、実機インストール、ネイティブのファイル選択とAndroid WebView内のWorkerは未検証。GitHub Actions実行と実機確認を最初に行ってね。
