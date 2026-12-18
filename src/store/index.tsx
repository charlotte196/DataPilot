import { combineReducers, configureStore } from '@reduxjs/toolkit'
import storage from 'redux-persist/es/storage'
import authSlice from './slice/authSlice.tsx'
import appSlice from './slice/appSlice.tsx'
import { persistStore, persistReducer, FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER } from 'redux-persist'


// 合并reducer
const rootReducer = combineReducers({
    auth: authSlice,
    apps: appSlice
})

// 持久化基础配置
const persistConfig = {
    key: 'auths',
    storage
}

// 包装持久化reducer
const persistReducers = persistReducer(persistConfig, rootReducer);

// 创建Redux仓库
const store = configureStore({
    reducer: persistReducers,
    middleware: getDefaultMiddleware => getDefaultMiddleware({
        serializableCheck: {
            ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER]
        }
    })
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

// 导出持久化控制器与store
export const persistor = persistStore(store);
export default store;