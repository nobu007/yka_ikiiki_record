# yka_ikiiki_record — 長期方針の見直し（全体計画）

計画確認日: 2026-12-24。基準: yka_ikiiki_record @ `1c5c765c379e45dc2d881dc2941dcedff5c5ca3a`。
文書の役割: `PURPOSE.md` は北極星と直近優先成果（P1→P2→P3）の SSOT、`docs/MILESTONES.md` は実行Workの正本、`docs/GOAL.md` は次の一手、`EVAL.md` は受け入れ条件、`LOOP.md`/`AUTOMATION.md` は実行規律とdriver宣言。本書はそれらへ接続する全体計画（長期計画）の正本であり、同じ現状・AC・作業一覧の第二の正本を作らない。旧 `docs/dot-long-term-direction.md` の内容は本書へ移行済み。

## 目的と変更してはいけない条件

- 目的: 日本の教育現場における「生徒の心の成長」と「学級文化」の可視化（`PURPOSE.md` 北極星）。本番環境でVercel + PostgreSQLが稼働し、教員が実際に使用できる状態を作る。
- 最終的な成果と判定範囲: 公開URL・PostgreSQL永続化・自律的耐久性・品質監視の4条件（`PURPOSE.md`「目指す完成状態」）。
- 保護制約・資源・権限: 登録状態は paused（2026-10-22 制御平面通知）。停止解除・デプロイ・本番環境変数・秘密値・生徒の実データへの接続は禁止。本番デプロイ手順（`vercel link`・DB構築・環境変数）は Human Operator 専決（P1）。git着地（push/merge）は TAS/harness の責務。
- 他担当/外部システムとの責務境界: ワーカーは作業checkoutでcommitまで。過去の1393テスト・JudgmentScore 100等の品質数値は2026-03-21時点の記録であり、現行HEADや本番稼働の証明として再利用しない（2026-10-26停止時評価）。

## 事業ゴールと計画IDの対応

