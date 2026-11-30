export type ComfyApp = {
  registerExtension(extension: ComfyExtension): void;
};

export type ComfyExtension = {
  name: string;
  setup?: () => void | Promise<void>;
  beforeRegisterNodeDef?: (nodeType: ComfyNodeType, nodeData: ComfyNodeData, app: ComfyApp) => void | Promise<void>;
  nodeCreated?: (node: ComfyNode) => void | Promise<void>;
  getCustomWidgets?: () => Record<string, ComfyWidgetConstructor>;
};

export type ComfyWidgetConstructor = (
  node: ComfyDomNode,
  name: string,
) => { widget: ComfyWidget; minWidth?: number; minHeight?: number };

export type ComfyNode = {
  id: number | string;
  comfyClass?: string;
  type?: string;
  widgets?: ComfyWidget[];
  inputs?: ComfyInputSlot[];
  addWidget(type: "button", name: string, value: unknown, callback: () => void): ComfyWidget;
  removeInput?: (index: number) => void;
  size?: [number, number];
  computeSize?: () => [number, number];
  findResizeDirection?: (x: number, y: number) => "NE" | "SE" | "SW" | "NW" | undefined;
  setSize?: (size: [number, number]) => void;
  setDirtyCanvas?: (dirty: boolean, foreground: boolean) => void;
  properties?: Record<string, unknown>;
  onAdded?: (this: ComfyNode, ...args: unknown[]) => void;
  onConfigure?: (this: ComfyNode, ...args: unknown[]) => void;
  onRemoved?: (this: ComfyNode) => void;
};

export type ComfyDomNode = ComfyNode & {
  addDOMWidget(name: string, type: string, element: HTMLElement, options: ComfyDomWidgetOptions): ComfyWidget;
};

export type ComfyDomWidgetOptions = {
  getValue: () => unknown;
  setValue: (value: unknown) => void;
  getMinHeight: () => number;
  getMaxHeight: () => number;
  afterResize: () => void;
  margin: number;
  socketless: boolean;
};

export type ComfyInputSlot = {
  name: string;
};

export type ComfyNodeType = {
  prototype: ComfyNodePrototype;
};

export type ComfyMenuOption = {
  content: string;
  callback: () => void;
};

export type ComfyNodePrototype = {
  onNodeCreated?: (this: ComfyNode) => void;
  getExtraMenuOptions?: (this: ComfyNode, graphCanvas: unknown, options: ComfyMenuOption[]) => void;
};

export type ComfyNodeData = {
  name: string;
};

export type ComfyWidget = {
  name: string;
  type?: string;
  hidden?: boolean;
  value?: unknown;
  options?: {
    values?: string[];
  };
  callback?: (value: unknown) => void;
  computeSize?: (width?: number) => [number, number];
  /** Runs before every prompt of a batch is built. */
  beforeQueued?: () => void;
  /** Supplies the prompt value; only called for nodes that are part of the prompt. */
  serializeValue?: () => unknown;
  /** Runs after the server accepted the prompt. */
  afterQueued?: () => void;
};

export type ComfyAppModule = {
  app: ComfyApp;
};
