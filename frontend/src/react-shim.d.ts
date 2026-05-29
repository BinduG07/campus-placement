declare module "react" {
  export type ReactNode = any;
  export type ReactElement = any;
  export type FormEvent<T = Element> = {
    preventDefault: () => void;
    currentTarget: T;
    target: T;
  };

  export interface ChangeEvent<T = Element> {
    target: T;
    currentTarget: T;
  }

  export interface HTMLAttributes<T> {
    [key: string]: any;
  }

  export const StrictMode: any;

  export function useEffect(
    effect: () => void | (() => void | undefined) | Promise<void>,
    deps?: readonly unknown[],
  ): void;

  export function useState<S>(
    initialState: S | (() => S),
  ): [S, (value: S | ((previousState: S) => S)) => void];

  const React: {
    StrictMode: any;
  };

  export default React;
}

declare module "react/jsx-runtime" {
  export const Fragment: any;
  export function jsx(type: any, props: any, key?: any): any;
  export function jsxs(type: any, props: any, key?: any): any;
}

declare module "react-dom/client" {
  export function createRoot(container: Element | DocumentFragment): {
    render(children: any): void;
  };
}

declare namespace JSX {
  interface IntrinsicElements {
    [elementName: string]: any;
  }
}

declare const process: {
  env: Record<string, string | undefined>;
};
