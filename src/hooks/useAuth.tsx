import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from '@/store'
import { Navigate, useLocation } from 'react-router-dom'
import { Skeleton } from 'antd'
import { logout } from '@/store/slice/authSlice'
import { isNearExpiry, isTokenExpired, refreshAccessToken } from '@/utils/request'


const whiteList = ['/login','/register']

export default function useAuth({ children }: { children: React.ReactNode }) {
    const token = useSelector((state:RootState) => state.auth.token)
    const location = useLocation()
    const dispatch = useDispatch<AppDispatch>()

  const inWhiteList = whiteList.includes(location.pathname)
  // token 已过期：不再尝试刷新，直接清登录态跳登录
  const expired = !!token && isTokenExpired(token)
  // 仅在“未过期但临近过期（60 秒内）”时做无感刷新
  const needRefresh = !!token && !inWhiteList && !expired && isNearExpiry(token)
  // 首帧就置为刷新中，避免刷新还没发起就先放行一帧
  const [refreshing, setRefreshing] = useState(needRefresh)
  // 记录已用哪个 token 发起过刷新，防止 token 更新后 effect 重跑造成循环刷新
  const refreshedTokenRef = useRef<string | null>(null)

  useEffect(() => {
    if (!needRefresh || !token) return
    if (refreshedTokenRef.current === token) return
    refreshedTokenRef.current = token
    setRefreshing(true)
    refreshAccessToken()
      .catch(() => {
        // 守卫里刷新也失败，才清登录态，token 变空后由守卫跳登录页
        dispatch(logout())
      })
      .finally(() => setRefreshing(false))
  }, [needRefresh, token, dispatch])

  // 已过期：直接登出，不再发起注定失败的刷新请求
  useEffect(() => {
    if (expired && !inWhiteList) {
      dispatch(logout())
    }
  }, [expired, inWhiteList, dispatch])

  // 白名单页面：只有【token有效且不临近过期】才跳首页；token为空/过期，直接渲染登录组件
  if (inWhiteList) {
    if (token && !isTokenExpired(token) && !isNearExpiry(token)) {
      return <Navigate to='/' replace></Navigate >
    }
    return <>{children}</>
  }

  // 没有 token，直接跳登录
  if (!token) {
    return <Navigate to='/login' replace></Navigate>
  }

  // token 已过期：不再尝试刷新，直接回登录页
  if (expired) {
    return <Navigate to='/login' replace></Navigate>
  }

  // 守卫层无感刷新：刷新期间挂起渲染；成功后 token 更新自然放行，失败时 token 被清空走上面的跳登录
  if (needRefresh || refreshing) {
    return (
      // 无感刷新期间用骨架屏占位，避免整屏蓝色转圈
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Skeleton active paragraph={{ rows: 6 }} style={{ maxWidth: 720, width: '100%' }} />
      </div>
    )
  }

  return <>{children}</>
}
