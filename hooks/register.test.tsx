import { familyOf, forModel } from './rules'
import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'sous',
  component: 'AbovePrompt',
  requestId: 'sous',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10, bodyColumns: 100, scroll: { offset: 0, bodyRows: 10 }, view: {} },
} as const

const COOKED = 'Fix the mobile login in src/auth/LoginForm.tsx. Reproduce it at 375px first, then run npm test.'

function engine(on: any, box: { text: string }, asked: string[], sent: { n: number }) {
  on('prompt.read', () => ({ value: { text: box.text, cursor: box.text.length } }))
  on('prompt.fill', (_: unknown, e: { text: string }) => {
    box.text = e.text
    return { isFilled: true }
  })
  on('prompt.submit', (_: unknown, e: { text: string }) => {
    sent.n += 1
    return { text: e.text }
  })
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.repo', () => ({ value: null }))
  on('session.cwd', () => ({ value: '/repo' }))
  on('session.messages', () => ({ value: [{ role: 'user', text: 'the login breaks on my phone', toolUses: [] }] }))
  on('fs.exists', () => ({ value: false }))
  on('process.run', () => ({ value: { exitCode: 0, stdout: 'src/auth/LoginForm.tsx\n', stderr: '' } }))
  on('model.complete', (_: unknown, e: { system: string; prompt: string }) => {
    asked.push(e.system + '\n' + e.prompt)
    return { value: { isAnswered: true, text: JSON.stringify({ prompt: COOKED, added: 'file, check and test command' }) } }
  })
}

for (const surface of ['terminal', 'desktop', 'vscode'] as const) {
  test(`Cook rewrites the draft without sending it, and Undo restores it (${surface})`, async ($, on) => {
    const box = { text: 'fix login its broken on mobile' }
    const asked: string[] = []
    const sent = { n: 0 }
    engine(on, box, asked, sent)

    const ui = await $.ui.mount({ ...BAND, surface } as never)
    await ui.input({ key: 'comment', text: 'only iPhone breaks', kind: 'change' } as never)
    if (surface === 'terminal') await ui.press({ key: 'cook' })
    else await ui.input({ key: 'comment', text: 'only iPhone breaks' } as never)

    expect(box.text).toBe(COOKED)
    expect(sent.n).toBe(0)
    expect(asked[0]).toContain('<comment>\nonly iPhone breaks')
    expect(asked[0]).toContain('<draft>\nfix login its broken on mobile')
    expect(asked[0]).toContain('Claude Opus (claude-opus-5-5)')
    expect(asked[0]).toContain('the login breaks on my phone')
    expect((await ui.find({ type: 'Text', text: /Added/ }))?.text).toBe('Added: file, check and test command. Edit it or send it.')

    await ui.press({ key: 'undo' })
    expect(box.text).toBe('fix login its broken on mobile')
    await ui.unmount()
  })
}

test('an empty prompt box is left alone', async ($, on) => {
  const box = { text: '  ' }
  const asked: string[] = []
  engine(on, box, asked, { n: 0 })
  on('ui.toast', () => ({ value: undefined }))
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' } as never)
  await ui.press({ key: 'cook' })
  await ui.unmount()
  const app = await $.ui.mount({ ...BAND, surface: 'desktop' } as never)
  expect(await app.find({ key: 'cook' } as never)).toBeUndefined()
  await app.input({ key: 'comment', text: '' } as never)
  expect(asked.length).toBe(0)
  expect(box.text).toBe('  ')
  await app.unmount()
})

for (const surface of ['desktop', 'vscode'] as const) {
  test(`the field's own button cooks with the comment empty, and Undo shows only after (${surface})`, async ($, on) => {
    const box = { text: 'add dark mode' }
    const asked: string[] = []
    engine(on, box, asked, { n: 0 })
    const ui = await $.ui.mount({ ...BAND, surface } as never)
    expect(await ui.find({ key: 'cook' } as never)).toBeUndefined()
    expect(await ui.find({ key: 'undo' } as never)).toBeUndefined()

    await ui.input({ key: 'comment', text: '' } as never)

    expect(box.text).toBe(COOKED)
    expect(asked.length).toBe(1)
    expect(asked[0]).not.toMatch(/<comment>\n/)
    expect(await ui.find({ key: 'undo' } as never)).toBeDefined()
    await ui.unmount()
  })
}

test('in the terminal, Enter in the comment cooks like the Cook button', async ($, on) => {
  const box = { text: 'add dark mode' }
  const asked: string[] = []
  engine(on, box, asked, { n: 0 })
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' } as never)
  expect(await ui.find({ key: 'cook' } as never)).toBeDefined()
  await ui.input({ key: 'comment', text: 'keep the brand colors' } as never)
  expect(box.text).toBe(COOKED)
  expect(asked[0]).toContain('<comment>\nkeep the brand colors')
  expect(await ui.find({ key: 'undo' } as never)).toBeDefined()
  await ui.unmount()
})

test('Opus 5.6 and Sonnet 5.6 get their own notes, older models keep theirs', () => {
  expect(familyOf('claude-opus-5-6')).toBe('opus56')
  expect(familyOf('claude-opus-5-6[1m]')).toBe('opus56')
  expect(familyOf('claude-sonnet-5-6')).toBe('sonnet56')
  expect(familyOf('claude-opus-5-5')).toBe('opus')
  expect(familyOf('claude-sonnet-5-5')).toBe('sonnet')
  expect(forModel('claude-opus-5-6')).toContain('Claude Opus 5.6 (claude-opus-5-6)')
})
