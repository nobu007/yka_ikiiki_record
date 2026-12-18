# 実行用マイルストーン

長期計画とPlan IDの正本は[../ORDER.md](../ORDER.md)、北極星と優先順は[../PURPOSE.md](../PURPOSE.md)。既存のP1→P2→P3の順序を維持し、過去の品質数値を現在の合格として転記しない。
専任ワーカー: [Dot 指示書](dot-worker-instructions.md)。

## Plan ID と Work ID

|Plan ID|計画ノード|Work ID|WorkのPlan Ref|
|---|---|---|---|
|`YIR-PLAN-P1-STOPPED-RUN`|[MS-001: 停止段階とデプロイ前提](#ms-001-停止段階とデプロイ前提を約30分で照合)|`W-MS001-01`|`YIR-PLAN-P1-STOPPED-RUN`|
|`YIR-PLAN-P3-QUALITY-EVIDENCE`|[MS-004: P3の継続品質確認](#ms-004-p3の継続品質確認の証拠を更新)|`W-MS004-01`|`YIR-PLAN-P3-QUALITY-EVIDENCE`|

WorkのPlan Refはこの表で解決する。Plan IDとWork IDは文言やcommitで変更しない。

## MS-001: 停止段階とデプロイ前提を約30分で照合
Outcome: 現行コミット、元実行の評価/着地段階、P1の前提を証拠付きで対応づける。
Acceptance: 読み取りのみでGitHub mainと既存実行copyのHEAD差分、元失敗実行とのsource binding、失敗した段階、根拠の所在、再現手順、Vercel/DB設定の有無（秘密値なし）、本番受入証拠の有無を表にし、不明をunknownで残す。ネットワークへの変更操作・デプロイ・停止解除はしない。
Evidence: 2026-12-17の照合結果と2026-12-18のHEAD確認を下記に記録。停止実行のsource bindingと失敗段階は未確認。
Status: waiting
依存: `run-e10cf8a13bcd` の評価/着地記録と入力revisionを所有する既存記録元から取得すること。提供後に停止段階の照合を再開する。停止状態は維持する。

### Work W-MS001-01
Plan Ref: `YIR-PLAN-P1-STOPPED-RUN`
Status: waiting
Task: 所有元から `run-e10cf8a13bcd` の評価/着地記録と入力revisionを取得し、現行mainとのsource bindingおよび停止段階を読み取りで照合する。
Acceptance: 評価/着地記録、入力revision、失敗段階、根拠の所在、再現手順を確認できる形で記録し、欠ける値はunknownのままにする。取得できるまで実行・再開・デプロイを行わない。

#### 照合結果（2026-12-17）

| 確認項目 | 観測・判定 | 根拠 / 再現手順 |
| --- | --- | --- |
| GitHub `main` とこのcheckoutのHEAD差分 | 差分なし。両方 `3593fec38745650ddb87ce9e6b2a6532ab15ecf0`。 | 読み取り確認: `git rev-parse HEAD`; `gh api repos/nobu007/yka_ikiiki_record/commits/main --jq '.sha'`。 |
| 停止実行 `run-e10cf8a13bcd` とHEADのsource binding | unknown。停止実行の記録・入力revision・source digestを特定できる証拠がこのcheckoutおよびrun成果物に見つからなかった。 | `/home/jinno/ai-hub/runs/` の実行ディレクトリを検索。実行IDに対応する保存記録なし。完全なsource binding比較は未実施。 |
| 停止実行が失敗した段階 | unknown。段階ログを取得できていない。 | runのstdout/stderr、評価記録、着地記録が必要。 |
| 根拠の所在 | 停止実行の直接証拠は未発見。現checkoutには `scripts/deploy-production.sh` と `scripts/verify-deployment.sh` があるが、これは手順の存在を示すだけで実行記録ではない。 | 上記スクリプト、`PURPOSE.md` のP1手順、実行IDに紐づくrun記録（未取得）。 |
| 再現手順 | 成功/失敗した実行の再現手順はunknown。P1文書上の手順は `PURPOSE.md` の「P1: 本番デプロイ実行」に記載されるが、停止実行の手順と同一とは確認できない。 | `PURPOSE.md` のP1手順を参照。停止実行の入力・環境・操作ログが必要。 |
| Vercel / PostgreSQL設定の有無 | unknown。環境の存在や設定を確認できる権威ある記録は得られていない。秘密値の確認は行っていない。 | `PURPOSE.md` はHuman OperatorによるVercel連携、DB構築、環境変数設定を未完了の手順として記載。実環境設定の証明ではない。 |
| 本番受入証拠 | unknown / 未確認。デプロイ済みURLでの表示・API応答・PostgreSQL永続化を示す実測証拠は見つかっていない。 | P1受入チェックリストは `PURPOSE.md` に記載。チェック項目の実行結果が必要。 |

この照合ではGitHubの読み取りAPIとローカル記録だけを確認し、デプロイ、環境設定の変更、秘密値や生徒データへのアクセスは行っていない。MS-001の完了には停止実行の評価/着地記録と、Vercel/DB設定・P1受入結果の証拠取得が引き続き必要。

#### 最新の入口・待機根拠（2026-12-18）

|確認項目|観測・判定|根拠|
|---|---|---|
|GitHub `main` とこのcheckout|同一HEAD `732fcd89ea6a7ae32fe10874c4f17000a60e6665`。|`git rev-parse HEAD`; `git ls-remote origin refs/heads/main`。|
|停止実行の一次記録|未取得。タスク入力に評価/着地記録やsource digestは含まれず、前回の限定検索でもrun記録は未発見。別の所管記録元に存在するかはunknown。|本タスクの入力と上記2026-12-17照合結果。解除条件は一次記録と入力revisionが所管記録元から提供されること。|

### W-MS001-01 の待機条件

このWorkは停止実行の評価/着地記録と入力revisionが利用可能になるまでwaiting。依頼者への同一判断依頼を反復せず、提供された証拠だけで再開する。repoのpaused状態、host割当、budget gateは変更しない。

## MS-002: P1の本番利用・永続化を既存条件で受入
Outcome: 既存P1に定めた本番URL、表示・API、PostgreSQL永続化を対象バージョンに結び付けて確認する。
Acceptance: MS-001と既存P1の設定・実行権限が整った後、P1の手順と承認済みデータ範囲で検証結果を保存する。未実施・環境未設定・権限未確定を合格に数えない。
Evidence: pending。本番URL・DB永続化・実利用の今回の証拠は未確認。
Status: blocked
依存: MS-001、既存のHuman Operatorによる設定/実行判断。次の作業: 設定と受入証拠の不足を整理する。今回デプロイを実行しない。

## MS-003: P2の改善を実利用に照合
Outcome: 既存P2の基盤機能・可視化・運用改善を、実際の利用に基づき進める。
Acceptance: MS-002完了後、既存P2の優先順を実利用証拠で再評価し、既存目的内の最初の改善と検証条件を決める。
Evidence: pending。現在の実利用の新規実測は未確認。
Status: blocked
依存: MS-002（既存P2の開始条件）。次の作業: P1受入後に最初の改善を選ぶ。

## MS-004: P3の継続品質確認の証拠を更新
Outcome: 既存P3の独立した継続品質確認について、現行HEADと実測値を対応づける。
Acceptance: 既存権限・停止方針に従い、既存の品質監視結果の対象HEAD・測定日時・合否を照合し、不足を記録する。過去の1393テストや100点評価を現在の証明として流用しない。
Evidence: `data/judgment_metrics.csv` はtracked sourceとして存在するが、現行HEADに結び付く測定値は未確認。
Status: planned
依存: P1/MS-002の完了には依存しない。既存の権限・停止方針を維持する。次の作業: W-MS004-01で保存済み品質記録を照合する。今回の計画更新は実装・監視再開の許可ではない。

### Work W-MS004-01
Status: ready
Task: `data/judgment_metrics.csv` の最新保存測定を読み、timestamp・結果・記録内の対象revisionを現行published mainと照合してMS-004へ記録する。
Acceptance: MS-004にsource fileのGit blob、最新測定timestampと結果、現行mainとのrevision一致またはunknownを記録する。過去の測定を現在の受入とせず、欠測はunknownのままにする。

### W-MS004-01 のPlan Refと境界

- Plan Ref: `YIR-PLAN-P3-QUALITY-EVIDENCE`。
- 対象はtracked `data/judgment_metrics.csv` と計画記録の更新に限る。コード、環境、秘密値、生徒データ、本番Vercel/DBには触れず、テスト・build・監視ジョブも実行しない。
- 2026-03-18付の古い行が存在することだけでは現行品質の証拠にならない。最新行とHEADの結び付きがない場合はその不足を記録する。
