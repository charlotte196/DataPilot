import request from '@/utils/request'
import type { ApiResponse, UserItem, UserCreate, UserUpdate, UserListParams,
     PaginatedData, ResetPasswordData, UploadResult } from '@/types'

export const usersService = {
    //更新用户信息
    changeUser(id: number, data: UserUpdate): Promise<ApiResponse<null>> {
        return request.put(`/users/${id}`,  data )
    },
    //用户列表
    userList(params?: UserListParams): Promise<ApiResponse<PaginatedData<UserItem>>> {
        return request.get('/users/', { params })
    },
    //创建用户
    createUser(data: UserCreate): Promise<ApiResponse<UserItem>> {
        return request.post('/users/', data)
    },
    //用户详情
    User(id: number): Promise<ApiResponse<UserItem>> {
        return request.get(`/users/${id}`)
    },
    //切换用户状态
    changeUserStatus(id: number, status: number): Promise<ApiResponse<null>> {
        return request.patch(`/users/${id}/status`, { status })
    },
    // 重置用户密码
    resetPassword(id: number): Promise<ApiResponse<ResetPasswordData>> {
        return request.put(`/users/${id}/password`)
    },
    // 删除用户
    delPassword(id: number): Promise<ApiResponse<null>> {
        return request.delete(`/users/${id}`)
    },
    // 上传用户头像
    upUserAvatar(data: FormData): Promise<ApiResponse<UploadResult>> {
        return request.post('/upload/avatar', data)
    }
}
