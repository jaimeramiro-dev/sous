# The research behind Sous

Sous follows two kinds of sources. Published papers say what makes a prompt good in general. Anthropic's prompting guides say what each Claude model needs. The rules live in `hooks/rules.ts`.

No paper we found measures prompting for each Claude model separately, so the per-model notes come from Anthropic's guides, not from papers.

## What the papers say

| Rule in Sous | Source |
|---|---|
| The main job is to add what is missing, not to reword. In 100 agent runs, 56% of initial instructions left out requirements the task later needed, and 52% of the useful missing requirements could have been inferred from the project. Eight frontier models lost 53 to 67 points of success going from the full instruction to the partial one. | [Instructions Are Evidence, Not Objectives](https://arxiv.org/abs/2610.17757) (2026) |
| Helping while the person is still writing works, mostly by reminding them of what they left out (measured with simulated authors). Hence a button in the prompt box and the "Added:" line. | [Interactive Prompting Assistant](https://arxiv.org/abs/2611.35585) (2026) |
| Do not guess a detail that changes the result: have the receiver find it out or ask. | [Ask or Assume?](https://arxiv.org/abs/2603.26233) (2026) |
| Raise only the unknowns whose answer changes what gets built. | [Asking What Matters](https://arxiv.org/abs/2604.14624) (2026), [CONTRA](https://arxiv.org/abs/2610.01769) (2026) |
| No repository overview: add a project fact only when it is non-obvious, such as an exact command or a convention. | [Evaluating AGENTS.md](https://arxiv.org/abs/2602.11988) (2026) |
| No persona line. | [Playing Pretend: Expert Personas Don't Improve Factual Accuracy](https://arxiv.org/abs/2512.05858) (2025) |
| No tips or threats. | [I'll pay you or I'll kill you, but will you care?](https://arxiv.org/abs/2508.00614) (2025) |
| No "think step by step". | [The Decreasing Value of Chain of Thought in Prompting](https://arxiv.org/abs/2506.07142) (2025) |
| No single template for every prompt. | [Prompt Engineering is Complicated and Contingent](https://arxiv.org/abs/2503.04818) (2025) |
| Full sentences, never compressed text. | [CAVEWOMAN](https://arxiv.org/abs/2606.24083) (2026) |

## What each Claude model needs

From Anthropic's guides:

- [Prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices): be clear and direct, explain why, use tags for pasted material, say what to do rather than what not to do.
- [Claude Opus 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5)
- [Claude Sonnet 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-5)
- [Claude Haiku 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-haiku-5-5)
- [Claude Fable 5.2](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2)

## Rules without a paper

- Keep the draft's language. This comes from our own test, below.
- Do not add a word limit the person did not ask for. This is a choice, not a finding: one paper, [Brevity Constraints](https://arxiv.org/abs/2604.00025) (2026), found that short-answer limits raised accuracy on its benchmarks. Anthropic's Fable guide warns that hard style limits make its writing choppy.

## What we measured

December 2026, on one private repository whose files are in Spanish. 20 rough drafts (short, with typos, ambiguous, with conversation), each rewritten two or three times by Claude Sonnet 5.5.

- **Language.** Before, 42 of 50 rewrites kept the draft's language: English drafts came back in Spanish. Sous now names the draft's language before it writes, and 40 of 40 kept it.
- **Quality.** A blind judge (Claude Opus, each pair in both orders) preferred the new prompt 42 times and the old one 38. That is a tie.
- **What lost.** Telling Sous to leave more choices to the receiver and to stop repeating `CLAUDE.md` made prompts 13% shorter, and the judge preferred the old prompt 25 to 15. We dropped both rules.

## What is not measured yet

Whether tasks turn out better with Sous than with the raw draft. A judge's preference is not a finished task. The plan: vague coding tasks with hidden tests, run on each model with the raw prompt, with the raw prompt plus one line ("look at the repo and infer what is missing"), and with Sous. The results go here, including the ones Sous loses.
