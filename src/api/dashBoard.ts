import request from '@/utils/request'
import type { ApiResponse, PageParams, PaginatedData, City, CityOverview,
     TrafficRankingItem, EventStats, CityEvent, FacilityStat, EnvironmentItem } from '@/types'


export const dashBoardService = {
    // 城市概览统计
    overviewInfo(): Promise<ApiResponse<CityOverview>> {
        return request.get('/cities/overview')
    },
    // 各城市平均拥堵指数排名
    trafficRankingInfo(): Promise<ApiResponse<TrafficRankingItem[]>> {
        return request.get('/cities/traffic-ranking')
    },
    // 统计城市事件
    eventStatsInfo(): Promise<ApiResponse<EventStats>> {
        return request.get('/cities/event-stats')
    },
    // 城市事件列表
    citiesEventsInfo(params?: PageParams): Promise<ApiResponse<PaginatedData<CityEvent>>> {
        return request.get('/cities/events',{params})
    },
    // 统计设施数量
    facilityStatsInfo(): Promise<ApiResponse<FacilityStat[]>> {
        return request.get('/cities/facility-stats')
    },
    // 导出城市基础数据（实际下载走 downLoad.ts 的 blob 通道）
    citiesInfo(): Promise<ApiResponse<unknown>> {
        return request.get('/export/cities')
    },
    // 导出城市事件数据
    exportEventsInfo(): Promise<ApiResponse<unknown>> {
        return request.get('/export/events')
    },
    // 城市列表
    citiesList(params?: PageParams): Promise<ApiResponse<City[]>> {
        return request.get('/cities', { params })
    },
    // 城市环境数据
    citiesEnvironment(id:number): Promise<ApiResponse<EnvironmentItem[]>> {
        return request.get(`/cities/${id}/environment`)
    },
}
