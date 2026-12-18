import request from '@/utils/request'
import type { ApiResponse, PageParams, PaginatedData, Datasource,
     TableInfo, FieldInfo, QueryResult, QueryExecuteRequest } from '@/types'

export const dataSourcesService = {
    //数据源查询
    queryInfo(id:number,data:QueryExecuteRequest): Promise<ApiResponse<QueryResult>> {
        return request.post(`/datasources/${id}/query`,data)
    },
    //数据源列表
    dataSourcesList(params?: PageParams): Promise<ApiResponse<PaginatedData<Datasource>>> {
        return request.get('/datasources', { params })
    },
    //获取数据源下所有表名
    tablesInfo(id:number): Promise<ApiResponse<TableInfo[]>> {
        return request.get(`/datasources/${id}/tables`)
    },
    //获取数据源下所有表字段名/datasources/{id}/tables/{table}/fields
    fieldsInfo(id:number,table:string): Promise<ApiResponse<FieldInfo[]>> {
        return request.get(`/datasources/${id}/tables/${table}/fields`)
    },
}
