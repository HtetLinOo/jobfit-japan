# JobFit Japan

日本のIT求人を検索し、自分のスキルや希望条件と求人の要件を比較できるポートフォリオアプリです。求人ごとに**マッチ率・一致するスキル・不足しているスキル**を表示します。

たとえば、Java と Spring Boot の経験がある人が、PostgreSQL も求める求人を見たとき、次に学ぶ候補がわかります。求人データにはデモ用のサンプルを使用しています。

## 主な機能

| 利用者 | できること |
| --- | --- |
| ゲスト | キーワード・勤務地・スキルによる求人検索、求人詳細の閲覧、会員登録 |
| 求職者 | プロフィールの登録・編集、求人別のマッチ率とスキルの比較 |
| 管理者 | 求人の一覧表示、追加、編集、削除 |

検索条件は「検索」ボタンまたは Enter キーで適用します。求人詳細を閉じると、検索結果に戻れます。

## マッチ率の計算方法

Spring Boot 側で、ログイン中の求職者のプロフィールと各求人を比較します。計算には外部APIを使いません。

| 項目 | 配点 | 判定方法 |
| --- | ---: | --- |
| スキル | 45 | 45 × 一致した必須スキル数 ÷ 必須スキル数 |
| 経験年数 | 20 | 求人の必要年数以上で満点 |
| 日本語レベル | 15 | 求人の指定レベル以上で満点（N1 が最高） |
| 勤務地 | 10 | 求人の勤務地が希望勤務地で始まる場合に加点 |
| 月給 | 10 | 求人の月給が希望最低月給以上で加点 |

スキル名は前後の空白と英字の大文字・小文字の違いを無視し、重複を除いて比較します。希望勤務地や希望最低月給が未入力の場合、その項目を満点から除外します。

**マッチ率 = 獲得点 ÷ 評価対象の満点 × 100**（最後に四捨五入）

配点はこのデモ用に設定したもので、表示する値は求人条件との一致度を示します。採用の可能性を予測するものではありません。

### デモで試せる例

サンプルの「バックエンドエンジニア」（東京都渋谷区、月給35万円、経験2年以上、N2以上）を使います。プロフィールの経験年数を4年、希望勤務地を東京都、希望最低月給を30万円に設定します。

| 登録スキル | 日本語 | 内訳（スキル・経験・日本語・勤務地・月給） | マッチ率 |
| --- | --- | --- | ---: |
| Java、Spring Boot | N3 | 30 + 20 + 0 + 10 + 10 | 70% |
| Java、Spring Boot、PostgreSQL | N3 | 45 + 20 + 0 + 10 + 10 | 85% |
| Java、Spring Boot、PostgreSQL | N2 | 45 + 20 + 15 + 10 + 10 | 100% |

## 技術構成

| 領域 | 使用技術 |
| --- | --- |
| フロントエンド | React、TypeScript、Vite、Tailwind CSS |
| バックエンド | Java 21、Spring Boot、Spring Data JPA、Maven Wrapper |
| 認証・認可 | Spring Security、HTTPセッション、CSRF対策、ロール別アクセス制御 |
| ローカルDB | H2（`local` プロファイルでファイルに保存） |

`frontend/` に画面とAPI呼び出し、`backend/` にREST API、認証、データ保存、マッチ率の計算処理をまとめています。開発時は Vite が `/api` へのリクエストを Spring Boot に転送します。

## ローカルでの起動方法

JDK 21、Node.js、npm を用意してください。以下は Windows PowerShell 用の手順です。リポジトリのルートでターミナルを2つ開きます。

### 1. バックエンドを起動

```powershell
Set-Location .\backend
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=local"
```

[求人一覧API](http://localhost:8080/api/jobs) でサンプル求人を確認できます。ローカルのデータを引き続き使う場合は、再起動時にも `local` を指定してください。

### 2. フロントエンドを起動

```powershell
Set-Location .\frontend
npm.cmd ci
npm.cmd run dev
```

[http://localhost:5173](http://localhost:5173) を開きます。別のポートが表示された場合は、ターミナルの Local URL を使用してください。

### 3. 求職者として試す

1. 「新規登録」からテスト用のアカウントを作成し、ログインします。
2. 「プロフィール」でスキル、経験年数、日本語レベルを入力して保存します。
3. 「求人検索」で Java を検索し、「詳細を見る」で求人条件と自分のスキルを比較します。

### 4. 管理者として試す場合のみ

通常の会員登録では求職者アカウントが作成されます。管理者の初回作成には、未使用のメールアドレスとローカル専用のパスワードを使います。起動中のバックエンドを停止し、`backend/` で以下を実行してください。

```powershell
& {
    $env:JOBFIT_ADMIN_EMAIL = Read-Host 'Admin email'
    $pw = Read-Host 'Admin password (15-128 characters)' -AsSecureString
    try {
        $env:JOBFIT_ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', $pw).Password
        .\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=local,local-admin"
    } finally {
        Remove-Item Env:JOBFIT_ADMIN_EMAIL, Env:JOBFIT_ADMIN_PASSWORD -ErrorAction SilentlyContinue
        $pw.Dispose()
    }
}
```

作成したアカウントでログインし、「求人管理」を開きます。次回からは手順1の `local` だけで起動できます。パスワード、環境変数ファイル、H2のデータファイルはリポジトリに含めないでください。

## 主なAPI

| メソッド | パス | 用途 | 利用者 |
| --- | --- | --- | --- |
| GET | `/api/jobs` | 求人一覧 | 全員 |
| GET / PUT | `/api/profile` | 自分のプロフィールの取得・保存 | 求職者 |
| GET | `/api/matches` | 求人ごとのマッチ率と内訳 | 求職者 |
| GET / POST | `/api/admin/jobs` | 求人一覧・登録 | 管理者 |
| PUT / DELETE | `/api/admin/jobs/{id}` | 求人の更新・削除 | 管理者 |

## 開発者

Htet Lin Oo · [ポートフォリオ](https://htetlinoo.github.io/portfolio/)
