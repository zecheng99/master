export type SyncConfig = { url: string; key: string };
export type SyncTone = 'idle' | 'working' | 'success' | 'error' | 'offline' | 'partial';
export type SyncPanel = {
  element: HTMLElement;
  open(): void;
  close(): void;
  setStatus(text: string, tone?: SyncTone): void;
  setBusy(value: boolean): void;
  refresh(): void;
  destroy(): void;
};
export type SyncPanelOptions = {
  dialog?: boolean;
  id?: string;
  ids?: Record<string, string>;
  hint?: string;
  getConfig(): SyncConfig;
  onSave(config: SyncConfig): Promise<boolean | void> | boolean | void;
  onClose?(): void;
  onDisconnect?(): Promise<boolean | void> | boolean | void;
  backup?: { format: string; accept: string; description: string; export(): void; import(event: Event): void };
};
declare global {
  var CloudSyncUI: {
    mount(host: HTMLElement, options: SyncPanelOptions): SyncPanel;
    validate(config: SyncConfig): SyncConfig;
    cloudIcon: string;
    cloudIconCredit: { url: string; text: string };
  };
}
