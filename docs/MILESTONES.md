# 実行用マイルストーン

長期計画は[../PURPOSE.md](../PURPOSE.md)、受入条件は[../EVAL.md](../EVAL.md)を正本とする。P1→P2→P3を維持し、過去の品質値を現行の合格証拠として扱わない。

### Work MS-001
Status: ready
Task: 停止実行 `run-e10cf8a13bcd` の評価・着地記録とsource binding、失敗段階、現行GitHub `main` に対応するVercel記録、P1の設定有無を読み取りで照合し、再開に必要な証拠を整理する。
Acceptance: 本項目に、mainと実行copyのHEAD差分、失敗段階と根拠の所在、再現可能な読み取り手順、Vercel/DB設定の有無（秘密値なし）、本番受入証拠の有無を対応表で記録し、不明をunknownとする。完了時は根拠に基づく具体的な次Workまたは選択肢・推奨・必要判断を記したowner-decision Workをreadyで追加し、同じ変更でGOALの単一Next Actionをそこへ移す。デプロイ、停止解除、実データアクセスは行わない。

### Work MS-002
Status: blocked
Task: MS-001と既存P1の設定・実行権限が整った後、対象バージョンの本番URL、表示・API、PostgreSQL永続化を既存条件で確認する。
Acceptance: 承認済みデータ範囲と既存P1の手順に従った対象commit付き検証結果を記録し、未実施・未設定・未確定を合格に数えない。

### Work MS-003
Status: blocked
Task: MS-002の受入後、既存P2の機能改善を実利用証拠に照らして優先付けする。
Acceptance: 利用状況の根拠、選んだ最初の改善、検証条件を記録し、実利用根拠が足りない場合は判断待ちとして残す。

### Work MS-004
Status: planned
Task: 既存P3の保存済み品質記録を読み取り、現行HEADに結び付く測定証拠の有無を確認する。
Acceptance: 対象HEAD・測定日時・実行経路・合否を記録し、不足を明示する。過去の1393テストや100点評価を現行証拠へ流用しない。既存の停止方針と権限を維持する。
