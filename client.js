window.__ModuleLoader__.load({
  id: 'dsh-session-delete',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement
    const currentVersion = '1.1.0'
    const NS = 'dsh-session-delete'
    const DELETE_URL = 'api/session-delete/delete'

    const ZH = {
      'action.delete': '删除对话',
      'menu.delete': '删除对话',
      'dialog.title': '将对话移入回收站？',
      'dialog.desc': '“{title}”将移入回收站，双击鲸鱼可恢复。',
      'dialog.hint': '运行中的对话需先停止；由它创建的子任务记录会一并移入回收站。',
      'dialog.cancel': '取消',
      'dialog.confirm': '移入回收站',
      'dialog.deleting': '正在移动…',
      'dialog.close': '关闭',
      'toast.deleted': '对话已移入回收站',
      'toast.warning': '对话记录已移入回收站，但部分清理未完成。请刷新列表并检查缓存。',
      'toast.gone': '未找到这条对话，已请求刷新列表。',
      'error.check': '无法核实会话状态或完整移动文件，已停止删除。请检查任务和文件占用。',
      'error.busy': '正在删除其他对话，请稍后再试。',
      'error.partial': '删除或恢复未完成。请勿重试，检查数据目录中的 session-delete-trash 文件夹和备份。',
      'toast.refreshWarning': '对话已移入回收站，但列表刷新失败。请刷新页面或重新打开应用。',
      'error.active': '这个对话还有正在运行的任务。请先关闭这个窗口，停止任务后再回来删除。',
      'error.live': '这个对话仍在使用中，暂时无法删除。请先切换到其他对话，或重启应用后再试。',
      'error.subagent': '子任务对话不能单独删除，请删除它所属的对话。',
      'error.unsupported': '当前的会话存储方式暂不支持移入回收站。',
      'error.network': '连接中断，删除结果未知。请刷新列表后核对。',
      'error.unavailable': '删除服务不可用，请确认“删除对话”插件已启用。',
      'error.failed': '删除失败，请稍后重试。',
    }
    const EN = {
      'action.delete': 'Delete conversation',
      'menu.delete': 'Delete conversation',
      'dialog.title': 'Move to trash?',
      'dialog.desc': '“{title}” can be restored by double-clicking the whale.',
      'dialog.hint': 'Stop a running conversation first. Subagent records it created move with it.',
      'dialog.cancel': 'Cancel',
      'dialog.confirm': 'Move to trash',
      'dialog.deleting': 'Deleting…',
      'dialog.close': 'Close',
      'toast.deleted': 'Moved to trash',
      'toast.warning': 'Logs moved to trash. Some cleanup failed. Refresh and check caches.',
      'toast.gone': 'Conversation not found. Requested a refresh.',
      'error.check': 'Stopped. Could not verify or stage all sessions. Check running work and file locks.',
      'error.busy': 'Another deletion is in progress.',
      'error.partial':
        'Removal or recovery incomplete. Do not retry. Check session-delete-trash folders and backups.',
      'toast.refreshWarning':
        'Moved to trash, but the list could not refresh. Reload the page or reopen the app.',
      'error.active':
        'This conversation still has running work. Close this dialog, stop the work, then try again.',
      'error.live':
        'This conversation is still in use and cannot be deleted right now. Switch to another conversation or restart the app, then try again.',
      'error.subagent':
        'A subagent conversation cannot be deleted on its own. Delete the conversation it belongs to instead.',
      'error.unsupported': 'Permanent deletion is not supported by this Session storage backend.',
      'error.network': 'Connection lost. Refresh and verify the deletion result.',
      'error.unavailable':
        'The delete service is unavailable. Check that the “Delete conversation” plugin is enabled.',
      'error.failed': 'Deletion failed. Please try again.',
    }

    const CSS = `
.dsd-row-action {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin: -4px;
  padding: 0;
  border: none;
  border-radius: var(--dsw-radius-xs);
  background: transparent;
  cursor: pointer;
  color: var(--dsw-alias-state-error-primary);
}
.dsd-row-action > svg {
  width: 14px;
  height: 14px;
}
.dsd-row-action:focus-visible {
  outline-offset: -2px;
}
@media (hover: hover) {
  .dsd-row-action:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
.dsd-modal-root {
  pointer-events: auto;
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(24px, var(--dsh-frame-overlay-top, 24px)) 24px;
}
.dsd-modal-mask {
  position: absolute;
  inset: var(--dsh-frame-chrome-top, 0px) 0 0;
  backdrop-filter: var(--dsw-mask-blur);
}
.dsd-modal-mask::after {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--dsw-alias-bg-mask-1);
  animation: dsd-modal-enter var(--ds-transition-duration) var(--ds-ease-in-out);
}
.dsd-modal-dialog {
  box-sizing: border-box;
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: min(420px, 100%);
  padding: 0 0 24px;
  overflow: hidden;
  border: 0;
  border-radius: var(--dsw-radius-panel);
  background: var(--dsw-alias-bg-layer-2);
  box-shadow: var(--dsw-elevation-prominent);
  animation: dsd-modal-enter var(--ds-transition-duration) var(--ds-ease-in-out);
}
.dsd-modal-dialog:focus {
  outline: none;
}
@keyframes dsd-modal-enter {
  from { opacity: 0; }
  to { opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .dsd-modal-mask::after, .dsd-modal-dialog { animation: none; }
}
.dsd-modal-content {
  display: flex;
  flex-direction: column;
  width: 100%;
}
.dsd-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 22px 24px 12px;
}
.dsd-modal-title {
  margin: 0;
  font-size: 16px;
  line-height: 24px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}
.dsd-modal-close {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  cursor: pointer;
  color: var(--dsw-alias-label-secondary);
}
.dsd-modal-close:disabled {
  cursor: not-allowed;
  opacity: 0.4;
}
@media (hover: hover) {
  .dsd-modal-close:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
.dsd-modal-desc {
  margin: 0;
  padding: 0 24px;
  font-size: 14px;
  line-height: 22px;
  font-weight: 400;
  color: var(--dsw-alias-label-primary);
  overflow-wrap: anywhere;
}
.dsd-modal-hint {
  margin: 8px 0 0;
  padding: 0 24px;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
}
.dsd-modal-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 12px;
  padding: 0 24px;
}
.dsd-modal-error {
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-state-error-primary);
}
.dsd-modal-status {
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}
.dsd-modal-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 0 24px;
}
.dsd-btn {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 36px;
  padding: 0 14px;
  border: 0.5px solid transparent;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  box-shadow: inset 0 0 0 var(--dsh-hairline-width, 0.5px) var(--dsh-button-outline-color, var(--dsw-alias-border-l3));
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 14px;
  line-height: 22px;
  cursor: pointer;
}
.dsd-btn:disabled {
  cursor: not-allowed;
  opacity: 0.4;
}
@media (hover: hover) {
  .dsd-btn:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
.dsd-btn:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}
.dsd-btn-danger:not(:disabled) {
  color: var(--dsw-alias-state-error-primary);
}
`

    function TrashIcon(props) {
      const size = props && typeof props.size === 'number' ? props.size : 16
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 36 36',
          fill: 'none',
          xmlns: 'http://www.w3.org/2000/svg',
          'aria-hidden': 'true',
          focusable: 'false',
        },
        h('path', {
          d: 'M13.6 12.6V10.2C13.6 9.2 14.4 8.4 15.4 8.4H20.6C21.6 8.4 22.4 9.2 22.4 10.2V12.6',
          stroke: 'currentColor',
          strokeWidth: 2.6,
          strokeLinecap: 'round',
        }),
        h('rect', { x: 8.5, y: 12.2, width: 19, height: 3.4, rx: 1.7, fill: 'currentColor' }),
        h('path', {
          d: 'M12 17.3H24L23.3 26.5C23.2 27.9 22.1 29 20.7 29H15.3C13.9 29 12.8 27.9 12.7 26.5L12 17.3Z',
          stroke: 'currentColor',
          strokeWidth: 2.2,
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M16 20.5V25.4M20 20.5V25.4',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
        }),
      )
    }

    function CloseIcon(props) {
      const size = props && typeof props.size === 'number' ? props.size : 14
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 14 14',
          fill: 'none',
          'aria-hidden': 'true',
          focusable: 'false',
        },
        h('path', {
          d: 'M3 3L11 11M11 3L3 11',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinecap: 'round',
        }),
      )
    }

    function createStore(initial) {
      let value = initial
      const listeners = new Set()
      return {
        getSnapshot() {
          return value
        },
        subscribe(listener) {
          listeners.add(listener)
          return () => {
            listeners.delete(listener)
          }
        },
        set(next) {
          value = next
          for (const listener of [...listeners]) listener()
        },
      }
    }

    function createClientError(code, message, details) {
      const error = new Error(message || code)
      error.name = 'SessionDeleteClientError'
      error.code = code
      error.details = details
      return error
    }

    function manager(host, api, demo = false) {
      const surface = document.createElement('div')
      host.append(surface)
      const root = surface.attachShadow({ mode: 'open' })
      const icon = (name) =>
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' +
        {
          trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
          chat: 'M21 13a5 5 0 0 1-5 5H9l-6 4V8a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5ZM8 9h8M8 13h5',
          back: 'M4 10h11a6 6 0 0 1 0 12H9M10 4l-6 6 6 6',
          x: 'M6 6l12 12M6 18L18 6',
          search: 'M10 3a7 7 0 1 1 0 14 7 7 0 1 1 0-14M15 15l6 6',
        }[name] +
        '"/></svg>'
      root.innerHTML = `<style>
  *{box-sizing:border-box}section{background:#fff;color:#202531;font:14px/1.55 system-ui,"Microsoft YaHei",sans-serif;border-radius:18px;padding:24px;width:min(580px,93vw);box-shadow:0 18px 60px #20355819;text-align:left}
  button,input{font:inherit;color:inherit}button{border:0;background:transparent;cursor:pointer;border-radius:8px;padding:7px 10px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}button:hover{background:#edf3fb}button:disabled{opacity:.45;cursor:default}
  header,footer,nav,.row,.find,.tools{display:flex;align-items:center;gap:8px}header,footer{justify-content:space-between}header{font-size:20px;font-weight:650}
  small,.muted{color:#68768c;font-size:12px}nav{margin:16px 0;gap:12px;border-bottom:1px solid #e6ebf3}
  nav button{padding:10px 4px;border-radius:0;border-bottom:2px solid transparent}nav .on{color:#235fcd;border-color:#3269df;font-weight:600}
  b{font-size:12px;background:#edf2fa;color:#526786;padding:0 7px;border-radius:10px}
  .find{background:#f4f6f9;color:#707c8f;padding:8px 12px;border-radius:10px}.find input{background:none;outline:none;border:0;width:100%;color:#25354c}
  .row{padding:11px 2px;border-bottom:1px solid #f0f2f5}.row:hover{background:#f8faff}.rows{overflow:auto;height:min(318px,42vh)}
  input[type=checkbox]{appearance:none;background:white;border:1px solid #adb8c5;border-radius:4px;display:grid;place-items:center;color:#e43141;font:bold 15px/1 system-ui;}input[type=checkbox]:checked:after{content:"✓"}input[type=checkbox]:indeterminate:after{content:"−"}input[type=checkbox]{width:16px;height:16px;cursor:pointer;flex:none}
  .title{flex:1;min-width:0;overflow-wrap:anywhere}.row small{display:block}.red{color:#c83940}.blue{color:#2466d5}
  [hidden]{display:none!important}.actions{display:flex;gap:8px;margin-left:auto;flex-wrap:wrap;justify-content:flex-end}
  #purge{color:#ba2b37;background:#fff4f4;border:1px solid #f4c6c9;padding:8px 12px}
  #purge:hover:not(:disabled){background:#ffe4e6}#desc.red{font-weight:600}
  footer{margin-top:14px;flex-wrap:wrap}.tools{margin:10px 0;color:#647085;font-size:13px}
  .primary{background:#2765cd;color:white;padding:9px 15px}.primary:hover{background:#1452b5}.danger,.danger:hover{background:#c4353e;color:white}
  #notice{font-size:13px;color:#275e92;max-height:90px;overflow:auto;overflow-wrap:anywhere}#notice:not(:empty){padding:10px;background:#eff6ff;border-radius:8px;margin-top:10px}
  dialog{color:#222d41;background:white;width:min(370px,86vw);border:0;border-radius:15px;padding:22px;box-shadow:0 8px 50px #0002}dialog::backdrop{background:#101c3540}h3{margin:0}#items{max-height:24vh;overflow:auto;white-space:pre-line;overflow-wrap:anywhere}.empty{text-align:center;padding:65px 0;color:#647085}
  @media(max-width:480px){section{padding:15px}.row button{padding:5px}nav{gap:6px}}
  [hidden]{display:none!important}.actions{flex-wrap:wrap}#retention p{font-size:14px}#retention .red{color:#ad3041}
  </style><section><header>小鲸鱼回收站<small>${currentVersion}</small><button id="settings" style="font-size:14px">鲸鱼设置</button><button id="close" aria-label="关闭">${demo ? '重置演示' : icon('x')}</button></header>
  <nav><button id="active"></button><button id="trash"></button><button style="margin-left:auto;font-size:13px;color:#2865bb" id="setup">自动清理</button></nav>
  <dialog id="retention"><h3>回收站自动清理</h3>
  <label class="tools"><input type="checkbox" id="auto">开启到期永久删除</label>
  <label>保留 <input style="color-scheme:light;background:#fff!important;color:#111!important;-webkit-text-fill-color:#111;opacity:1;width:76px;padding:5px;border:1px solid #bbcde2;border-radius:6px" type="number" id="days" min="1" max="365" required value="7"> 天（1–365）</label>
  <p>只对之后移入回收站的对话生效，已有记录保留原期限。归档不自动处理。</p>
  <p class="red">到期后对话及关联子任务将永久删除，无法恢复。关闭后取消所有倒计时，重新开启也不会追溯。</p>
  <footer><button id="back">取消</button><button id="save" class="primary">保存</button></footer></dialog>
  <div class="find">${icon('search')}<input id="q" type="search" placeholder="搜索标题或会话 ID"></div>
  <label class="tools"><input id="all" type="checkbox">全选当前结果 <span id="num"></span></label>
  <div class="rows"></div><div id="notice" role="status"></div><footer><small id="hint"></small><div class="actions"><button id="archiveMove" hidden>移入回收站</button><button class="primary" id="batch"></button><button id="purge" disabled hidden>永久删除所选</button></div></footer></section>
  <dialog><h3></h3><p id="items"></p><p id="desc"></p><footer><button id="no" autofocus>取消</button><button class="primary" id="yes"></button></footer></dialog>`
      const $ = (s) => root.querySelector(s)
      let bin = true,
        active = [],
        trash = [],
        selected = new Set(),
        shown = []
      const prompt = $('dialog:not(#retention)')
      let config = { enabled: false, days: 7 }
      $('#setup').onclick = () => {
        $('#auto').checked = config.enabled
        $('#days').value = config.days
        $('#auto').onchange = () =>
          ($('#save').textContent = $('#auto').checked ? '确认自动永久删除' : '保存')
        $('#auto').onchange()
        $('#retention').showModal()
      }
      $('#back').onclick = () => $('#retention').close()
      $('#save').onclick = async () => {
        if (!$('#days').reportValidity()) return
        $('#save').disabled = true
        try {
          config = await send({
            action: 'savePolicy',
            enabled: $('#auto').checked,
            days: $('#days').valueAsNumber,
            confirm: true,
          })
          $('#retention').close()
          $('#notice').textContent = config.enabled
            ? '新移入的对话将在 ' + config.days + ' 天后永久删除'
            : '已关闭自动清理'
          await refresh()
        } catch {
          $('#retention').close()
          $('#notice').textContent = '保存失败，请重新打开核对设置。'
        } finally {
          $('#save').disabled = false
        }
      }
      $('#archiveMove').onclick = () => ask('move', [...selected])
      function render() {
        for (const [s, list, name, i, on] of [
          ['#active', active, '已归档', 'chat', !bin],
          ['#trash', trash, '回收站', 'trash', bin],
        ]) {
          $(s).innerHTML = icon(i) + name + ' <b>' + list.length + '</b>'
          $(s).className = on ? 'on' : ''
        }
        const q = $('#q').value.trim().toLowerCase()
        shown = (bin ? trash : active).filter((x) => (x.title + ' ' + x.id).toLowerCase().includes(q))
        const rows = $('.rows')
        rows.replaceChildren()
        if (!shown.length)
          rows.innerHTML =
            '<div class="empty">' + (q ? '没有匹配的对话' : bin ? '回收站是空的' : '暂无归档对话') + '</div>'
        for (const item of shown) {
          const row = document.createElement('div')
          row.className = 'row'
          row.innerHTML = '<input type="checkbox"><label class="title"><div></div><small></small></label>'
          const box = row.firstChild
          box.checked = selected.has(item)
          box.setAttribute('aria-label', item.title)
          box.onchange = () => {
            box.checked ? selected.add(item) : selected.delete(item)
            sync()
          }
          row.querySelector('label').onclick = () => box.click()
          row.querySelector('.title div').textContent = item.title
          row.querySelector('small').textContent =
            (bin ? new Date(item.date).toLocaleString('zh-CN') + ' · ' : '') +
            item.id +
            (item.count > 1 ? ' · 含 ' + (item.count - 1) + ' 个子任务' : '')
          if (bin) {
            const line = row.querySelector('small')
            line.textContent =
              new Date(item.date).toLocaleString('zh-CN') +
              (item.count > 1 ? ' · 含 ' + (item.count - 1) + ' 个子任务' : '')
            const tag = document.createElement('small')
            const left = item.due - Date.now()
            tag.textContent = !item.due
              ? '手动清理'
              : left <= 0
                ? '到期，等待清理'
                : left < 86400000
                  ? '剩余不足 1 天'
                  : '剩余 ' + Math.ceil(left / 86400000) + ' 天'
            tag.title = item.due ? new Date(item.due).toLocaleString() : ''
            if (item.due && left <= 86400000) tag.style.color = '#be3140'
            row.insertBefore(tag, row.querySelector('label').nextSibling)
          }
          for (const act of bin ? ['restore', 'purge'] : ['unarchive', 'move', 'purge']) {
            const btn = document.createElement('button')
            btn.className = ['restore', 'unarchive'].includes(act) ? 'blue' : 'red'
            btn.title =
              act === 'move' ? '移入回收站' : ['restore', 'unarchive'].includes(act) ? '恢复' : '永久删除'
            btn.setAttribute('aria-label', btn.title)
            btn.innerHTML = ['restore', 'unarchive'].includes(act) ? icon('back') + '恢复' : icon('trash')
            btn.onclick = () => ask(act, [item])
            row.append(btn)
          }
          rows.append(row)
        }
        $('#setup').hidden = !bin
        $('#setup').textContent = config.enabled ? '自动清理 · ' + config.days + ' 天' : '自动清理 · 关'
        $('#hint').textContent = bin ? '永久删除无法撤销' : '归档不自动清理'
        sync()
      }
      function sync() {
        const n = selected.size
        $('#num').textContent = '· 已选 ' + n + ' 条'
        $('#all').checked = n > 0 && n === shown.length
        $('#all').indeterminate = n > 0 && n < shown.length
        $('#archiveMove').hidden = bin
        $('#archiveMove').disabled = !n
        $('#purge').hidden = false
        $('#purge').disabled = !n
        $('#purge').textContent = '永久删除所选' + (n ? ' (' + n + ')' : '')
        $('#batch').disabled = !n
        $('#batch').textContent = (bin ? '恢复所选' : '取消归档') + (n ? ' (' + n + ')' : '')
      }
      async function refresh() {
        selected.clear()
        try {
          config = await send({ action: 'policy' })
          ;[active, trash] = await api.load()
          render()
        } catch {
          active = []
          trash = []
          render()
          $('#notice').textContent = '无法读取清单，请关闭后重试。'
        }
      }
      function tab(b) {
        bin = b
        selected.clear()
        $('#q').value = ''
        $('#notice').textContent = ''
        render()
      }
      $('#trash').onclick = () => tab(true)
      $('#active').onclick = () => tab(false)
      $('#q').oninput = () => {
        selected.clear()
        render()
      }
      $('#all').onchange = (e) => {
        selected = e.target.checked ? new Set(shown) : new Set()
        render()
      }
      $('#purge').onclick = () => {
        if (selected.size)
          ask(
            'purge',
            shown.filter((x) => selected.has(x)),
          )
      }
      $('#batch').onclick = () => ask(bin ? 'restore' : 'unarchive', [...selected])
      $('#settings').onclick = () => {
        host.close()
        api.settings()
      }
      $('#close').onclick = () => (demo ? location.reload() : host.close())
      $('#no').onclick = () => prompt.close()
      function ask(act, items) {
        const label = { unarchive: '取消归档', move: '移入回收站', restore: '恢复', purge: '永久删除' }[act]
        if (!items.length || prompt.open) return
        const children = items.reduce((n, x) => n + Math.max(0, (x.count || 1) - 1), 0)
        $('#desc').className = act === 'purge' ? 'red' : ''
        prompt.querySelector('h3').textContent = label + ' ' + items.length + ' 条对话？'
        $('#items').textContent = items
          .map(
            (x) =>
              x.title +
              ' · ' +
              x.id +
              (x.count > 1 ? '（含 ' + (x.count - 1) + ' 个子任务）' : '') +
              (act === 'purge' && bin ? ' · ' + new Date(x.date).toLocaleString('zh-CN') : ''),
          )
          .join('\n')
        $('#desc').textContent = {
          unarchive: '将所选对话放回侧栏。',
          move: '关联子任务将一同移入。运行中的对话会跳过。',
          restore: '恢复对话和关联子任务。已有同名 ID 时不会覆盖。',
          purge:
            '将从本机永久删除这 ' +
            items.length +
            ' 条对话' +
            (children ? '及关联的 ' + children + ' 个子任务' : '') +
            (bin ? '' : '及其全部关联子任务') +
            '，无法恢复。',
        }[act]
        const yes = $('#yes')
        yes.textContent = label
        yes.className = 'primary' + (act === 'purge' ? ' danger' : '')
        prompt.showModal()
        $('#no').focus()
        yes.onclick = async () => {
          yes.disabled = $('#no').disabled = true
          prompt.oncancel = (e) => e.preventDefault()
          let ok = 0,
            warn = 0
          const bad = []
          for (const item of items) {
            if (items.length > 1) yes.textContent = label + ' ' + (ok + bad.length + 1) + ' / ' + items.length
            try {
              const result = await api.run(act, item)
              if (result?.warnings?.length) warn++
              ok++
            } catch (e) {
              bad.push(item.title + '（' + (e.message || '请刷新后核实') + '）')
              if (['partial', 'network'].includes(e.code)) break
            }
          }
          $('#notice').textContent =
            '已' +
            label +
            ' ' +
            ok +
            ' 条' +
            (warn ? '，其中 ' + warn + ' 条需核对工作区或缓存' : '') +
            (bad.length ? '。未完成或需核实：' + bad.join('、') : '') +
            (items.length > ok + bad.length ? '。剩余操作已停止。' : '')
          await refresh()
          yes.disabled = $('#no').disabled = false
          prompt.oncancel = null
          prompt.close()
        }
      }
      refresh()
    }

    async function send(payload) {
      const base =
        typeof document !== 'undefined' && document.baseURI ? document.baseURI : 'http://dsh.internal/'
      const url = new URL(DELETE_URL, base).href
      let response
      try {
        response = await fetch(url, {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload),
        })
      } catch (cause) {
        throw createClientError('network', String(cause))
      }
      let body = null
      try {
        body = await response.json()
      } catch {
        if (response.ok) throw createClientError('network', 'incomplete response')
        body = null
      }
      if (body !== null && body.ok === true) return body.value
      if (body !== null && body.ok === false && body.error) {
        throw createClientError(
          String(body.error.code || 'failure'),
          String(body.error.message || ''),
          body.error.details,
        )
      }
      throw createClientError(
        response.status === 404 ||
          response.status === 405 ||
          response.status === 401 ||
          response.status === 403
          ? 'unavailable'
          : 'failure',
        'HTTP ' + response.status,
      )
    }

    return {
      inject: [
        'remote',
        'remote.pluginManager',
        'slots',
        'contextMenus',
        'locale',
        'sessions',
        'workspaces',
        'uiWorkspace',
      ],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh: ZH, en: EN }), 'dsh-session-delete: dictionaries')
        const t = (key, params) => {
          try {
            return ctx.locale.bind(NS)(key, params)
          } catch {
            return ZH[key] || EN[key] || key
          }
        }

        ctx.effect(() => {
          const style = document.createElement('style')
          style.setAttribute('data-plugin', 'dsh-session-delete')
          style.textContent =
            CSS +
            ' .dsd-box{display:inline-grid;place-items:center;box-sizing:border-box;flex:0 0 16px;width:16px;height:16px;margin-right:5px;background:white;border:1px solid #b7bfca;border-radius:4px;color:#e43141;font:bold 15px/1 system-ui;cursor:pointer}.dsd-box[aria-checked=true]::after{content:"✓"}'
          document.head.appendChild(style)
          return () => {
            style.remove()
          }
        }, 'dsh-session-delete: styles')

        const dialogStore = createStore(null)

        function workspaceIdOf(sessionId) {
          try {
            const items = ctx.workspaces.list.getSnapshot().items
            const owner = items.find(
              (item) => Array.isArray(item.sessionIds) && item.sessionIds.includes(sessionId),
            )
            return owner ? owner.workspaceId : undefined
          } catch {
            return undefined
          }
        }

        function isMainView(sessionId) {
          try {
            const info = ctx.sessions.retainInfo(sessionId).getSnapshot()
            return ((info && info.retainedBy && info.retainedBy.mainView) || 0) > 0
          } catch {
            return false
          }
        }

        function requestDelete(sessionId, displayTitle) {
          if (typeof sessionId !== 'string' || sessionId.length === 0) return
          dialogStore.set({
            sessionId,
            displayTitle:
              typeof displayTitle === 'string' && displayTitle.trim().length > 0
                ? displayTitle.trim()
                : sessionId,
            workspaceId: workspaceIdOf(sessionId),
            wasMain: isMainView(sessionId),
          })
        }

        function errorText(error) {
          const code = error && error.code
          if (['check', 'busy', 'partial'].includes(code)) return t('error.' + code)
          if (code === 'active') return t('error.active')
          if (code === 'live') return t('error.live')
          if (code === 'subagent') return t('error.subagent')
          if (code === 'unsupported') return t('error.unsupported')
          if (code === 'network') return t('error.network')
          if (code === 'unavailable') return t('error.unavailable')
          return t('error.failed')
        }

        let whale
        function installWhale() {
          const host = document.createElement('div')
          host.id = 'dsd-whale'
          document.body.append(host)
          const root = host.attachShadow({ mode: 'open' })
          root.innerHTML = `<style>
          :host{--accent:#2169d4;--paper:white;font:14px system-ui;color:#183558}
          #pet{position:fixed;z-index:4;width:clamp(168px,25vw,290px);aspect-ratio:300/225;touch-action:none;cursor:grab;outline-offset:6px;isolation:isolate}#pet.mini{width:95px}#pet svg{width:100%;overflow:visible;animation:float 3.8s ease-in-out infinite;filter:drop-shadow(0 9px 6px #1266b328)}#pet:before{content:'';position:absolute;bottom:-1%;left:12%;width:70%;height:9%;border-radius:50%;background:#237bc034;filter:blur(6px)}#pet:after{content:'';position:absolute;inset:-9%;border-radius:50%;border:2px dashed transparent;z-index:-1}#pet.hungry:after{background:#ffffff3a;border-color:var(--accent);animation:halo .8s ease infinite alternate}#pet.hungry svg,#pet.eat svg{animation:none}#pet.eat svg{animation:munch .52s ease-out}#pet.move{cursor:grabbing}#pet.move svg{animation:none}#tail{transform-origin:211px 136px;animation:tail 2.6s ease-in-out infinite alternate}#fin{transform-origin:153px 135px;animation:fin 2.3s ease-in-out infinite alternate}.hungry #tail{animation-duration:.28s}#call{position:absolute;bottom:99%;left:46%;transform:translateX(-50%);background:var(--paper);padding:6px 13px;border-radius:14px;box-shadow:0 4px 20px #11548e14;white-space:nowrap;font-weight:600;color:var(--accent);pointer-events:none}@keyframes float{50%{transform:translateY(-9px) rotate(2deg)}}@keyframes tail{from{transform:rotate(-9deg)}to{transform:rotate(12deg)}}@keyframes fin{to{transform:rotate(-17deg)}}@keyframes halo{to{transform:scale(1.07)}}@keyframes munch{25%{transform:scale(1.11,.87)}56%{transform:scale(.96,1.08)}80%{transform:scale(1.03,.96)}}.air{position:absolute;border-radius:50%;border:1.5px solid #ffffffac;background:radial-gradient(circle at 30% 25%,#fff9,transparent 28%);pointer-events:none;animation:drift 6s ease-in-out infinite alternate}@keyframes drift{to{transform:translate(9px,-30px)}}#pet svg{filter:drop-shadow(0 8px 3px #2a5f9b1a);display:block}#pet:before{left:19%;width:77%;height:7%;bottom:-2%}#tail{transform-origin:54px 141px;animation-name:swing}#fin{transform-origin:176px 168px;animation-name:wave}#spray{transform-origin:190px 49px;transform:scale(.8)}@keyframes swing{0%{transform:rotate(-5deg)}100%{transform:rotate(6deg)}}@keyframes wave{to{transform:rotate(6deg)}}#sizing{position:absolute;bottom:11%;width:min(370px,94%);left:50%;transform:translateX(-50%);border:1px solid #ffffff77;border-radius:17px;padding:12px 16px;background:color-mix(in srgb,var(--paper) 85%,transparent);box-shadow:0 5px 25px #1432540d;backdrop-filter:blur(10px);z-index:5}
          #pet{z-index:10000;user-select:none;pointer-events:auto}#pet.left svg{scale:-1 1}
          #pet svg,#pet:after,#pet:before{pointer-events:none}
          [hidden]{display:none!important}button{cursor:pointer;border:0;background:#e8f3ff;color:#175cba;border-radius:8px;padding:7px;font:inherit}
          [aria-pressed=true],#commit{background:#2369cf;color:white}
          aside{position:fixed;z-index:10001;background:white;padding:11px;box-shadow:0 5px 30px #15335036;border-radius:14px;max-width:95vw}
          #opts{max-height:calc(100vh - 12px);overflow:auto;width:246px;box-sizing:border-box}#opts #px,#updateLink{background:#fff;color:#111;color-scheme:light;border:1px solid #bccde1;border-radius:5px;padding:4px;box-sizing:border-box}
          #updateLink{width:100%;margin-top:6px}#updateStatus{display:block;line-height:1.5}#opts div{display:flex;gap:5px;align-items:center;margin:6px 0}
          input{width:55px;color:#153350}input[type=range]{width:112px}
          #bar,#msg{bottom:16px;left:50%;transform:translateX(-50%);white-space:normal}
          #msg{bottom:76px;max-height:30vh;overflow:auto}#msg button{margin-left:10px}
          </style><div id="pet" tabindex="0" role="button" aria-label="小鲸鱼回收站" title="双击打开回收站 · 右键设置 · 拖动换位置"><svg viewBox="0 0 300 225" aria-hidden="true">
<defs>
<linearGradient id="seaBlue" x1=".25" y1="0" x2=".8" y2="1"><stop stop-color="#759ed7"/><stop offset=".8" stop-color="#527fbe"/><stop offset="1" stop-color="#466caf"/></linearGradient>
<clipPath id="lip"><path id="cut"/></clipPath>
<filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" stitchTiles="stitch" result="texture"/><feColorMatrix type="saturate" values="0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<path id="shape" d="M62 135C74 151 93 153 107 127C132 78 158 58 203 56C249 54 286 85 290 125C292 151 262 181 230 195C179 217 123 214 82 190Q55 176 43 145"/>
</defs>
<g stroke="#213c62" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">
<g id="tail"><path fill="#7097cc" d="M69 149Q59 142 64 132Q92 114 76 86C72 79 69 86 63 93Q52 104 50 112Q37 102 15 102Q5 102 12 115Q24 142 44 145L51 156"/><path d="M19 108Q34 108 43 115M72 93L65 102" fill="none" stroke="#abcbef" stroke-width="3"/></g>
<use href="#shape" fill="url(#seaBlue)"/><use href="#shape" filter="url(#paper)" opacity=".13" stroke="none"/>
<path fill="none" stroke="#b6d9f7" stroke-width="4" d="M147 85Q170 63 203 64M215 65l6 1"/>
<path fill="#f7faf8" d="M119 201C159 191 194 148 225 132Q266 109 290 125C292 151 262 181 230 195C197 210 155 215 119 201Z"/>
<path fill="none" stroke-width="2.7" d="M134 205Q175 192 214 141M151 208Q193 191 229 133M169 209Q217 184 243 127M188 208Q236 181 255 123M207 204Q250 179 266 122M228 195Q269 166 277 123M251 182Q279 155 285 125"/>
<path id="fin" d="M171 158Q155 181 85 193C67 196 78 209 96 210Q153 214 191 170" fill="#608bc6"/>
<path d="M91 201Q124 201 147 190" fill="none" stroke="#91b2dc" stroke-width="3"/>
<g id="spray" stroke="#4077ae" stroke-width="2" fill="#69afe4">
<path d="M190 45C189 32 174 24 180 14C186 4 203 9 198 22Q193 33 190 45Z"/>
<path d="M178 46Q171 25 158 29C147 33 152 45 161 44Q169 42 178 46Z"/>
<path d="M200 45Q208 25 219 27C232 32 223 41 216 40Q207 40 200 45Z"/></g>
<g id="eyes" fill="#112842" stroke="none" transform="translate(0 0)">
<g transform="rotate(-16 225 118)"><ellipse cx="193" cy="121" rx="5.9" ry="8.4"/><ellipse cx="258" cy="119" rx="5.7" ry="8.3"/><circle cx="191" cy="118" r="1.8" fill="white"/><circle cx="256" cy="116" r="1.8" fill="white"/></g></g>
<g fill="#f8acaa" opacity=".83" stroke="none"><ellipse cx="178" cy="142" rx="9" ry="4" transform="rotate(-18 178 142)"/><ellipse cx="274" cy="113" rx="7" ry="3.6" transform="rotate(-14 274 113)"/></g>
<path id="mouth" fill="#1a3154"/><ellipse cx="250" cy="174" rx="36" ry="18" fill="#fa9199" stroke="none" clip-path="url(#lip)"/>
</g></svg>
<span id="call" hidden>松手，啊呜！</span></div>
          <aside id="opts" hidden><div>鲸鱼大小 <input id="size" type="range" min="56" max="280"><input id="px" type="number" min="56" max="280"></div>
          <div><button id="west">← 朝左</button><button id="east">朝右 →</button><button id="mini"></button></div>
          <div><button id="many">多选对话</button><button id="home">重置位置</button><button id="done">完成</button></div><label><input id="alerts" style="width:auto" type="checkbox">移入成功时提醒我</label>
          </aside>
          <dialog id="updateDialog" aria-labelledby="updateTitle" style="border:0;border-radius:15px;padding:22px;background:white;color:#172c44;width:min(350px,80vw)">
            <strong id="updateTitle">小鲸鱼回收站 · v${currentVersion}</strong>
            <p id="updateStatus" role="status"></p>
            <input readonly hidden id="updateLink" aria-label="新版安装地址">
            <div style="margin-top:16px;text-align:right"><button id="closeUpdate">关闭</button> <button id="installUpdate" style="background:#2169d4;color:white" hidden>立即更新</button></div>
          </dialog>
          <dialog id="review" style="border:none;border-radius:15px;padding:22px;background:white;color:#172c44;width:min(390px,85vw)"><strong></strong><ol style="max-height:38vh;overflow:auto;overflow-wrap:anywhere"></ol><p>关联子任务将一同移入，可在小鲸鱼回收站恢复。</p><button id="cancel">取消</button> <button id="commit">移入回收站</button></dialog>
          <aside id="msg" role="status" hidden><span></span><button id="undo" hidden>撤销</button><label id="quiet"><input style="width:auto" type="checkbox" id="mute">不再提醒</label><button>知道了</button></aside>`
          const $ = (id) => root.getElementById(id),
            pet = $('pet'),
            opts = $('opts'),
            review = $('review'),
            msg = $('msg')
          const ctrl = new AbortController(),
            listen = (name, fn) => window.addEventListener(name, fn, { capture: true, signal: ctrl.signal })
          let leftward = false,
            drag = null,
            busy = false,
            source = null,
            timer
          const picked = new Map(),
            clamp = (x, a, b) => Math.max(a, Math.min(x, b))
          let pref = {}
          try {
            pref = JSON.parse(localStorage.getItem('dsd-whale-v1')) || {}
          } catch {}
          if (typeof pref !== 'object' || Array.isArray(pref)) pref = {}
          function layout() {
            const w = clamp(Math.round(+pref.width || 120), 56, 280)
            leftward = pref.left === true
            pet.classList.toggle('left', leftward)
            pet.style.width = w + 'px'
            pet.style.left =
              clamp(
                Number.isFinite(pref.x) ? pref.x * (innerWidth - w) : innerWidth - w - 24,
                0,
                innerWidth - w,
              ) + 'px'
            pet.style.top =
              clamp(
                Number.isFinite(pref.y) ? pref.y * (innerHeight - w * 0.75) : innerHeight - w * 0.75 - 115,
                0,
                innerHeight - w * 0.75,
              ) + 'px'
            $('size').value = $('px').value = w
            $('mini').textContent = w === 56 ? '还原大小' : '一键缩小'
            $('west').setAttribute('aria-pressed', leftward)
            $('east').setAttribute('aria-pressed', !leftward)
            const b = pet.getBoundingClientRect()
            opts.style.left = clamp(b.right - 246, 6, innerWidth - 252) + 'px'
            if (!opts.hidden) reposition()
            try {
              localStorage.setItem('dsd-whale-v1', JSON.stringify(pref))
            } catch {}
          }
          const pkgName = 'dsh-session-delete'
          const status = $('updateStatus'),
            updateDialog = $('updateDialog'),
            installBtn = $('installUpdate')
          const reposition = () => {
            const box = pet.getBoundingClientRect(),
              height = opts.offsetHeight
            opts.style.top =
              clamp(
                box.top > height + 12 ? box.top - height - 6 : box.bottom + 6,
                6,
                innerHeight - height - 6,
              ) + 'px'
          }
          function report(message) {
            status.textContent = message
          }
          async function installed() {
            const response = await ctx.remote.pluginManager.listBundles({ names: [pkgName] })
            return response.ok ? response.value.find((b) => b.name === pkgName) : null
          }
          $('closeUpdate').onclick = () => updateDialog.close()
          let checking = false
          async function checkUpdate() {
            if (!updateDialog.open) updateDialog.showModal()
            if (checking) return
            checking = true
            installBtn.hidden = $('updateLink').hidden = true
            report('正在读取版本清单…')
            try {
              const latest = await send({ action: 'checkUpdate' })
              if (!latest.newer) {
                report('GitHub ' + latest.version + ' · 暂无更新')
                return
              }
              const spec = 'https://github.com/moka-zhan/dsh-whale-bin#' + latest.sha
              $('updateLink').value = spec
              $('updateLink').hidden = false
              $('updateLink').onclick = (e) => e.target.select()
              const canUpdate = async () => {
                const b = await installed().catch(() => null)
                return b?.update === 'git' && b.version === currentVersion
              }
              if (!(await canUpdate())) {
                report(
                  '新版 ' +
                    latest.version +
                    ' · 当前来源不支持直接更新。复制下方地址，备份后通过插件管理重新安装。',
                )
                return
              }
              installBtn.hidden = false
              report(
                '新版 ' + latest.version + ' · 请先备份并结束任务。更新时鲸鱼会暂时消失，请勿退出 Harness。',
              )
              installBtn.onclick = async () => {
                if (busy || checking) return
                checking = installBtn.disabled = true
                report('正在更新，请勿退出 Harness…')
                try {
                  if (!(await canUpdate())) {
                    report('安装状态已变化，请重启后检查。')
                    return
                  }
                  const r = await ctx.remote.pluginManager.updateBundle(pkgName, latest.version, { spec })
                  if (!r.ok) throw Error()
                  const { result, restore } = r.value
                  if (['applied', 'restart-required'].includes(result.application)) {
                    installBtn.hidden = true
                    report('更新已安装，请重启 Harness 后核对版本。')
                  } else if (result.failedAt === 'spec-host') {
                    report('Harness 连接 GitHub 失败，旧版未改动。请稍后重试。')
                  } else if (restore) {
                    report(
                      ['applied', 'restart-required'].includes(restore.application)
                        ? '更新失败，已回退，请重启核对。'
                        : '更新和回退未完成，请检查插件管理。',
                    )
                  } else report('未完成更新，请在插件管理中核对状态。')
                } catch {
                  report('无法确认结果，请重启并核对版本。')
                } finally {
                  checking = installBtn.disabled = false
                }
              }
            } catch (e) {
              report(
                '检查失败 · ' +
                  (e.details?.reason || '插件服务未响应，请重启 Harness 后重试') +
                  '。请稍后重试。',
              )
            } finally {
              checking = false
            }
          }
          layout()
          listen('resize', layout)
          $('west').onclick = () => {
            pref.left = true
            layout()
          }
          $('east').onclick = () => {
            pref.left = false
            layout()
          }
          $('home').onclick = () => {
            delete pref.x
            delete pref.y
            layout()
          }
          $('size').oninput = $('px').onchange = (e) => {
            pref.width = clamp(+e.target.value, 56, 280)
            layout()
          }
          $('mini').onclick = () => {
            if (+pref.width === 56) pref.width = pref.previous || 120
            else {
              pref.previous = pref.width || 120
              pref.width = 56
            }
            layout()
          }
          $('done').onclick = () => (opts.hidden = true)
          pet.oncontextmenu = (e) => {
            e.preventDefault()
            opts.hidden = !opts.hidden
            layout()
          }
          listen('pointerdown', (e) => {
            if (!e.composedPath().includes(host)) opts.hidden = true
          })
          pet.onpointerdown = (e) => {
            if (e.button || busy) taps = 0
            if (e.button || busy) return
            opts.hidden = true
            drag = { x: e.clientX, y: e.clientY, b: pet.getBoundingClientRect() }
            pet.setPointerCapture(e.pointerId)
          }
          pet.onpointermove = (e) => {
            if (!drag) return
            const dx = e.clientX - drag.x,
              dy = e.clientY - drag.y,
              b = drag.b
            if (!drag.moved && Math.hypot(dx, dy) < 5) return
            drag.moved = true
            pref.x = clamp((b.left + dx) / Math.max(1, innerWidth - b.width), 0, 1)
            pref.y = clamp((b.top + dy) / Math.max(1, innerHeight - b.height), 0, 1)
            layout()
          }
          let taps = 0
          pet.onpointerup = (e) => {
            const d = drag
            drag = null
            if (!d || d.moved || e.button !== 0 || busy) {
              taps = 0
              return
            }
            taps = Math.min(taps + 1, 2)
          }
          pet.onpointercancel = () => {
            drag = null
            taps = 0
          }
          pet.ondblclick = (e) => {
            e.preventDefault()
            const ready = taps === 2
            taps = 0
            if (ready && !busy && e.button === 0) openManager()
          }
          pet.onlostpointercapture = () => (drag = null)
          pet.onkeydown = (e) => {
            if (e.key === 'Enter') openManager()
          }
          function mouth(n) {
            const d =
              'M' +
              (209 - 7 * n) +
              ' 144 C225 ' +
              (133 - 18 * n) +
              ' 259 ' +
              (112 - 9 * n) +
              ' ' +
              (280 + 5 * n) +
              ' 122 C' +
              (257 + 30 * n) +
              ' ' +
              (113 + 58 * n) +
              ' 237 ' +
              (126 + 76 * n) +
              ' ' +
              (209 - 7 * n) +
              ' 144Z'
            $('mouth').setAttribute('d', d)
            $('cut').setAttribute('d', d)
          }
          let open = 0,
            aim = 0
          function animate() {
            open += (aim - open) * 0.24
            if (Math.abs(aim - open) < 0.002) open = aim
            mouth(open)
            if (open !== aim) requestAnimationFrame(animate)
          }
          function gape(n) {
            aim = n
            animate()
          }
          mouth(0)
          function fountain() {
            const head = $('spray')
            head.getAnimations().forEach((a) => a.cancel())
            head.animate(
              [
                'scale(.8)',
                'scale(.85,.15)',
                'scale(1.48,1.9)',
                'scale(1.3,1.45)',
                'scale(.76,.66)',
                'scale(.8)',
              ].map((transform) => ({ transform })),
              { duration: 820, easing: 'ease-in-out' },
            )
            const b = pet.getBoundingClientRect(),
              u = Math.max(0.52, b.width / 300)
            for (let i = -4; i <= 4; i++) {
              const d = document.createElement('i'),
                x = i * 19 * u,
                y = -(94 - Math.abs(i) * 10 + (i % 2) * 12) * u
              d.style.cssText =
                'position:fixed;pointer-events:none;z-index:10005;background:#65c7ff;border:1px solid #3783bf;box-shadow:inset 2px 2px #ffffffaa;border-radius:70% 40% 60% 50%;width:' +
                10 * u +
                'px;height:' +
                14 * u +
                'px;left:' +
                (b.left + b.width * (leftward ? 0.367 : 0.633) - 5 * u) +
                'px;top:' +
                (b.top + b.height * 0.19) +
                'px'
              document.body.append(d)
              d.animate(
                [
                  { opacity: 0, transform: 'scale(.2)' },
                  {
                    opacity: 1,
                    offset: 0.4,
                    transform: 'translate(' + x * 0.65 + 'px,' + y + 'px) rotate(' + i * 13 + 'deg)',
                  },
                  { opacity: 0, transform: 'translate(' + x * 1.35 + 'px,8px) scale(.35)' },
                ],
                { delay: 165 + Math.abs(i) * 18, duration: 690, fill: 'both', easing: 'ease-in-out' },
              ).onfinish = () => d.remove()
            }
          }

          function notify(on) {
            pref.muted = !on
            $('alerts').checked = on
            $('mute').checked = !on
            layout()
          }
          $('alerts').checked = !pref.muted
          $('alerts').onchange = (e) => notify(e.target.checked)
          $('mute').onchange = (e) => notify(!e.target.checked)
          function tell(text, keys = [], success = false) {
            if (success && pref.muted) return
            $('quiet').hidden = !success
            $('undo').hidden = !keys.length
            $('undo').onclick = async () => {
              if (busy) return
              busy = true
              clearTimeout(timer)
              $('undo').hidden = true
              let n = 0
              try {
                for (const key of keys) {
                  await send({ action: 'restore', key })
                  n++
                }
                await ctx.sessions.refresh()
                tell('已恢复 ' + n + ' 条')
              } catch {
                tell('已恢复 ' + n + ' 条，请核对回收站和侧栏。')
              } finally {
                busy = false
              }
            }
            clearTimeout(timer)
            msg.hidden = false
            msg.firstChild.textContent = text
            timer = setTimeout(() => (msg.hidden = true), 9500)
          }
          msg.lastChild.onclick = () => (msg.hidden = true)
          const marker = (e) =>
            e.target.closest?.('[role="treeitem"]')?.querySelector('.dsd-row-action[data-dsd]')
          let selecting = false,
            pending = []
          function paint() {
            const label = selecting ? '取消' + (picked.size ? ' ' + picked.size : '') : '批量'
            if (bulk.textContent !== label) bulk.textContent = label
            if (!selecting) {
              document.querySelectorAll('.dsd-box').forEach((x) => x.remove())
              return
            }
            for (const el of document.querySelectorAll('[data-dsd]')) {
              const row = el.closest('[role="treeitem"]')
              if (!row) continue
              let box = row.querySelector('.dsd-box')
              if (!box) {
                box = document.createElement('span')
                box.className = 'dsd-box'
                box.setAttribute('role', 'checkbox')
                box.tabIndex = 0
                box.onkeydown = (e) => {
                  if (['Enter', ' '].includes(e.key)) {
                    e.preventDefault()
                    e.stopPropagation()
                    box.click()
                  }
                }
                row.prepend(box)
              }
              box.setAttribute('aria-label', el.dataset.title)
              box.setAttribute('aria-checked', String(picked.has(el.dataset.dsd)))
            }
          }
          function multi(on = true) {
            opts.hidden = true
            selecting = on
            picked.clear()
            paint()
          }
          $('many').onclick = () => multi()
          $('cancel').onclick = () => review.close()
          listen('keydown', (e) => {
            if (e.key === 'Escape' && !review.open) {
              opts.hidden = true
              multi(false)
            }
          })
          listen('click', (e) => {
            if (!selecting) return
            const el = marker(e)
            if (!el) return
            e.preventDefault()
            e.stopImmediatePropagation()
            if (e.target.closest('.dsd-row-action')) {
              if (!picked.size) {
                tell('请先勾选需要移入回收站的对话')
                return
              }
              pending = [...picked]
              review.querySelector('strong').textContent =
                '将已勾选的 ' + pending.length + ' 条对话移入回收站？'
              review.querySelector('ol').replaceChildren(
                ...pending.map(([id, title]) => {
                  const li = document.createElement('li')
                  li.textContent = title + ' · ' + id
                  return li
                }),
              )
              review.showModal()
              $('cancel').focus()
              return
            }
            const id = el.dataset.dsd
            if (picked.has(id)) picked.delete(id)
            else picked.set(id, el.dataset.title)
            paint()
          })
          const bulk = document.createElement('button')
          bulk.type = 'button'
          bulk.className = 'dsd-multi'
          bulk.title = '批量选择对话'
          bulk.textContent = '批量'
          bulk.style.cssText =
            'flex:none;cursor:pointer;border:0;background:transparent;color:inherit;font-size:12px;white-space:nowrap;padding:4px'
          bulk.onclick = () => multi(!selecting)
          const sheet = document.createElement('style')
          sheet.textContent =
            '[class*="_headerActions"]:has(>.dsd-multi):not([class*="_headerActionsHidden"]){max-width:104px}.dsd-multi:hover{background:#8196af40!important;border-radius:6px}'
          document.head.append(sheet)
          function mount() {
            if (bulk.isConnected) return
            const header = document.querySelector('[class*="_searchSlot"] + [class*="_headerActions"]')
            if (header) header.prepend(bulk)
          }
          mount()
          const observer = new MutationObserver(() => {
            mount()
            if (selecting) paint()
          })
          observer.observe(document.body, { childList: true, subtree: true })
          async function eat(entries) {
            if (busy || !entries.length) return
            busy = true
            multi(false)
            opts.hidden = true
            msg.hidden = true
            const done = [],
              errors = []
            let warnings = 0
            try {
              for (const [id, title] of entries) {
                try {
                  const main = isMainView(id),
                    ws = main && workspaceIdOf(id)
                  const result = await send({ sessionId: id, title: title || id })
                  if (!result?.deleted) throw createClientError('gone', '会话已不存在')
                  done.push(result.key)
                  if (result.warnings?.length) warnings++
                  if (main)
                    try {
                      ctx.uiWorkspace.startSession(ws)
                    } catch {}
                } catch (e) {
                  errors.push(errorText(e))
                  if (['partial', 'network'].includes(e.code)) break
                }
              }
              if (done.length) {
                pet.classList.add('eat')
                fountain()
                setTimeout(() => pet.classList.remove('eat'), 530)
                try {
                  await ctx.sessions.refresh()
                } catch {
                  errors.push('请刷新列表')
                }
              }
              tell(
                '已移入回收站 ' +
                  done.length +
                  ' / ' +
                  entries.length +
                  ' 条，双击鲸鱼可恢复。' +
                  (warnings ? '有清理警告。' : '') +
                  (errors[0] || ''),
                done.filter(Boolean),
                !errors.length && !warnings && done.length === entries.length,
              )
            } finally {
              busy = false
            }
          }
          $('commit').onclick = () => {
            review.close()
            eat(pending)
          }
          function hover(on) {
            pet.classList.toggle('hungry', on)
            $('call').hidden = !on
            gape(on ? 1 : 0)
          }
          const type = 'application/x-dsh-session'
          listen('dragstart', (e) => {
            const el = marker(e)
            source = el ? [el.dataset.dsd, el.dataset.title] : null
          })
          listen('dragend', () => {
            source = null
            hover(false)
          })
          pet.ondragover = (e) => {
            if (!source || busy || !e.dataTransfer.types.includes(type)) return
            e.preventDefault()
            e.stopPropagation()
            e.dataTransfer.dropEffect = 'copy'
            if ($('call').hidden) hover(true)
          }
          pet.ondragleave = () => hover(false)
          pet.ondrop = (e) => {
            e.preventDefault()
            e.stopPropagation()
            hover(false)
            const id = e.dataTransfer.getData(type)
            if (!source || source[0] !== id || busy) return
            if (selecting && !picked.has(id)) {
              source = null
              tell('请拖动已勾选的对话')
              return
            }
            const entries = picked.has(id) ? [...picked] : [source]
            source = null
            eat(entries)
          }
          whale = {
            multi,
            checkUpdate,
            settings() {
              opts.hidden = false
              layout()
            },
          }
          return () => {
            observer.disconnect()
            bulk.remove()
            sheet.remove()
            ctrl.abort()
            clearTimeout(timer)
            host.remove()
            multi(false)
          }
        }
        ctx.effect(installWhale, 'dsd: whale')

        function openManager() {
          if (document.querySelector('dialog.dsd-manager')) return
          whale.multi(false)

          const host = document.createElement('dialog')
          host.className = 'dsd-manager'
          host.style.cssText =
            'padding:0;border:0;background:transparent;border-radius:18px;max-width:98vw;max-height:96vh;'
          document.body.append(host)
          host.onclose = () => host.remove()
          host.showModal()
          manager(host, {
            settings: () => whale.settings(),
            async load() {
              await ctx.sessions.refresh()
              const state = ctx.sessions.list.getSnapshot()
              const entries = state.ids.map((id) => [id, state.byId[id]])
              const list = entries
                .filter(([id, s]) => s && s.origin !== 'subagent')
                .map(([id, s]) => ({
                  id,
                  title: typeof s.title === 'string' && s.title.trim() ? s.title : s.displayTitle || id,
                }))
              const archived = ctx.workspaces.list.getSnapshot().archivedSessionIds || []
              return [list.filter((x) => archived.includes(x.id)), await send({ action: 'list' })]
            },
            async run(action, item) {
              try {
                if (!item.key) {
                  if (!ctx.workspaces.list.getSnapshot().archivedSessionIds.includes(item.id))
                    throw createClientError('gone', '归档状态已变化')
                  if (action === 'unarchive') return await ctx.workspaces.unarchiveSession(item.id)
                  if (action === 'purge') {
                    const staged = await send({ sessionId: item.id, title: item.title })
                    if (!staged?.key || !staged.deleted) throw createClientError('gone', '请刷新')
                    try {
                      await send({ action: 'purge', key: staged.key, confirm: true })
                    } catch {
                      throw createClientError('partial', '请核对回收站')
                    }
                    return staged
                  }
                }
                const main = action === 'move' && isMainView(item.id)
                const ws = main ? workspaceIdOf(item.id) : null
                const value = await send(
                  action === 'move'
                    ? { sessionId: item.id, title: item.title }
                    : { action, key: item.key, confirm: action === 'purge' },
                )
                if (value?.alreadyGone) throw createClientError('gone', '会话已不存在')
                if (main)
                  try {
                    ctx.uiWorkspace.startSession(ws)
                  } catch {}
                return value
              } catch (e) {
                e.message =
                  {
                    active: '任务运行中',
                    live: '会话占用中',
                    conflict: '存在同 ID 记录',
                    partial: '操作不完整，请停止并检查备份',
                    network: '连接中断，结果未知',
                    gone: '会话已不存在',
                  }[e.code] || '请刷新后核实'
                throw e
              }
            },
          })
        }
        function DeleteRowButton(props) {
          const sessionId = props.sessionId
          let summary
          try {
            summary = props.useSessions((state) => state.byId[sessionId])
          } catch {
            summary = undefined
          }
          if (summary && summary.origin === 'subagent') return null
          const label = props.t('action.delete')
          return h(
            'button',
            {
              type: 'button',
              className: 'dsd-row-action',
              'data-dsd': sessionId,
              'data-title': props.displayTitle || sessionId,
              'aria-label': label,
              title: label,
              onClick(event) {
                event.preventDefault()
                event.stopPropagation()
                requestDelete(sessionId, props.displayTitle)
              },
            },
            h(TrashIcon, { size: 14 }),
          )
        }

        function DeleteSessionDialog() {
          const request = React.useSyncExternalStore(
            dialogStore.subscribe,
            dialogStore.getSnapshot,
            dialogStore.getSnapshot,
          )
          const [busy, setBusy] = React.useState(false)
          const [error, setError] = React.useState(null)
          const dialogRef = React.useRef(null)
          const cancelRef = React.useRef(null)
          const busyRef = React.useRef(false)
          busyRef.current = busy

          React.useEffect(() => {
            setBusy(false)
            busyRef.current = false
            setError(null)
          }, [request])

          React.useEffect(() => {
            if (request === null) return undefined
            const previous = typeof document !== 'undefined' ? document.activeElement : null
            const cancelButton = cancelRef.current
            if (cancelButton && typeof cancelButton.focus === 'function') cancelButton.focus()
            const onKeyDown = (event) => {
              const dialog = dialogRef.current
              if (dialog === null) return
              if (event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                if (!busyRef.current) {
                  setError(null)
                  dialogStore.set(null)
                }
                return
              }
              if (event.key !== 'Tab') return
              const focusable = [
                ...dialog.querySelectorAll(
                  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
                ),
              ]
              if (focusable.length === 0) {
                event.preventDefault()
                return
              }
              const first = focusable[0]
              const last = focusable[focusable.length - 1]
              const active = document.activeElement
              if (event.shiftKey) {
                if (active === first || !dialog.contains(active)) {
                  event.preventDefault()
                  last.focus()
                }
              } else if (active === last) {
                event.preventDefault()
                first.focus()
              }
            }
            document.addEventListener('keydown', onKeyDown, true)
            return () => {
              document.removeEventListener('keydown', onKeyDown, true)
              if (previous && typeof previous.focus === 'function' && previous.isConnected) {
                try {
                  previous.focus()
                } catch {
                  /* previous control is gone */
                }
              }
            }
          }, [request])

          if (request === null) return null

          const title = request.displayTitle
          const close = () => {
            if (busyRef.current) return
            setError(null)
            dialogStore.set(null)
          }

          const confirm = async () => {
            if (busyRef.current) return
            const current = request
            busyRef.current = true
            setBusy(true)
            setError(null)
            try {
              const result = await send({ sessionId: current.sessionId, title: current.displayTitle })
              const warned = Boolean(result?.warnings?.length)
              let refreshFailed = false
              try {
                await ctx.sessions.refresh()
              } catch (refreshError) {
                console.warn('[dsh-session-delete] session list refresh failed, retrying:', refreshError)
                try {
                  await ctx.sessions.refresh()
                } catch (retryError) {
                  refreshFailed = true
                  console.warn('[dsh-session-delete] session list refresh retry failed:', retryError)
                }
              }
              if (current.wasMain) {
                try {
                  ctx.uiWorkspace.startSession(current.workspaceId)
                } catch (navigationError) {
                  console.warn('[dsh-session-delete] navigating away failed:', navigationError)
                }
              }
              busyRef.current = false
              setBusy(false)
              dialogStore.set(null)
              setError(null)
              const message = warned
                ? 'toast.warning'
                : result?.alreadyGone
                  ? 'toast.gone'
                  : refreshFailed
                    ? 'toast.refreshWarning'
                    : 'toast.deleted'
              try {
                ctx.contextMenus.notify(t(message), !refreshFailed && !warned)
              } catch {
                /* notice is optional */
              }
            } catch (deleteError) {
              console.warn('[dsh-session-delete] delete failed:', deleteError)
              try {
                await ctx.sessions.refresh()
              } catch {
                /* keep the error visible */
              }
              busyRef.current = false
              setBusy(false)
              setError(errorText(deleteError))
            }
          }

          const bodyContent =
            error !== null || busy
              ? h(
                  'div',
                  { className: 'dsd-modal-body' },
                  busy
                    ? h('div', { className: 'dsd-modal-status', role: 'status' }, t('dialog.deleting'))
                    : null,
                  error !== null ? h('div', { className: 'dsd-modal-error', role: 'alert' }, error) : null,
                )
              : null

          return ReactDOM.createPortal(
            h(
              'div',
              { className: 'dsd-modal-root', role: 'presentation' },
              h('div', {
                className: 'dsd-modal-mask',
                'aria-hidden': 'true',
                onClick: () => {
                  if (!busyRef.current) close()
                },
              }),
              h(
                'div',
                {
                  ref: dialogRef,
                  tabIndex: -1,
                  className: 'dsd-modal-dialog',
                  role: 'dialog',
                  'aria-modal': 'true',
                  'aria-label': t('dialog.title'),
                },
                h(
                  'div',
                  { className: 'dsd-modal-content' },
                  h(
                    'div',
                    { className: 'dsd-modal-header' },
                    h('h2', { className: 'dsd-modal-title' }, t('dialog.title')),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'dsd-modal-close',
                        'aria-label': t('dialog.close'),
                        disabled: busy,
                        onClick: close,
                      },
                      h(CloseIcon, { size: 14 }),
                    ),
                  ),
                  h('p', { className: 'dsd-modal-desc' }, t('dialog.desc', { title })),
                  h('p', { className: 'dsd-modal-hint' }, t('dialog.hint')),
                  bodyContent,
                ),
                h(
                  'div',
                  { className: 'dsd-modal-footer' },
                  h(
                    'button',
                    {
                      ref: cancelRef,
                      type: 'button',
                      className: 'dsd-btn',
                      disabled: busy,
                      onClick: close,
                    },
                    t('dialog.cancel'),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'dsd-btn dsd-btn-danger',
                      disabled: busy,
                      onClick: confirm,
                    },
                    busy ? t('dialog.deleting') : t('dialog.confirm'),
                  ),
                ),
              ),
            ),
            document.body,
          )
        }

        ctx.slots.inject('plugins.detail.actions', () =>
          ctx.slots.register(
            {
              name: 'plugins.detail.actions',
              id: 'dsh-session-delete.update',
              order: 100,
              label: '检查更新',
            },
            ({ subject }) => {
              if (subject?.kind !== 'bundle' || subject.pkg?.name !== NS) return null
              return h(
                'button',
                {
                  type: 'button',
                  onClick: () => whale?.checkUpdate(),
                  style: {
                    height: 32,
                    padding: '0 12px',
                    border: '1px solid #94bcee',
                    borderRadius: 7,
                    color: '#174e9a',
                    background: '#edf5ff',
                    fontSize: 14,
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                  },
                },
                '检查更新',
              )
            },
          ),
        )

        ctx.slots.inject('contextMenu.icon', () =>
          ctx.slots.register({ name: 'contextMenu.icon', key: 'dsh-session-delete.trash' }, (props) =>
            h(TrashIcon, { size: props && typeof props.size === 'number' ? props.size : 16 }),
          ),
        )

        ctx.slots.inject('sidebar.workspaces.session.row.action', () =>
          ctx.slots.register(
            {
              name: 'sidebar.workspaces.session.row.action',
              id: 'dsh-session-delete.delete',
              order: 300,
              label: () => t('action.delete'),
              locale: NS,
            },
            DeleteRowButton,
          ),
        )

        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register(
            {
              name: 'shell.overlay',
              id: 'dsh-session-delete.dialog',
            },
            DeleteSessionDialog,
          ),
        )

        ctx.effect(
          () =>
            ctx.contextMenus.register({
              id: 'dsh-session-delete.delete',
              target: 'session',
              order: 700,
              observe: () => [ctx.locale, ctx.sessions.list],
              resolve: (target) => {
                const summary = ctx.sessions.list.getSnapshot().byId[target.sessionId]
                if (summary && summary.origin === 'subagent') return []
                return [
                  {
                    id: 'delete',
                    label: t('menu.delete'),
                    icon: { key: 'dsh-session-delete.trash' },
                    danger: true,
                    afterContent: true,
                    separatorBefore: true,
                    run: () => {
                      requestDelete(target.sessionId, target.displayTitle)
                    },
                  },
                ]
              },
            }),
          'dsh-session-delete: Session context menu',
        )
      },
    }
  },
})
