import { useEffect, useRef } from 'react';
import '../../shared/cloud-sync-ui.js';
import type { SyncConfig, SyncPanel, SyncTone } from '../../shared/cloud-sync-ui.js';

export function SyncSettings({ getConfig, onSave, onDisconnect, busy, status, tone }: {
  getConfig(): SyncConfig;
  onSave(config: SyncConfig): Promise<void>;
  onDisconnect(): void;
  busy: boolean;
  status: string;
  tone: SyncTone;
}) {
  const host = useRef<HTMLDivElement>(null);
  const panel = useRef<SyncPanel | null>(null);
  const actions = useRef({ onSave, onDisconnect });
  actions.current = { onSave, onDisconnect };

  useEffect(() => {
    panel.current = CloudSyncUI.mount(host.current!, {
      getConfig,
      onSave: config => actions.current.onSave(config),
      onDisconnect: () => actions.current.onDisconnect()
    });
    return () => { panel.current?.destroy(); panel.current = null; };
  }, [getConfig]);
  useEffect(() => { panel.current?.setBusy(busy); }, [busy]);
  useEffect(() => { panel.current?.setStatus(status, tone); }, [status, tone]);
  return <div ref={host}/>;
}
