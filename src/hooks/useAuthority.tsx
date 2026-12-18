import { useCallback, useMemo } from "react";
import { useSelector } from "react-redux";
import type { RootState } from '@/store'


const ROLE_INFO: Record<string, string[]> = {
  super_admin: ['*'],
  admin: [
    'dataPilot:view', 'dataPilot:create', 'dataPilot:edit', 'dataPilot:delete',
    'dashboards:view', 'dashboards:create', 'dashboards:edit', 'dashboards:delete',
    'chart:view', 'chart:create', 'chart:edit', 'chart:delete',
    'map:view',
    'scene:view',
    'ai:chat',
    'user:view', 'user:create', 'user:edit', 'user:delete',
    'role:view', 'role:edit',
  ],
  analyst: [
    'dataPilot:view', 'dataPilot:create', 'dataPilot:edit', 'dataPilot:delete',
    'dashboards:view', 'dashboards:create', 'dashboards:edit', 'dashboards:delete',
    'chart:view', 'chart:create', 'chart:edit', 'chart:delete',
    'map:view',
    'scene:view',
    'ai:chat',
  ],
  user: [
    'dataPilot:view', 'map:view','scene:view', 'ai:chat',
  ],
}

export function useAuthority() {
  const roleCode = useSelector((state:RootState) => state.auth.user?.role?.code);
  const hasAuthority = useCallback((val: string) => {
    if (!roleCode) return false;
    const allowed = ROLE_INFO[roleCode] || [];
    return allowed.includes(val) || allowed.includes("*");
  }, [roleCode])
  return useMemo(()=>(
    {hasAuthority,roleCode}
  ),[hasAuthority,roleCode])
}