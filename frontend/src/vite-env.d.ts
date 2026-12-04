/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly BACKEND_URL?: string;
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
