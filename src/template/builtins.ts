import * as composer from '../composer';
import { TemplateFunction } from './types';

export const builtInFunctions: Record<string, TemplateFunction> = {
  asSummarization: composer.asSummarization,
  asTranslation: composer.asTranslation,
  asCorrection: composer.asCorrection,
  generateList: composer.generateList,
  rephrase: composer.rephrase,
  getDate: composer.getDate,
  getTime: composer.getTime,
  withConstraint: composer.withConstraint,
  withOutputFormat: composer.withOutputFormat,
  withRole: composer.withRole,
  withTask: composer.withTask,
  withTopic: composer.withTopic,
  withTone: composer.withTone,
  withLength: composer.withLength,
};
