window.__ModuleLoader__.load({
  id: '@local/font-tuner',
  factory(require) {
    const React = require('react')

    /* Two scales, both percentages of a built-in size:
       - `chatFontScale` multiplies the app's own conversation font size. The
         theme writes that size on `body` as `--dsh-content-font-size` (an
         integer px value, 10–22), and every markdown token and message style
         derives from it at `body`, so a `!important` override there rescales
         the whole transcript.
       - `sidebarScale` scales the left sidebar list. Its row titles, meta
         lines and timestamps are hard-coded px in the shell's CSS modules and
         expose no variable, so the list is zoomed as one unit: text, leading
         icons and row height keep their proportions.
       Both fields are the Host entry's volatile fields: the Host projects them
       into this page with the boot graph, and the shared settings form writes
       them back into the profile, so they survive restarts and the desktop's
       per-launch random port. */
    const NS = 'fontTuner'
    const BUNDLE = '@local/font-tuner'
    const FIELD_CHAT = 'chatFontScale'
    const FIELD_SIDE = 'sidebarScale'

    const CHAT_MIN = 100
    const CHAT_MAX = 180
    const CHAT_DEFAULT = 100
    const SIDE_MIN = 100
    const SIDE_MAX = 160
    const SIDE_DEFAULT = 100

    /** The built-in conversation font size, read from the theme's inline `body` variable. */
    const FALLBACK_CHAT_PX = 14

    /** Message-body size the theme boot script wrote before plugins ran. */
    function readChatBasePx() {
      const raw = document.body.style.getPropertyValue('--dsh-content-font-size')
      const parsed = Number.parseFloat(raw)
      return Number.isFinite(parsed) && parsed > 0 ? parsed : FALLBACK_CHAT_PX
    }

    /* A scale of 100% injects nothing: the built-in size stays untouched, so a
       user who resets a slider gets the stock rendering back rather than a
       copy of whatever the theme happened to write at boot. */
    const cssFor = (chatScale, sidebarScale) => {
      const rules = []
      if (chatScale !== CHAT_DEFAULT) {
        rules.push(`body{--dsh-content-font-size:calc(${readChatBasePx()}px * ${chatScale / 100})!important}`)
      }
      if (sidebarScale !== SIDE_DEFAULT) {
        rules.push(`[data-sidebar-scrollport]{zoom:${sidebarScale / 100}}`)
      }
      return rules.join('\n')
    }

    const SETTINGS_CSS = `
.font-tuner-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 0;
}
.font-tuner-field + .font-tuner-field {
  border-top: 0.5px solid var(--dsw-alias-border-l4);
}
.font-tuner-field label {
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 500;
}
.font-tuner-control {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.font-tuner-range {
  flex: 1;
  min-width: 120px;
  max-width: 360px;
  height: 18px;
  margin: 0;
  accent-color: var(--dsw-alias-state-business-primary);
  cursor: pointer;
}
.font-tuner-number {
  box-sizing: border-box;
  width: 64px;
  height: 30px;
  padding: 6px 8px;
  border: 0.5px solid var(--dsw-alias-border-l4);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-3);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  text-align: right;
  appearance: textfield;
}
.font-tuner-number::-webkit-outer-spin-button,
.font-tuner-number::-webkit-inner-spin-button { appearance: none; margin: 0; }
.font-tuner-number:focus-visible {
  border-color: var(--dsw-alias-state-business-primary);
  outline: 2px solid var(--dsw-alias-state-business-primary);
  outline-offset: 1px;
}
.font-tuner-unit { color: var(--dsw-alias-label-tertiary); font-size: 13px; }
.font-tuner-hint {
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 1.5;
}
.font-tuner-status {
  margin: 0;
  min-height: 18px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}
.font-tuner-status[data-tone='saved'] { color: var(--dsw-alias-state-success-primary); }
.font-tuner-status[data-tone='failed'] { color: var(--dsw-alias-state-error-primary); }
@media (pointer: coarse) {
  .font-tuner-number { font-size: 16px; }
}
@media (max-width: 520px) {
  .font-tuner-control { flex-wrap: wrap; }
  .font-tuner-range { flex-basis: 100%; max-width: none; }
}
`

    const en = {
      chatLabel: 'Conversation text size',
      chatHint: '100%–180% of the font size in Settings → Appearance. 100% leaves the conversation exactly as configured.',
      chatSlider: 'Conversation text size percentage',
      sideLabel: 'Left sidebar size',
      sideHint: '100%–160%. Scales the workspace and session list as one unit, so icons and row height grow with the text.',
      sideSlider: 'Left sidebar size percentage',
      saved: 'Saved.',
      saving: 'Saving…',
      failed: 'Could not save; restored the stored value.',
    }

    const zh = {
      chatLabel: '对话字号',
      chatHint: '100%–180%，按「设置 → 外观」里的字号等比放大。100% 时完全保持原样。',
      chatSlider: '对话字号百分比',
      sideLabel: '左侧列表字号',
      sideHint: '100%–160%，整体缩放左侧工作区与会话列表：文字、图标与行高按同一比例放大。',
      sideSlider: '左侧列表字号百分比',
      saved: '已保存。',
      saving: '保存中…',
      failed: '保存失败，已恢复为已保存的值。',
    }

    /** Round and clamp any accepted input into one scale's integer range. */
    function clampScale(value, min, max) {
      const number = typeof value === 'number' ? value : Number.parseFloat(String(value))
      if (!Number.isFinite(number)) return undefined
      return Math.min(max, Math.max(min, Math.round(number)))
    }

    /** The smallest observable the slot hook compartment accepts. */
    function createValueStore(initial) {
      let current = initial
      const listeners = new Set()
      return {
        getSnapshot: () => current,
        subscribe: (listener) => {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        set: (next) => {
          if (next === current) return
          current = next
          for (const listener of listeners) listener()
        },
      }
    }

    /** Locate the settings namespace this plugin's entry registered. */
    function findNamespace(configForms) {
      const view = configForms.describe().getSnapshot().view
      if (view === undefined) return undefined
      for (const namespace of view.namespaces) {
        const value = namespace.value
        if (value === null || typeof value !== 'object') continue
        if (Object.hasOwn(value, FIELD_CHAT) || Object.hasOwn(value, FIELD_SIDE)) return namespace.ns
      }
      return undefined
    }

    /** One slider row: label, range, exact number, unit, and its own hint. */
    function ScaleField(props) {
      const { id, label, hint, min, max, value, text, onSlide, onText, onCommitRange, onCommitText, onKeyDown } = props
      return React.createElement('div', { className: 'font-tuner-field' },
      React.createElement('label', { htmlFor: id }, label),
      React.createElement('div', { className: 'font-tuner-control' },
        React.createElement('input', {
          type: 'range',
          className: 'font-tuner-range',
          min,
          max,
          step: 1,
          value,
          'aria-label': label,
          'aria-valuetext': `${value}%`,
          onChange: onSlide,
          onPointerUp: onCommitRange,
          onKeyUp: onCommitRange,
          onBlur: onCommitRange,
        }),
        React.createElement('input', {
          id,
          type: 'number',
          className: 'font-tuner-number',
          min,
          max,
          step: 1,
          value: text,
          inputMode: 'numeric',
          autoComplete: 'off',
          'aria-label': label,
          onChange: onText,
          onBlur: onCommitText,
          onKeyDown,
        }),
        React.createElement('span', { className: 'font-tuner-unit', 'aria-hidden': 'true' }, '%'),
      ),
      React.createElement('p', { className: 'font-tuner-hint' }, hint))
    }

    function FontTunerSettings(props) {
      const { t } = props
      const acceptedChat = props.useChat((value) => value)
      const acceptedSide = props.useSide((value) => value)
      const [draft, setDraft] = React.useState({ chat: acceptedChat, side: acceptedSide })
      const [text, setText] = React.useState({ chat: String(acceptedChat), side: String(acceptedSide) })
      const [status, setStatus] = React.useState('idle')
      const draftRef = React.useRef({ chat: acceptedChat, side: acceptedSide })
      const chatId = React.useId()
      const sideId = React.useId()

      // A Host-accepted change (our write or another page's) is the new truth.
      React.useEffect(() => {
        draftRef.current = { ...draftRef.current, chat: acceptedChat }
        setDraft((current) => ({ ...current, chat: acceptedChat }))
        setText((current) => ({ ...current, chat: String(acceptedChat) }))
      }, [acceptedChat])
      React.useEffect(() => {
        draftRef.current = { ...draftRef.current, side: acceptedSide }
        setDraft((current) => ({ ...current, side: acceptedSide }))
        setText((current) => ({ ...current, side: String(acceptedSide) }))
      }, [acceptedSide])

      React.useEffect(() => {
        if (status !== 'saved') return undefined
        const timer = setTimeout(() => {
          setStatus((current) => (current === 'saved' ? 'idle' : current))
        }, 2000)
        return () => clearTimeout(timer)
      }, [status])

      /** Range and default of one field, so both rows share the same handlers. */
      const specOf = (field) => field === 'chat'
        ? { min: CHAT_MIN, max: CHAT_MAX }
        : { min: SIDE_MIN, max: SIDE_MAX }

      const applyDraft = (field, next) => {
        draftRef.current = { ...draftRef.current, [field]: next }
        setDraft((current) => ({ ...current, [field]: next }))
        setText((current) => ({ ...current, [field]: String(next) }))
      }

      const commitDraft = (field) => {
        const next = draftRef.current[field]
        props.preview(field, next)
        setStatus('saving')
        void props.commit(field, next).then((saved) => { setStatus(saved ? 'saved' : 'failed') })
      }

      const onSlide = (field) => (event) => {
        const { min, max } = specOf(field)
        const next = clampScale(event.target.value, min, max)
        if (next === undefined) return
        if (status !== 'saving') setStatus('idle')
        applyDraft(field, next)
        props.preview(field, next)
      }

      const onText = (field) => (event) => {
        if (status !== 'saving') setStatus('idle')
        setText((current) => ({ ...current, [field]: event.target.value }))
      }

      const commitText = (field) => () => {
        const { min, max } = specOf(field)
        const next = clampScale(text[field], min, max)
        if (next === undefined) {
          setText((current) => ({ ...current, [field]: String(draftRef.current[field]) }))
          return
        }
        applyDraft(field, next)
        commitDraft(field)
      }

      const onKeyDown = (field) => (event) => {
        if (event.key === 'Enter') {
          event.preventDefault()
          commitText(field)()
        } else if (event.key === 'Escape') {
          event.preventDefault()
          setText((current) => ({ ...current, [field]: String(draftRef.current[field]) }))
        }
      }

      const statusText = status === 'saved' ? t('saved')
        : status === 'saving' ? t('saving')
          : status === 'failed' ? t('failed') : ''

      return React.createElement('div', null,
      React.createElement(ScaleField, {
        id: chatId, label: t('chatLabel'), hint: t('chatHint'),
        min: CHAT_MIN, max: CHAT_MAX, value: draft.chat, text: text.chat,
        onSlide: onSlide('chat'), onText: onText('chat'),
        onCommitRange: commitDraft.bind(null, 'chat'),
        onCommitText: commitText('chat'),
        onKeyDown: onKeyDown('chat'),
      }),
      React.createElement(ScaleField, {
        id: sideId, label: t('sideLabel'), hint: t('sideHint'),
        min: SIDE_MIN, max: SIDE_MAX, value: draft.side, text: text.side,
        onSlide: onSlide('side'), onText: onText('side'),
        onCommitRange: commitDraft.bind(null, 'side'),
        onCommitText: commitText('side'),
        onKeyDown: onKeyDown('side'),
      }),
      React.createElement('p', {
        className: 'font-tuner-status',
        role: 'status',
        'aria-live': 'polite',
        'data-tone': status,
      }, statusText))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx, config) {
        const chatRef = config === undefined ? undefined : config[FIELD_CHAT]
        const sideRef = config === undefined ? undefined : config[FIELD_SIDE]

        let persistedChat = clampScale(chatRef === undefined ? undefined : chatRef.get(), CHAT_MIN, CHAT_MAX)
        if (persistedChat === undefined) persistedChat = CHAT_DEFAULT
        let persistedSide = clampScale(sideRef === undefined ? undefined : sideRef.get(), SIDE_MIN, SIDE_MAX)
        if (persistedSide === undefined) persistedSide = SIDE_DEFAULT

        const chatStore = createValueStore(persistedChat)
        const sideStore = createValueStore(persistedSide)

        const style = document.createElement('style')
        style.dataset.fontTuner = ''
        const paint = (chatScale, sidebarScale) => {
          style.textContent = cssFor(chatScale, sidebarScale)
        }
        paint(persistedChat, persistedSide)

        const settingsStyle = document.createElement('style')
        settingsStyle.dataset.fontTunerSettings = ''
        settingsStyle.textContent = SETTINGS_CSS

        ctx.effect(() => {
          document.head.append(style, settingsStyle)
          return () => {
            style.remove()
            settingsStyle.remove()
          }
        }, 'font-tuner: stylesheet')

        // The theme rewrites the base conversation size on `body` when the user
        // changes it in Settings; a scaled conversation must follow that base.
        ctx.effect(() => {
          const observer = new MutationObserver(() => {
            paint(chatStore.getSnapshot(), sideStore.getSnapshot())
          })
          observer.observe(document.body, { attributes: true, attributeFilter: ['style'] })
          return () => { observer.disconnect() }
        }, 'font-tuner: base font tracking')

        // The Host re-sends each field whenever the accepted value changes.
        ctx.effect(() => {
          if (chatRef === undefined) return
          return chatRef.subscribe(() => {
            const next = clampScale(chatRef.get(), CHAT_MIN, CHAT_MAX)
            if (next === undefined) return
            persistedChat = next
            chatStore.set(next)
            paint(next, sideStore.getSnapshot())
          })
        }, 'font-tuner: synced conversation scale')

        ctx.effect(() => {
          if (sideRef === undefined) return
          return sideRef.subscribe(() => {
            const next = clampScale(sideRef.get(), SIDE_MIN, SIDE_MAX)
            if (next === undefined) return
            persistedSide = next
            sideStore.set(next)
            paint(chatStore.getSnapshot(), next)
          })
        }, 'font-tuner: synced sidebar scale')

        let form
        const resolveForm = async (configForms) => {
          if (form !== undefined) return form
          let namespace = findNamespace(configForms)
          if (namespace === undefined) {
            await configForms.describe().ensure().catch(() => {})
            namespace = findNamespace(configForms)
          }
          if (namespace === undefined) return undefined
          form = configForms.get(namespace)
          return form
        }

        const generation = { chat: 0, side: 0 }
        const commit = async (field, value) => {
          const isChat = field === 'chat'
          const max = isChat ? CHAT_MAX : SIDE_MAX
          const min = isChat ? CHAT_MIN : SIDE_MIN
          const name = isChat ? FIELD_CHAT : FIELD_SIDE
          const store = isChat ? chatStore : sideStore
          const next = clampScale(value, min, max)
          if (next === undefined) return false
          const persisted = () => (isChat ? persistedChat : persistedSide)
          const configForms = ctx.get('configForms')
          if (configForms === undefined) return false
          const current = ++generation[field]
          const paintCurrent = () => paint(chatStore.getSnapshot(), sideStore.getSnapshot())
          if (next === persisted()) {
            store.set(next)
            paintCurrent()
            return true
          }
          // Show the choice at once; a refusal restores the accepted value below.
          store.set(next)
          paintCurrent()
          const target = await resolveForm(configForms)
          if (current !== generation[field]) return true
          if (target === undefined) {
            store.set(persisted())
            paintCurrent()
            return false
          }
          try {
            const saved = await target.set(name, next)
            if (current !== generation[field]) return true
            if (saved) {
              if (isChat) persistedChat = next
              else persistedSide = next
              return true
            }
          } catch (error) {
            console.warn(`[font-tuner] could not save ${name}`, error)
          }
          store.set(persisted())
          paintCurrent()
          return false
        }

        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'font-tuner: dictionaries')
        ctx.inject(['configForms'], (child) => {
          child.slots.inject('plugins.bundle.config', () => child.slots.register({
            name: 'plugins.bundle.config',
            key: BUNDLE,
            locale: NS,
            inject: () => ({
              hooks: { chat: chatStore, side: sideStore },
              preview: (field, value) => {
                const isChat = field === 'chat'
                const next = clampScale(value, isChat ? CHAT_MIN : SIDE_MIN, isChat ? CHAT_MAX : SIDE_MAX)
                if (next === undefined) return
                if (isChat) chatStore.set(next)
                else sideStore.set(next)
                paint(chatStore.getSnapshot(), sideStore.getSnapshot())
              },
              commit,
            }),
          }, FontTunerSettings))
        })
      },
    }
  },
})
