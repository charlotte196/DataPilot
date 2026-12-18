import request from '@/utils/request'
import type { ApiResponse, PageParams, PaginatedData, Dashboard,
     DashboardDetail, DashboardCreate } from '@/types'

export const dashBoardListService = {
    // 仪表盘列表
    dashBoardsList(params?: PageParams): Promise<ApiResponse<PaginatedData<Dashboard>>> {
        return request.get('/dashboards', { params })
    },
    // 克隆仪表盘
    cloneInfo(id: number): Promise<ApiResponse<DashboardDetail>> {
        return request.post(`/dashboards/${id}/clone`)
    },
    // 删除仪表盘
    deleteInfo(id: number): Promise<ApiResponse<null>> {
        return request.delete(`/dashboards/${id}`)
    },
    // 仪表盘详情
    detailInfo(id: number): Promise<ApiResponse<DashboardDetail>> {
        return request.get(`/dashboards/${id}`)
    },
    //添加仪表盘
    addDashBoards(data: DashboardCreate): Promise<ApiResponse<Dashboard>> {
        return request.post('/dashboards', data)
    },
    //编辑仪表盘
    editDashBoards(id: number, data: DashboardCreate): Promise<ApiResponse<DashboardDetail>> {
        return request.put(`/dashboards/${id}`, data)
    },
}
