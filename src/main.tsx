import './config/amap.ts'
// import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import router from './router/index.jsx'
import { Provider } from 'react-redux'
import store, { persistor } from './store/index.js'
import { PersistGate } from 'redux-persist/integration/react'
import { ConfigProvider, theme } from 'antd';
import { useSelector } from 'react-redux'
import type { RootState } from './store/index.js'

function ThemeApp() {
  const { themeColor } = useSelector((state: RootState) => state.apps);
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
    <PersistGate persistor={persistor} loading={<div>loading...</div>}>
      <ThemeApp></ThemeApp> 
      {/* <RouterProvider router={router}></RouterProvider> */}
    </PersistGate>
  </Provider>
  // </StrictMode>
)