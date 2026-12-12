# 実行用マイルストーン

長期計画の正本は[../PURPOSE.md](../PURPOSE.md)。既存のP1→P2→P3の順序を維持し、過去の品質数値を現在の合格として転記しない。

## MS-001: 停止段階とデプロイ前提を約30分で照合
Outcome: 現行コミット、元実行の評価/着地段階、P1の前提を証拠付きで対応づける。
Evidence: pending。停止時点の既知事実はPURPOSE.mdの2026-10-26評価を参照。
依存: 既存の実行・着地記録への読取権。照合で未確認事項が残る場合は、根拠と限定した選択肢を示すowner decision itemを作り、その決定に依存しない次のWorkをreadyにする。

### Work MS-001
Status: ready
Task: Read-onlyでGitHub main、停止実行 run-e10cf8a13bcd、利用可能な既存execution copyと同一版のVercel記録を照合し、失敗段階とP1再開前提をdocs/MILESTONES.mdに記録する。
Acceptance: 同ファイルに参照元付きの表を置き、main/実行copyのcommit差分、source binding、失敗段階と再現手順、Vercel/DB設定の有無（秘密値なし）、同一版の本番受入証拠を記録する。取得できない項目はunknownとし、再開判断が残る場合は根拠付きの限定選択肢・推奨・必要なowner decisionと独立したready後続Workを同じrevisionに記録する。paused状態を変えず、デプロイ・外部書込み・実在生徒データへのアクセスを行わない。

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
