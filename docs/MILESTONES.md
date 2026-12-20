# 実行用マイルストーン

長期計画の正本は [GOAL_LONG_TERM.md](GOAL_LONG_TERM.md)（全体計画・Plan ID定義）。北極星と優先順は[../PURPOSE.md](../PURPOSE.md)。既存のP1→P2→P3の順序を維持し、過去の品質数値を現在の合格として転記しない。

## Plan ID と Work ID

|Plan ID|計画ノード|Work IDs|
|---|---|---|
|PLAN-YKA-001|[停止段階とデプロイ前提の照合](GOAL_LONG_TERM.md#事業ゴールと計画idの対応)（MS-001）|W-MS001-01|
|PLAN-YKA-002|[P1本番利用・永続化の受入](GOAL_LONG_TERM.md#事業ゴールと計画idの対応)（MS-002）|未発行（blocked、Human Operator待ち）|
|PLAN-YKA-003|[P2改善の実利用照合](GOAL_LONG_TERM.md#事業ゴールと計画idの対応)（MS-003）|未発行（MS-002完了後）|
|PLAN-YKA-004|[P3品質記録の証拠更新](GOAL_LONG_TERM.md#事業ゴールと計画idの対応)（MS-004）|未発行（planned）|

各Workの `Plan Ref` はこの表のPlan IDへ対応する。Work本文は TAS公開形式上 `Status` / `Task` / `Acceptance` の3行固定とするため、Plan Ref・証拠・補足は本表か別のレベル1〜3見出し配下に置く。

## MS-001: 停止段階とデプロイ前提を約30分で照合
Outcome: 現行コミット、元実行の評価/着地段階、P1の前提を証拠付きで対応づける。
Acceptance: 読み取りのみでGitHub mainと既存実行copyのHEAD差分、元失敗実行とのsource binding、失敗した段階、根拠の所在、再現手順、Vercel/DB設定の有無（秘密値なし）、本番受入証拠の有無を表にし、不明をunknownで残す。ネットワークへの変更操作・デプロイ・停止解除はしない。
Evidence: pending。停止時点の既知事実はPURPOSE.mdの2026-10-26評価を参照。
Status: planned
依存: 既存の実行・着地記録への読取権。次の作業: 上記照合を実施し、欠ける証拠と必要な判断を明記する。

### Work W-MS001-01
Status: ready
Task: 読み取りのみでGitHub main・停止実行 `run-e10cf8a13bcd` の評価/着地記録・Vercelデプロイ記録を照合し、MS-001の対応表と不明項目（unknown）を整理する。
Acceptance: MS-001の表（HEAD差分、source binding、失敗段階、根拠の所在、再現手順、Vercel/DB設定の有無、本番受入証拠の有無）が事実のみで記録され、不明項目がunknownとして残されている。

### W-MS001-01 照合結果（2026-12-17）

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
Evidence: pending。現行HEADに結び付く今回の実測は未確認。
Status: planned
依存: P1/MS-002の完了には依存しない。既存の権限・停止方針を維持する。次の作業: 保存済み品質記録を読み取り、必要な検証と実施可否を整理する。今回の文書変更を実装・監視再開の許可としない。
