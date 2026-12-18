interface ImportMetaEnv {
  readonly VITE_AMAP_KEY: string;
  readonly VITE_AMAP_SAFE: string;
}

interface Window {
  _AMapSecurityConfig?: {
    securityJsCode: string // 必填，从控制台获取
  };
}