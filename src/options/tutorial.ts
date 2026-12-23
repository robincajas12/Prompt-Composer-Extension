import { driver, DriveStep } from 'driver.js';
import { Messages, getMessage } from '../shared/i18n';
import { getElement } from '../shared/dom';

export class Tutorial {
  constructor(private messages: Messages) {
    getElement<HTMLButtonElement>('startTourBtn')
      .addEventListener('click', () => this.start());
  }

  start(): void {
    const tour = driver({
      showProgress: true,
      animate: true,
      overlayOpacity: 0.68,
      stagePadding: 8,
      nextBtnText: getMessage(this.messages, 'tourNext'),
      prevBtnText: getMessage(this.messages, 'tourPrevious'),
      doneBtnText: getMessage(this.messages, 'tourDone'),
      closeBtnLabel: getMessage(this.messages, 'tourClose'),
      onDestroyStarted: (_element, _step, { driver }) => {
        driver.destroy();
      },
      steps: this.getSteps(),
    });
    tour.drive();
  }

  private getSteps(): DriveStep[] {
    return [
      this.step(undefined, 'tourWelcomeTitle', 'tourWelcomeDescription'),
      this.step('#tutorialPractice', 'tourPracticeTitle', 'tourPracticeDescription'),
      this.step('#language', 'tourLanguageTitle', 'tourLanguageDescription'),
      this.step('#addFunctionBtn', 'tourCreateTitle', 'tourCreateDescription'),
      this.step('#functionSearch', 'tourSearchTitle', 'tourSearchDescription'),
      this.step('#functionsList', 'tourLibraryTitle', 'tourLibraryDescription'),
      this.step('#exportFunctionsBtn', 'tourTransferTitle', 'tourTransferDescription'),
    ];
  }

  private step(element: string | undefined, titleKey: string, descriptionKey: string): DriveStep {
    return {
      element,
      popover: {
        title: getMessage(this.messages, titleKey),
        description: getMessage(this.messages, descriptionKey),
        side: 'bottom',
        align: 'start',
      },
    };
  }
}
