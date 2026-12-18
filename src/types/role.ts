import type { RoleItem } from './user'

// ── 角色权限域类型（对应接口文档 schemas: RoleCreate / SetPermissionsRequest / PermissionNode）──

export interface RoleCreate {
  name: string
  code: string
  description?: string
}

export interface SetPermissionsRequest {
  permissionIds: number[] // 全量覆盖
}

export interface PermissionNode {
  id: number
  name: string
  label: string
  parentId: number | null
  type: string // menu / button / api
  path: string | null
  icon: string | null
  sortOrder: number
  children: PermissionNode[]
}

// 角色详情：文档该端点无 JSON schema，按 Role/index.tsx 实际读取（form.setFieldsValue + permissionIds）推断
export type RoleDetail = RoleItem & { permissionIds: number[] }
