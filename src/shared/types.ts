export interface CustomFunctionParam {
  name: string;
  type: string;
}

export interface CustomFunction {
  name: string;
  description?: string;
  parameters: CustomFunctionParam[];
  body: string;
}

export type CustomFunctionMap = Record<string, CustomFunction>;
