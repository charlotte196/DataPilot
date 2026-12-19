import './config/amap.ts'
// import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import router from './router/index.jsx'
import { Provider } from 'react-redux'
import store, { persistor } from './store/index.js'
import { PersistGate } from 'redux-persist/integration/react'
import { ConfigProvider, theme, Skeleton } from 'antd';
import { useEffect } from 'react'
import { useSelector } from 'react-redux'
import type { RootState } from './store/index.js'

function ThemeApp() {
  const { themeColor } = useSelector((state: RootState) => state.apps);
  const isDark = themeColor === 'dark'
  // 浏览器自绘的控件（原生滚动条、输入框、下拉列表）只认 color-scheme，不认 antd 主题
  useEffect(() => {
    const root = document.documentElement
    root.style.colorScheme = isDark ? 'dark' : 'light'
    root.style.setProperty('--scrollbar-thumb', isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.18)')
    root.style.setProperty('--scrollbar-thumb-hover', isDark ? 'rgba(255, 255, 255, 0.36)' : 'rgba(0, 0, 0, 0.32)')
  }, [isDark])
  return (
    <ConfigProvider
      theme={{
        algorithm: themeColor === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm
      }}
    >
      <RouterProvider router={router}></RouterProvider>
    </ConfigProvider>
  )
}

createRoot(document.getElementById('root')!).render(
  // <StrictMode>
  <Provider store={store}>
    <PersistGate persistor={persistor} loading={<div style={{ padding: 24 }}><Skeleton active paragraph={{ rows: 8 }} /></div>}>
      <ThemeApp></ThemeApp> 
      {/* <RouterProvider router={router}></RouterProvider> */}
    </PersistGate>
  </Provider>
  // </StrictMode>
)