# DOT — yka_ikiiki_record 標準ワーカー手順

## 作業の入口

- 明示されたdispatchの目的・範囲・受入条件を優先し、開始時に [AGENTS.md](../AGENTS.md)、[PURPOSE.md](../PURPOSE.md)、[ORDER.md](../ORDER.md)、[GOAL.md](GOAL.md)、[MILESTONES.md](MILESTONES.md)、[EVAL.md](../EVAL.md)、[LOOP.md](../LOOP.md) を確認する。
- 実行する作業は `docs/GOAL.md` の唯一の `Next Action` が指すWorkに限る。TaskとAcceptanceを満たす証拠を記録し、別の計画や `docs/dot-milestones.md` のカードを独立した作業キューとして起動しない。
- 現行の `W-MS001-01` は読み取り照合である。GitHub `main`、停止実行、Vercel記録から根拠を整理し、不明はunknownのまま残す。設定・デプロイ・停止解除は行わない。
- 共通配置・guardの仕組みは [tas-repository-standard](https://github.com/jinno0/tas-repository-standard/blob/main/registry/standards.yaml) と `repository-standard-maintenance` skill を参照する。リポジトリ固有の判断は各正本に置く。

## 実行と検証

- 変更範囲はWorkの受入に必要な最小限とする。既存の目的、P1→P2→P3の順序、停止条件、disabled/paused状態を維持する。
- 文書限定の変更では製品suiteを実行しない。コード変更は影響箇所の検証を行い、WorkやEVALに指定がなければプロジェクトの `npm test` を使う。
- commit前に `python3 tools/commit_guard.py --root .` を実行する。guard runnerまたは規則を更新する場合は `python3 tools/commit_guard.py --install` も実行する。外部 `core.hooksPath` がリポジトリ共通hooksへ委譲しない場合、installerの拒否を守り、host設定やhookを独自変更せず必要な統合先を報告する。
- 生徒の実データ、秘密値、本番APIへアクセスしない。デプロイ、driver・cron・daemon・kill switch・割当・予算の変更を行わない。発火と停止の正本は [AUTOMATION.md](../AUTOMATION.md)。

## 結果と配達

- Workを受け入れたときは `docs/MILESTONES.md` に実際の検証結果を記録し、次の実行可能なWorkがある場合だけ同じ更新で `docs/GOAL.md` の単一 `Next Action` を移す。待機はmilestoneの状態と解除条件に残す。
- 変更ファイルだけをcommitし、設定済みTAS routeへ渡す。通常はtopic branchをpushして非draft PRを作り、既存TAS merge scopeへhandoffする。default branchへの直接push、force-push、workerによるmergeは行わない。
- 受入証拠、commit、PR/handoff状態、未解決の実在gateを報告する。既存参照が残る [legacy worker instructions](dot-worker-instructions.md) は本手順への互換案内であり、別のdriverやactive workを定義しない。
