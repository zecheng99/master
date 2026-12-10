/* Shared presentation only. Each app owns its credentials, data and sync protocol. */
(function (root) {
  const cloud = '<span class="cs-cloud-icon" aria-hidden="true"></span>';
  const cloudIconCredit = { url: 'https://www.flaticon.com/free-icon/cloud_17981948', text: 'Cloud icon by meaicon · Flaticon' };
  // Alpha mask from Flaticon 17981948, resized for offline use.
  const cloudMask = 'iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAQAAABIkb+zAAAEcElEQVR42u2aTWgcZRjHf+/7bmpTSTyIa2tDVVJLS8XUVCwEW0RQRPDj4ElFUITaUy96EQ8KitpLweJFsOBBoXdBkAoqKlGwYIKS2FZapGlYWoo0tmFn5n08zMzuZr9mN5ndmYH3/152d3Z2//95nnm+3gEHBwcHBwcHBwcHBweHbKBS+hWFin5NAEGQYgjQaCy2zRED2MHLUBs4UxNEr7cwwTZuZ5SAFSpcYimibpC28jIXYCLyD/EEh9jLNkzD0f+4yK98w7dUAA2DFdG/2wCMcZhfIm8XhAAfDx8fW/vsCp9xoOZQOYEBFIc5F5H08AkaSAuCJcDDj96dYm/kcjlACXiAHxAEn2AN7dZlI3vc4C109nZQGOAVVhC8RPL1FVriNNuzlaAoAe82UOp9WTyEC0xlKaEEfIjgNfl7r8tDuMJ0gwSFxmDQURocOP03EarrpB/bbZlJoESphbLBrEeG6jnqP8nX+Ov7kxp8SvzODDcAuJO7GEO4ToXLtcQ3gOyt0dzBMraPG7ebI33CJO8wy7+1T68zz6c8zebB5AwDfB79+cZXgLDa8K7xoixylM1pSzDAw7WIntby1iS/MPGFUuZ5LF0JBvhqHaGze1jtZJ3Qym+kJ0ED96d89ZNcLED4IIp8qYTPY6n5f6/2qaZlBYWixEJ06w1Tgofw6MYlaGAKO0QHaoxVi4yik/KOTjx6AFXrvIbZc/js4jVskg2Sa/R9mbVNwlFuIehug+4CLLAztdlF/wImOYh059hdgKAoZyQgnGk81bbwawqTnRKYxgNuzbADUezHxwdKHYY3HW6RcKZjge0cYRzJxAYKuA0PoYKH9BpS4+b7IMf5jWsZhNDWtcj7TPZWqYZfeIYfc0A7Tmk2Krk/YjxJggHKnKqdGuTi+teLvAUe6XbfGmAf5xH8VGvPNMuLKi91kmCA/VwdcuHWb1dtEV5s50gaxQRLuaYfF9seM80ZTGHQfJd7+vFs42/G15Z5Bni9EPTjwcCx2I3ifZVxFij3VNxlD0FYZTf/oLE62oR4ga1JZVOOtsUsW3g1vNwaCICXh7WnlVql+ny4yaLRCPcynZf5fY8CFHu4D0FrNDDNpqTGIWcIMDwI6PCq74ZCuVDIdme9odlKEVGuCxgppICRuoCbhRRwsy5gqZACLsURFf4oSA5eO4z4E5BQwBlWIilFiUGaFc6EAiyaZX4e9DMNqQ9cfmI5roU0cLJQaQwUJ0PmcTU6why7ClLOWRR/MUW1nn4N8Fyh+oFnm9tKA3yJUM09/SrCF61dsUIzxlzureAhzDHWbt9AAzs4m2srVBHOsqNT1jLABLPRw0v5a+YDhFkmuk3nDDDKiVxN5sI95JDHCUab6asWR7LAId7m8YakIZlF+3qfeJr3+L7GsOtJocIZjjPf8FBAVmuVeT5mJvIQ1W4G386VwmdGFPdwN2U2ZZKnhSoVLnIh4qL722w06eyUp4JS59tWJfqgyrRKkmE+xuzg4ODg4ODg4ODg4ODQD/4HxS65SYNxmNQAAAAASUVORK5CYII=';
  const styles = `
.cs-ui, .cs-ui * { box-sizing: border-box; }
.cs-ui {
  --cs-accent: #3d52d5; --cs-sep: #e2e2e8; --cs-bg: #f5f5f7; --cs-muted: #6e6e73;
  font: 14px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  color: #1d1d1f; text-align: left;
}
.cs-ui [hidden], .cs-ui[hidden] { display: none !important; }
.cs-ui button, .cs-ui input { font: inherit; }
.cs-ui button, .cs-ui summary { cursor: pointer; -webkit-tap-highlight-color: transparent; }
.cs-ui button:disabled { opacity: .5; cursor: default; }
.cs-ui button:active { opacity: .75; }
.cs-ui :is(button, summary, input):focus-visible { outline: 2px solid var(--cs-accent); outline-offset: 2px; }
.cs-ui .cs-dialog {
  position: fixed; inset: 0; margin: auto; width: min(360px, calc(100% - 32px));
  max-height: calc(100dvh - 32px); overflow: auto; overscroll-behavior: contain;
  padding: 22px; border: 1px solid var(--cs-sep); border-radius: 16px;
  color: inherit; background: #fff; box-shadow: 0 8px 24px rgba(29,29,31,.12);
}
.cs-dialog::backdrop { background: rgba(29,29,31,.34); }
.cs-head { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.cs-head .cs-title { flex: 1; margin: 0; color: #1d1d1f; font-size: 20px; font-weight: 700; }
.cs-icon, .cs-ui .cs-close { display: grid; place-items: center; min-width: 44px; height: 44px; }
.cs-icon { border-radius: 12px; background: #eef0ff; color: var(--cs-accent); }
.cs-cloud-icon {
  --cs-cloud-mask: url("data:image/png;base64,${cloudMask}");
  display: inline-block; flex: 0 0 auto; width: 16px; height: 16px;
  background-color: var(--cs-accent, #3d52d5);
  -webkit-mask: var(--cs-cloud-mask) center / contain no-repeat;
  mask: var(--cs-cloud-mask) center / contain no-repeat;
}
.cs-icon .cs-cloud-icon { width: 24px; height: 24px; }
.cs-ui .cs-icon-credit { display: block; margin-top: 10px; text-align: center; font-size: 11px; color: var(--cs-muted); }
.cs-ui .cs-close { border: 0; border-radius: 50%; background: var(--cs-bg); color: var(--cs-muted); font-size: 24px; line-height: 1; }
.cs-form label { display: block; font-size: 13px; font-weight: 600; }
.cs-form input {
  display: block; width: 100%; min-width: 0; min-height: 46px; margin-top: 7px; padding: 10px 12px;
  border: 1px solid var(--cs-sep); border-radius: 10px; background: var(--cs-bg); color: #1d1d1f; font-size: 16px;
}
.cs-ui .cs-hint, .cs-ui .cs-note { margin: 8px 0 0; color: var(--cs-muted); font-size: 12px; line-height: 1.5; }
.cs-ui .cs-status {
  display: flex; align-items: baseline; gap: 8px; margin: 14px 0;
  padding: 9px 11px; border-radius: 9px; background: var(--cs-bg);
  color: var(--cs-muted); font-size: 13px; overflow-wrap: anywhere;
}
.cs-ui .cs-status::before { content: ''; flex: 0 0 6px; height: 6px; border-radius: 50%; background: currentColor; transform: translateY(-1px); }
.cs-ui .cs-status[data-tone=working] { color: var(--cs-accent); background: #eef0ff; }
.cs-ui .cs-status[data-tone=success] { color: #1a704a; background: #eaf5ef; }
.cs-ui .cs-status[data-tone=error] { color: #a42632; background: #fbeced; }
.cs-ui .cs-primary, .cs-ui .cs-secondary {
  display: flex; align-items: center; justify-content: center; gap: 7px; min-height: 44px;
  border-radius: 10px; padding: 9px 12px; font-size: 14px; font-weight: 600;
}
.cs-ui .cs-primary { width: 100%; min-height: 46px; border: 0; color: #fff; background: var(--cs-accent); font-size: 15px; }
.cs-ui .cs-secondary { border: 1px solid var(--cs-sep); color: #1d1d1f; background: #fff; cursor: pointer; }
.cs-ui .cs-text { border: 0; background: none; min-height: 44px; padding: 6px 0; font-size: 13px; color: var(--cs-accent); }
.cs-tools, .cs-backup-actions { display: flex; gap: 12px; flex-wrap: wrap; }
.cs-ui details { margin-top: 4px; }
.cs-ui summary { color: var(--cs-muted); padding: 10px 0; font-size: 13px; }
.cs-ui .cs-advanced > label { margin: 0 0 8px; }
.cs-ui .cs-backups { margin-top: 14px; border-top: 1px solid var(--cs-sep); }
.cs-ui .cs-backup p { color: var(--cs-muted); font-size: 12px; line-height: 1.5; margin: 0 0 8px; }
.cs-backup-actions > * { flex: 1; min-width: max-content; }
.cs-ui .cs-disconnect { width: 100%; margin-top: 4px; color: var(--cs-muted); }
.cs-trigger {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 8px 12px; min-height: 38px;
  color: #3d52d5; background: #fff; border: 1px solid #e2e2e8; border-radius: 10px;
  font: 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; white-space: nowrap; cursor: pointer;
}
`;

  function installStyles() {
    if (document.getElementById('cloud-sync-ui-style')) return;
    const style = document.createElement('style');
    style.id = 'cloud-sync-ui-style';
    style.textContent = styles;
    document.head.appendChild(style);
  }

  function validate(config) {
    let url;
    try { url = new URL(config.url.trim()); } catch { throw new Error('请填写有效的 HTTPS 同步服务地址'); }
    if (url.username || url.password || url.search || url.hash || url.pathname !== '/' ||
        (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))) {
      throw new Error('请填写有效的 HTTPS 同步服务地址');
    }
    const key = config.key.trim();
    if (key.length < 24 || !/^[\x21-\x7e]+$/.test(key)) throw new Error('同步密钥须为至少 24 位的英文、数字或符号');
    return { url: url.origin, key };
  }

  function mount(host, options) {
    installStyles();
    const ids = { url: 'cloud-sync-url', key: 'cloud-sync-key', reveal: 'cloud-sync-reveal', status: 'cloud-sync-status',
      save: 'cloud-sync-save', close: 'cloud-sync-close', disconnect: 'cloud-sync-disconnect', ...options.ids };
    const wrapper = document.createElement('div');
    wrapper.className = 'cs-ui';
    if (options.id) wrapper.id = options.id;
    const panel = document.createElement(options.dialog ? 'dialog' : 'div');
    panel.className = options.dialog ? 'cs-dialog' : 'cs-embedded';
    wrapper.appendChild(panel);
    if (options.dialog) {
      wrapper.hidden = true;
      panel.setAttribute('aria-labelledby', ids.key + '-title');
      panel.innerHTML = `<div class="cs-head"><span class="cs-icon">${cloud}</span><h2 class="cs-title">云同步</h2><button class="cs-close" type="button" aria-label="关闭">×</button></div>`;
      panel.querySelector('h2').id = ids.key + '-title';
    }
    const form = document.createElement('form');
    form.className = 'cs-form';
    form.noValidate = true;
    form.innerHTML = `
      <label>同步密钥<input type="password" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <p class="cs-hint">多台设备使用同一个同步密钥。</p>
      <p class="cs-status" role="status"></p>
      <button class="cs-primary" type="submit">保存并同步</button>
      <details class="cs-advanced"><summary>高级设置</summary>
        <label>同步服务地址<input type="url" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
        <div class="cs-tools"><button class="cs-text" type="button" data-action="reveal">显示密钥</button><button class="cs-text" type="button" data-action="copy">复制密钥</button></div>
        <p class="cs-note">持有密钥者可读写云端记录，请单独保管。</p>
      </details>`;
    panel.append(form);
    const url = form.querySelector('input[type=url]');
    const key = form.querySelector('input[type=password]');
    const hint = form.querySelector('.cs-hint');
    const advanced = form.querySelector('.cs-advanced');
    const reveal = form.querySelector('[data-action=reveal]');
    const copy = form.querySelector('[data-action=copy]');
    const submit = form.querySelector('[type=submit]');
    const status = form.querySelector('[role=status]');
    const closeButton = panel.querySelector('.cs-close');
    if (closeButton) closeButton.id = ids.close;
    url.id = ids.url; key.id = ids.key; reveal.id = ids.reveal; status.id = ids.status; submit.id = ids.save;
    hint.id = ids.key + '-hint';
    key.setAttribute('aria-describedby', hint.id);
    if (options.hint) hint.textContent += options.hint;

    let submission = null, busy = false, previous;
    const disconnect = options.onDisconnect ? document.createElement('button') : null;
    const controls = [...form.querySelectorAll('button,input')];
    if (disconnect) {
      disconnect.id = ids.disconnect;
      disconnect.type = 'button';
      disconnect.className = 'cs-text cs-disconnect';
      disconnect.textContent = '断开云同步';
      controls.push(disconnect);
    }

    function setBusy(value) {
      busy = value;
      controls.forEach(control => { control.disabled = value; });
      submit.textContent = value ? '正在同步…' : '保存并同步';
    }
    function close() {
      if (submission) { submission = null; setBusy(false); }
      if (options.dialog) {
        panel.close();
        wrapper.hidden = true;
        key.value = '';
        key.type = 'password';
        previous?.focus();
      }
      options.onClose?.();
    }
    function finish(success) {
      submission = null;
      setBusy(false);
      if (success) close();
    }
    function setStatus(text, tone = 'idle') {
      status.textContent = text || '';
      status.dataset.tone = tone;
      if (disconnect) disconnect.hidden = !options.getConfig().key;
      if (!submission) return;
      if (tone === 'success') finish(true);
      // Pending work may finish in a subsequent sync. An error leaves the form available for retry.
      else if (tone === 'error' || tone === 'offline' || tone === 'partial') finish(false);
    }
    function refresh() {
      const config = options.getConfig();
      url.value = config.url || '';
      key.value = config.key || '';
      key.type = 'password';
      reveal.textContent = '显示密钥';
      if (disconnect) disconnect.hidden = !config.key;
    }
    function open() {
      if (panel.open) return;
      refresh();
      advanced.open = false;
      const backups = panel.querySelector('.cs-backups');
      if (backups) backups.open = false;
      if (options.dialog) {
        previous = document.activeElement;
        wrapper.hidden = false;
        panel.showModal();
      }
    }

    reveal.onclick = () => {
      key.type = key.type === 'password' ? 'text' : 'password';
      reveal.textContent = key.type === 'password' ? '显示密钥' : '隐藏密钥';
    };
    copy.onclick = async () => {
      if (!key.value) { setStatus('请先填写同步密钥', 'error'); return; }
      try {
        await navigator.clipboard.writeText(key.value);
        setStatus('密钥已复制');
      } catch { setStatus('无法复制，请显示密钥后手动复制', 'error'); }
    };
    form.onsubmit = async event => {
      event.preventDefault();
      if (busy) return;
      let config;
      try { config = validate({ url: url.value, key: key.value }); }
      catch (error) { setStatus(error.message, 'error'); return; }
      const attempt = {};
      const previousStatus = { text: status.textContent, tone: status.dataset.tone };
      submission = attempt;
      setBusy(true);
      setStatus('正在同步…', 'working');
      try {
        const accepted = await options.onSave(config);
        if (accepted === false && submission === attempt) {
          finish(false);
          setStatus(previousStatus.text, previousStatus.tone);
        }
      } catch (error) {
        if (submission === attempt) setStatus(error.message || '同步失败，请重试', 'error');
      }
    };
    if (options.backup) {
      const backup = options.backup;
      const section = document.createElement('details');
      section.className = 'cs-backups';
      section.innerHTML = '<summary>备份与恢复</summary><div class="cs-backup"><p></p><div class="cs-backup-actions"><button class="cs-secondary" type="button"></button><button class="cs-secondary" type="button"></button><input type="file" hidden></div></div>';
      const [exportButton, importButton] = section.querySelectorAll('button');
      const input = section.querySelector('input');
      section.querySelector('p').textContent = backup.description;
      exportButton.textContent = '导出 ' + backup.format;
      exportButton.onclick = () => backup.export();
      importButton.textContent = '导入 ' + backup.format;
      importButton.onclick = () => input.click();
      input.accept = backup.accept;
      input.onchange = event => { backup.import(event); input.value = ''; };
      controls.push(exportButton, importButton);
      panel.append(section);
    }
    if (disconnect) {
      disconnect.onclick = async () => {
        if (busy) return;
        try {
          if (await options.onDisconnect() === false) return;
          refresh();
          setStatus('已断开，本机和云端数据均保留');
        } catch (error) { setStatus(error.message || '断开失败，请重试', 'error'); }
      };
      panel.append(disconnect);
    }
    if (options.dialog) {
      const credit = document.createElement('a');
      credit.className = 'cs-icon-credit';
      credit.href = cloudIconCredit.url;
      credit.textContent = cloudIconCredit.text;
      credit.target = '_blank';
      credit.rel = 'noopener noreferrer';
      panel.append(credit);
      closeButton.onclick = close;
      panel.oncancel = event => { event.preventDefault(); close(); };
    }
    host.append(wrapper);
    refresh();
    setStatus(options.getConfig().key ? '已配置同步密钥' : '未开启云同步');
    return {
      element: wrapper, open, close, setStatus, setBusy, refresh,
      destroy() {
        submission = null;
        if (panel.open) panel.close();
        key.value = ''; wrapper.remove();
      }
    };
  }

  root.CloudSyncUI = { mount, validate, cloudIcon: cloud, cloudIconCredit };
  if (typeof document !== 'undefined') {
    installStyles();
    document.querySelectorAll('.cs-trigger').forEach(button => { button.innerHTML = cloud + '云同步'; });
  }
})(globalThis);
