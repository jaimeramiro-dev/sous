# Sous

**Every chef needs a Sous.**
It cooks your rough idea into a master prompt.

Sous puts a **Cook** button above Claude Code's prompt box. Type your idea the way you would say it, press Cook, and Sous rewrites it into the prompt you meant to send. It reads your project and the conversation to add what you left out: the files involved, how to check the work is done, and what must not change. The result stays in your prompt box: read it, edit it, send it. Nothing is sent until you press Enter.

```
[ Comment (optional)                ]  [ Cook ]  [ Undo ]
Added: the login file, a 375px check and the test command.
```

- **Cook**: rewrites the draft in the prompt box.
- **Comment**: optional. Tell Sous what it got wrong ("only iPhone breaks") and press Cook again.
- **Undo**: puts your original text back.

Sous tunes the prompt for the model you are using: Opus, Sonnet, Haiku or Fable.

## Install

In a Claude Code terminal session:

```
/plugin install sous --marketplace jaimeramiro-dev/sous
```

In the desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `jaimeramiro-dev/sous`, then **Add plugin**.

No key and no setup. Sous uses your own Claude Code session.

Works in the terminal, the Desktop app's Code tab and the VS Code extension.

## What it does with your project

To cook a prompt, Sous reads `CLAUDE.md`, `AGENTS.md`, your package manifest, the list of files git tracks, `git status`, the last commits and the last messages of the session. It sends them with your draft to Claude through your Claude Code session, the same way Claude Code itself does. Each Cook is one model call on your usage.

## Why it works

Sous's rules come from published research and from Anthropic's own prompting guides. The few that do not are marked, along with what we measured and what we have not. See [RESEARCH.md](RESEARCH.md).

## License

MIT
