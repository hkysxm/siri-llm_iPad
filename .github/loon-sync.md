# Loon 的 iPadOS 兼容分支

在 Loon 中订阅本仓库的 [Siri.LLM.lpx](https://raw.githubusercontent.com/hkysxm/siri-llm_iPad/main/Siri.LLM.lpx)。本分支只给 Loon 的 `#!system` 追加 `iPadOS`，同步调整生成器和测试。插件仍从上游下载脚本，设备需要能使用 Siri 的千问集成。系统声明只控制插件的适用范围，尚未在 iPad 上实测。

[Sync Loon iPadOS](https://github.com/hkysxm/siri-llm_iPad/actions/workflows/sync-loon.yml) 每小时第 23 分钟检查一次 [上游 main](https://github.com/SirilLM/siri-llm/tree/main)，也可在 Actions 页面选择 **Run workflow** 手动检查。GitHub 可能延迟调度。若 fork 的 Actions 已停用，请先在 Actions 页面启用。工作流使用内置令牌，需要允许写入 main。

- 有更新时合并上游提交并保留系统补丁。没有更新就不提交。脚本不会强推，也不会运行上游的安装或测试命令。
- 一旦上游发布的插件已列出 iPadOS，工作流合并这一版并采用上游原文。此后定时检查会直接退出，可以停用工作流，并将订阅切换为[上游插件](https://raw.githubusercontent.com/SirilLM/siri-llm/main/Siri.LLM.lpx)以继续接收更新。
- 若三个补丁文件另有本地修改、上游改动工作流、声明无法识别或出现其他合并冲突，任务会失败且不会推送。查看 Actions 日志并人工处理后再运行。可用 `node --test test/loon-sync.test.mjs` 在临时仓库中验证同步逻辑。
