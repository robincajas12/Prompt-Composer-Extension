import { CustomFunctionMap } from '../shared/types';
import { getCustomFunctions, saveCustomFunctions } from '../shared/storage';
import { Toast } from './toast';
import { Messages, getMessage } from '../shared/i18n';

export class LibraryTransfer {
  readonly exportButton = document.getElementById('exportFunctionsBtn') as HTMLButtonElement;
  readonly importButton = document.getElementById('importFunctionsBtn') as HTMLButtonElement;
  readonly fileInput = document.getElementById('importFunctionsInput') as HTMLInputElement;

  constructor(private toast: Toast, private messages: Messages) {
    this.exportButton.addEventListener('click', () => void this.exportLibrary());
    this.importButton.addEventListener('click', () => this.fileInput.click());
    this.fileInput.addEventListener('change', () => void this.importLibrary());
  }

  private async exportLibrary(): Promise<void> {
    const functions = await getCustomFunctions();
    const blob = new Blob([JSON.stringify({ version: 1, functions }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'prompt-composer-library.json';
    link.click();
    URL.revokeObjectURL(url);
  }

  private async importLibrary(): Promise<void> {
    const file = this.fileInput.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as { functions?: CustomFunctionMap };
      if (!parsed.functions || typeof parsed.functions !== 'object') throw new Error('Invalid library');
      this.validateLibrary(parsed.functions);
      await saveCustomFunctions(parsed.functions);
      this.toast.show(getMessage(this.messages, 'libraryImported'));
      location.reload();
    } catch {
      this.toast.show(getMessage(this.messages, 'libraryImportFailed'));
    } finally {
      this.fileInput.value = '';
    }
  }

  private validateLibrary(functions: CustomFunctionMap): void {
    for (const [key, func] of Object.entries(functions)) {
      if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(key) ||
          !func ||
          func.name !== key ||
          typeof func.body !== 'string' ||
          !Array.isArray(func.parameters)) {
        throw new Error('Invalid function');
      }
      if (func.parameters.some((param) =>
        typeof param.name !== 'string' ||
        !/^[A-Za-z][A-Za-z0-9_]*$/.test(param.name) ||
        typeof param.type !== 'string')) {
        throw new Error('Invalid parameters');
      }
    }
  }
}
