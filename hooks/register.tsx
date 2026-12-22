import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Cook } from '../types'
import { RULES, forModel } from './rules'

const IDLE: Cook = { phase: 'idle', original: '', cooked: '', added: '', comment: '' }
const state = atom({ plugin: 'sous', key: 'state' } as const, IDLE, { shape: 'cook-1' })

// The model that does the rewriting: fast enough for a button, strong enough to
// read a project. The prompt it writes is tuned for the session's own model.
const COOK_MODEL = 'sonnet'

const INSTRUCTION_FILES = ['CLAUDE.md', '.claude/CLAUDE.md', 'AGENTS.md']
const MANIFESTS = ['package.json', 'pyproject.toml', 'Cargo.toml', 'go.mod', 'Gemfile', 'pom.xml']

// `language` comes first and is not shown: naming the draft's language before
// writing keeps an English draft in English in a project with Spanish files.
const SCHEMA = {
  type: 'object',
  properties: { language: { type: 'string' }, prompt: { type: 'string' }, added: { type: 'string' } },
  required: ['language', 'prompt', 'added'],
  additionalProperties: false,
}

async function head($: EngineInterface, path: string, length: number) {
  try {
    return (await $.fs.exists(path)) ? await $.fs.read(path, { length }) : ''
  } catch {
    return ''
  }
}

async function git($: EngineInterface, cwd: string, args: string[], max: number) {
  try {
    const { exitCode, stdout } = await $.process.run(['git', ...args], { cwd, timeoutMs: 5000 })
    return exitCode === 0 ? stdout.slice(0, max) : ''
  } catch {
    return ''
  }
}

const tag = (name: string, text: string) => (text.trim() ? `<${name}>\n${text.trim()}\n</${name}>\n` : '')

// What the project says about itself: its own instruction files first, then
// what a newcomer would look up (manifest, files, what changed lately).
async function project($: EngineInterface) {
  const root = (await $.session.repo())?.root ?? (await $.session.cwd())
  let text = ''
  for (const file of INSTRUCTION_FILES) text += tag(`file path="${file}"`, await head($, `${root}/${file}`, 8000))
  for (const file of MANIFESTS) {
    const body = await head($, `${root}/${file}`, 2500)
    if (body) {
      text += tag(`file path="${file}"`, body)
      break
    }
  }
  text += tag('files', await git($, root, ['ls-files'], 15000))
  text += tag('git_status', await git($, root, ['status', '--short'], 1500))
  text += tag('recent_commits', await git($, root, ['log', '-8', '--oneline'], 1000))
  return text
}

async function conversation($: EngineInterface) {
  try {
    const rows = await $.session.messages({ last: 6 })
    if ('deny' in rows) return ''
    return rows
      .filter(row => row.text.trim())
      .map(row => `${row.role}: ${row.text.slice(0, 1500)}`)
      .join('\n\n')
  } catch {
    return ''
  }
}

// `typed` is the comment field's text when Enter or its button cooked: the
// field's own value, which can be ahead of the last onInput.
async function cook($: EngineInterface, typed?: string) {
  const now = await read($, state)
  const comment = typed ?? now.comment
  if (now.phase === 'cooking') return
  const box = (await $.prompt.read()).text
  // Pressed again on an untouched result: cook the original again with the new
  // comment. Edited by hand: start from the person's own version.
  const original = now.phase === 'ready' && box === now.cooked ? now.original : box
  if (!original.trim()) {
    $.ui.toast('Write your idea in the prompt box first')
    return
  }
  await update($, state, (s): Cook => ({ ...s, phase: 'cooking', original, cooked: '', added: '', comment }))

  const model = await $.session.model()
  const [facts, talk] = await Promise.all([project($), conversation($)])
  const ask = tag('project', facts) + tag('conversation', talk) + tag('comment', comment) + tag('draft', original)
  const request = { system: RULES + '\n\n' + forModel(model), prompt: ask, schema: SCHEMA, maxTokens: 6000, effort: 'medium' as const, timeoutMs: 120000 }

  let reply = await $.model.complete({ ...request, model: COOK_MODEL })
  if (!reply.isAnswered && reply.reason === 'api-error') reply = await $.model.complete({ ...request, model })
  let cooked = ''
  let added = ''
  if (reply.isAnswered) {
    try {
      const json = JSON.parse(reply.text)
      cooked = String(json.prompt ?? '').trim()
      added = String(json.added ?? '').trim()
    } catch {}
  }
  // The person may have typed on while it cooked: never overwrite that.
  if (!cooked || (await $.prompt.read()).text !== box) {
    await update($, state, (s): Cook => ({ ...s, phase: 'failed', original: '', added: cooked ? 'You kept typing, so your text stays as it is.' : '' }))
    return
  }
  await $.prompt.fill({ text: cooked, mode: 'replace' })
  await update($, state, (s): Cook => ({ ...s, phase: 'ready', original, cooked, added }))
}

async function undo($: EngineInterface) {
  const now = await read($, state)
  await $.prompt.fill({ text: now.original, mode: 'replace' })
  await update($, state, s => ({ ...IDLE, comment: s.comment }))
}

export const register: Register = on => {
  // Sent: the comment and the undo go with it.
  on('prompt.submit', async ($, e, next) => {
    await update($, state, () => IDLE)
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const { Box, Button, Input, Text } = $.ui.resolve(e)
    const now = await read($, state)
    const line =
      now.phase === 'cooking'
        ? 'Cooking…'
        : now.phase === 'ready'
          ? now.added === 'unchanged'
            ? 'Already a good prompt. Nothing changed.'
            : `Added: ${now.added}. Edit it or send it.`
          : now.phase === 'failed'
            ? now.added || 'Could not cook it. Your text is unchanged.'
            : ''

    const label = now.phase === 'cooking' ? 'Cooking…' : 'Cook'
    // The apps draw the field's own submit button beside it, so that button is
    // Cook there; the terminal shows it only while the field has focus.
    const isTerminal = e.surface === 'terminal'

    return (
      <Box flexDirection="column">
        <Box gap="sm">
          {isTerminal && <Button key="cook" label={label} onPress={() => cook($)} />}
          <Input
            key="comment"
            placeholder="Comment (optional)"
            submitLabel={label}
            value={now.comment}
            onInput={value => update($, state, s => ({ ...s, comment: value }))}
            onSubmit={value => cook($, value)}
          />
          {now.phase === 'ready' && <Button key="undo" label="Undo" onPress={() => undo($)} />}
        </Box>
        {line && <Text dimColor>{line}</Text>}
      </Box>
    )
  })
}