|Plan ID|Business ID|Goal ID@Revision|Business Activity ID|許可済みTask/Receipt Ref|対象範囲|計画ノード|
|---|---|---|---|---|---|---|
|PLAN-YKA-001|none（Task Packetに許可済み事業参照の提供なし。リポ既存目的から計画）|none|none|OI-20261221-170（今回のskill適用指示）|`docs/MILESTONES.md` MS-001 / Work W-MS001-01|[停止段階とデプロイ前提の照合](MILESTONES.md#ms-001-停止段階とデプロイ前提を約30分で照合)|
|PLAN-YKA-002|none（同上）|none|none|none|`docs/MILESTONES.md` MS-002|[P1本番利用・永続化の受入](MILESTONES.md#ms-002-p1の本番利用永続化を既存条件で受入)|
|PLAN-YKA-003|none（同上）|none|none|none|`docs/MILESTONES.md` MS-003|[P2改善の実利用照合](MILESTONES.md#ms-003-p2の改善を実利用に照合)|
|PLAN-YKA-004|none（同上）|none|none|none|`docs/MILESTONES.md` MS-004 / Work W-MS004-01|[P3品質記録の証拠更新](MILESTONES.md#ms-004-p3の継続品質確認の証拠を更新)|

計画キーは `repo ID + Plan ID`（事業IDは未提供のためキーに含めない）。Plan IDは文言・commit・再試行で変更しない。当該計画を再評価する条件: 上流の目的・制約変更、受入完了または失敗、計画スコープ内の新証拠が前提を崩す場合、共通契約変更、リンク欠落・重複の検出。計画キーと受入証拠が有効でスコープ内に差分がなければ全体を再分析しない。

## 全体構造と現在地

|実際の経路/責務|コード・契約|実装/受入/運転の状態|証拠と観測日|残る原因|
|---|---|---|---|---|
| 記録入力→統計→可視化UI | `src/app/(dashboard)/`, `src/components/dashboard/` | 実装済み・ユニット受入済み | src実在 2026-10-21 | なし |
| Clean Architecture / 自律的耐久性 | `src/domain|application|infrastructure|presentation`, `src/lib/resilience/` | 実装済み | src実在 2026-10-21 | なし |
| エクスポートAPI | `src/app/api/export/` (csv/xlsx) | 実装済み・UI接続済み | src実在 2026-10-21 | PDF形式未実装 |
| E2Eスイート | `playwright/` 3 spec, `scripts/test-e2e-local.sh` | 実装済み・実証待ち | 2026-10-21観測 | `.env` 未整備（ISS-003残存リスク）|
| 本番デプロイ | `scripts/deploy-production.sh`, `verify-deployment.sh` | スクリプト実装済み・実行待ち | PURPOSE P1 | Human Operator 手順待ち、repoはpaused |
| 品質監視 | `scripts/meta_checker.py`, `data/judgment_metrics.csv` | 2026-12-21の品質分析要約はコードcommit `0a8e1cd1fc7c575c1babf7b11540eb19687c5e16` に結び付く。HEAD `1c5c765c379e45dc2d881dc2941dcedff5c5ca3a` までの差分は文書のみ（実行コード/テスト/設定は不変） | `AGENTS.md` §8 と `8f2be3e` の記録。Jest 2,490件は成功、coverageはexit 1。分岐率の表示80.56%と閾値判定79.58%の不一致は未解決 | 生の分析artifactはこのcheckoutに無く、閾値失敗の再確認・解消が未完（MS-004）|
| 停止実行 `run-e10cf8a13bcd` の評価/着地記録 | `~/ai-hub/runs/` 等 | 未発見 | MS-001照合 2026-12-17 | source binding・失敗段階がunknown |

## 以前の計画から変える判断

|以前の前提・順序|最新の事実|維持/変更/後回し/終了|理由・影響先|
|---|---|---|---|
| 旧 `docs/dot-milestones.md` のD01〜D09実行波（2026-10-21）を次の波とする | 2026-10-26停止時評価で通常開発はpaused、計画はMS-001〜MS-004へ再設定済み | 終了（移行） | 旧D係Workは現行停止方針と前提が異なる。正本は `docs/MILESTONES.md` へ統一、旧パスは参照互換の案内のみ残す|
| P1本番デプロイはHuman Operator待ち | 停止解除・デプロイ・環境設定は引き続き専決事項 | 維持 | `PURPOSE.md` P1、`AUTOMATION.md` 停止条件。解除条件のみ明示|
| 品質数値（1393テスト等）を実績として扱う | 2026-10-26評価で現行HEADの証明として再利用禁止 | 維持 | `docs/MILESTONES.md` MS-004が現行HEAD対応の証拠更新を計画済み|
| W-MS001-01をreadyとして再実行する | 2026-12-17の照合表が既に記録済みで、直接のrun記録は未発見 | Work完了、MS-001はwaiting | 同じ照合を繰り返さず、元の評価/着地artifactが利用可能になった時だけ再開する|
| MS-004には現行HEADへ結び付く品質観測がない | `AGENTS.md` §8 は 2026-12-21 の結果をコードcommit `0a8e1cd1` で記録し、HEADまでコード/テスト差分なし。ただし生artifactはcheckoutに存在せずcoverage結果にも不一致がある | 新しいWorkをwaitingで発行 | repo pausedのため通常のテスト/実装は開始しない。既存TAS gateの解除後、coverage gateの再現・修復を行う|

## 到達状態から逆算した段階

|段階|利用者が得る成果|必要な証拠|未達原因・依存|次の実行波に進む条件|
|---|---|---|---|---|
| S0: 停止段階の確定 | 再開可否を証拠で判断できる | MS-001対応表（停止実行の評価/着地記録、Vercel/DB設定、P1受入証拠の有無）| 2026-12-17の対応表は記録済み。停止実行のrun artifactとsource bindingは未発見（unknown）| 元の実行記録が利用可能になり、所管者が再開可否を判断|
| S1: 本番公開 | 公開URLで実データ永続化 | デプロイURL + `verify-deployment.sh` 結果 + P1手動検証 | Human OperatorのVercel/DB設定、paused解除| S0完了＋設定完了|
| S2: 実運用改善 | 利用実績に基づく優先づけ | 利用ログ・要望（MS-003）| S1完了後のみ入力確定| S1完了時に再分割|
| S3: 品質証拠の更新 | coverage gateを通過し、現行コードの品質を追跡できる | 対象commit・測定時刻・Jest/coverageのexitと詳細結果（MS-004）| 2026-12-21の要約ではcoverage exit 1。表示値と閾値判定が不一致で、生artifactもcheckoutにない。通常開発はrepo pausedのため停止中 | 既存TAS gateが通常開発を許可した後、coverage結果を再現して不足テストを補う|

現在の実行波は [docs/MILESTONES.md](MILESTONES.md) に約30分単位で定義する。遠い段階の実装詳細は、入力・必要性が確定した時に分割する。目的・保護条件以外の計画を変えるときは理由、影響する依存、再検証範囲を残す。
