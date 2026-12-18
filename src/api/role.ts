import request from '@/utils/request'
import type { ApiResponse, RoleItem, RoleCreate, RoleDetail,
     PermissionNode, SetPermissionsRequest } from '@/types'

export const roleService = {
    //更新角色
    updateRole(id:number,data:RoleCreate): Promise<ApiResponse<null>> {
        return request.put(`/roles/${id}`,data)
    },
    //角色列表
    roleList(): Promise<ApiResponse<RoleItem[]>> {
        return request.get('/roles')
    },
    //创建角色
    createRole(data:RoleCreate): Promise<ApiResponse<null>> {
        return request.post('/roles',data)
    },
    //角色详情
    role(id:number): Promise<ApiResponse<RoleDetail>> {
        return request.get(`/roles/${id}`)
    },
    // 删除角色
    delRole(id: number): Promise<ApiResponse<null>> {
        return request.delete(`/roles/${id}`)
    },
    //获取权限树
    getPermissions(): Promise<ApiResponse<PermissionNode[]>> {
        return request.get('/permissions')
    },
    // 设置角色权限
    rolePermissions(id:number,data:SetPermissionsRequest): Promise<ApiResponse<null>> {
        return request.put(`/roles/${id}/permissions`,data)
    },
}
