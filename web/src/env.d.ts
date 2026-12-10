/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_API_BASE?: string;
  readonly VITE_TEST?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
declare module "*.jpg" {
  const url: string;
  export default url;
}
