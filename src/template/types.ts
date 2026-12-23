export interface ParameterMetadata {
  name: string;
  type: string;
  optional?: boolean;
  defaultValue?: string;
  description?: string;
}

export interface FunctionMetadata {
  name: string;
  description: string;
  parameters: ParameterMetadata[];
}

export type TemplateFunction = (...args: any[]) => string;
