import request from '@/utils/request';
import type { ApiResponse, PageParams, PaginatedData, Chart, ChartCreate } from '@/types';

export const chartListService = {
  // 图表列表
  chartList(params?: PageParams & { dashboardId?: number }): Promise<ApiResponse<PaginatedData<Chart>>> {
    return request.get('/charts', { params })
  },
//   创建图表
  chartSave(data: ChartCreate): Promise<ApiResponse<Chart>> {
    return request.post('/charts', data)
  },
  //图表详情
  chartCheck(id:number): Promise<ApiResponse<Chart>> {
    return request.get(`/charts/${id}`)
  },
  // 更新图表
  chartUpdate(id:number,data:ChartCreate): Promise<ApiResponse<null>> {
    return request.put(`/charts/${id}`,data)
  },
  // 预览图表（返回 ECharts option）
  chartPreview(id:number): Promise<ApiResponse<Record<string, unknown>>> {
    return request.post(`/charts/${id}/preview`)
  },
  //删除图表
  chartDelete(id:number): Promise<ApiResponse<null>> {
    return request.delete(`/charts/${id}`)
  },
}
