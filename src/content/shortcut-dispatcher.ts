export type ShortcutCommand = 'execute-prompt' | 'use-input-text';

export class ShortcutDispatcher {
  private lastCommand?: ShortcutCommand;
  private lastRunAt = 0;

  dispatch(command: ShortcutCommand, run: () => void): void {
    const now = Date.now();
    if (command === this.lastCommand && now - this.lastRunAt < 100) return;
    this.lastCommand = command;
    this.lastRunAt = now;
    run();
  }
}
