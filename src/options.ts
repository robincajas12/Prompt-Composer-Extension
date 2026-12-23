import { getMessages, localizePage } from './shared/i18n';
import { getElement } from './shared/dom';
import { Toast } from './options/toast';
import { FunctionEditor } from './options/function-editor';
import { FunctionList } from './options/function-list';
import { OptionsController } from './options/controller';
import { LibraryTransfer } from './options/library-transfer';
import { Tutorial } from './options/tutorial';
import { TutorialPractice } from './options/practice';

document.addEventListener('DOMContentLoaded', async () => {
  const messages = await getMessages();
  localizePage(messages);
  const toast = new Toast(getElement<HTMLElement>('toast'));
  const editor = new FunctionEditor(messages, toast);
  const list = new FunctionList(messages);
  const controller = new OptionsController(messages, editor, list, toast);
  new LibraryTransfer(toast, messages);
  new Tutorial(messages);
  new TutorialPractice();
  await controller.init();
});
