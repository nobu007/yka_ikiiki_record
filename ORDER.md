# yka_ikiiki_record の作業順

[全体計画](docs/GOAL_LONG_TERM.md) ・ [目的と現行優先順](PURPOSE.md#直近の優先成果) に従い、教育現場での記録、PostgreSQL への永続化、継続運用を評価する。Plan ID の定義と計画キーは [全体計画](docs/GOAL_LONG_TERM.md#事業ゴールと計画idの対応) を正本とする。

2026-12-24時点では、MS-001の読み取り照合結果は記録済みだが、元のrun評価/着地artifactがなく停止段階はunknownのまま。MS-004では2026-12-21の品質要約がコードcommit `0a8e1cd1` に結び付き、HEAD `1c5c765c379e45dc2d881dc2941dcedff5c5ca3a` までコード差分がない一方、coverage結果の不一致と生artifact欠落が残る。repoはpausedのため通常開発の再開やテスト実行には進まない。待機条件は[マイルストーン](docs/MILESTONES.md)、現行の実行可能Workは[次の一手](docs/GOAL.md)を参照する。

| Plan ID | 状態と作業 |
| --- | --- |
| PLAN-YKA-001 | MS-001のW-MS001-01はdone。停止実行artifactがないためMS-001はwaiting。 |
| PLAN-YKA-002 | MS-002はHuman Operatorの設定/実行判断待ちでblocked。 |
| PLAN-YKA-003 | MS-003はMS-002完了後のためblocked。 |
| PLAN-YKA-004 | MS-004のW-MS004-01はcoverage gate修復。repo pausedのためwaiting。 |

repo paused中は新しいready Workを置かず、Active GoalとNext Actionは `none` とする。既存gateが変わるまでDot起動や通常開発へ進まない。

[次の一手](docs/GOAL.md) ・ [受け入れ条件](EVAL.md)
