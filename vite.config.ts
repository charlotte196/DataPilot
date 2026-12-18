import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode,process.cwd(),'')
  return {
    plugins: [react(),
    {
      name: 'inject-amap-security',
      transformIndexHtml(html) {
        return html.replace(
          '<!-- AMAP_SECURITY -->',
          `<script>window._AMapSecurityConfig={securityJsCode:'${env.VITE_AMAP_SAFE ?? ''}'};</script>`,
        );
      },
    },
    ],
    //配置代理
    server: {
      port: 5173,
      //前端请求
      proxy: {
        "/api": {
          target: 'http://182.92.74.1:8080',
          changeOrigin: true
        }
      }
    },
    resolve: {
      alias: {
        //将路径片段拼成绝对路径
        '@': path.resolve(__dirname, 'src')
      }
    }
  }
})
