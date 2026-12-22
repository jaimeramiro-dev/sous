export type Cook = {
  phase: 'idle' | 'cooking' | 'ready' | 'failed'
  original: string
  cooked: string
  added: string
  comment: string
}

declare module 'claude-code' {
  interface PluginState {
    sous: { state: Shaped<Cook> }
  }
}
