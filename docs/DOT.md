# DOT — yka_ikiiki_record 標準ワーカー手順

## 作業の入口

各dispatchで指定された目的と作業範囲に従う。開始時に `AGENTS.md`、`PURPOSE.md`、`ORDER.md`、`docs/GOAL.md`、リンクされた `docs/MILESTONES.md` のWork項目、`EVAL.md` を確認し、既存目的・受入条件・停止条件を維持する。共有の配置規約は [tas-repository-standard のカタログ](https://github.com/jinno0/tas-repository-standard/blob/main/registry/standards.yaml) と [repository-standard-maintenance skill](https://github.com/jinno0/tas-repository-standard/tree/main/skills/repository-standard-maintenance) に従う。

## 実行と検証

- `docs/GOAL.md` の `Next Action` が指すWork IDだけを実行し、TaskとAcceptanceに沿って証拠を残す。1 runは1つのbounded taskとし、他の候補へ広げない。
- 検証は対象WorkのAcceptanceに必要な最小コマンドを選ぶ。文書限定の変更では製品suiteを起動しない。変更をstageした後、commit前に `python3 tools/commit_guard.py --root .` を実行する。設定済み `core.hooksPath` がリポジトリ共通hooksへ委譲しない場合はhook設定を変更せず、必要なintegrationを報告する。未知の事実を成功扱いにせず、阻害条件と解除条件を記録する。
- 本番環境、秘密値、生徒の実データには接続しない。デプロイ、停止解除、driver・cron・daemon・予算の変更は行わない。
- 実行・commit・公開の可否は `LOOP.md` とdispatchの権限に従う。`AUTOMATION.md` は既存driverと停止条件の正本であり、この手順はそれらを置き換えない。

## 結果と次の作業

変更した場合は変更対象だけをcommitし、設定済みTASの公開経路で非draft PRを作成して既存merge scopeへ渡す。default branchへ直接pushせず、workerはmergeしない。local commitだけで完了としない。完了したWorkには実際の検証証拠を記録する。調査Workが次の判断や成果を導く場合は、根拠に基づく具体的な後続Workまたはowner-decision Workを同じ計画更新でreadyにし、`docs/GOAL.md` の単一 `Next Action` をその項目へ移す。外部判断や設定待ちはmilestoneの状態と解除条件に残す。

詳細な目的、既存タスク、検証条件、実行境界は各正本を参照する。このファイルに重複したタスク台帳やdriverを作らない。
