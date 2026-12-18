export interface ApiResponse<T = unknown>{
    code:number,
    message:string,
    data:T
}

// 通用分页查询参数
export interface PageParams {
  page?: number
  pageSize?: number
}

// 通用分页返回结构（文档 PaginatedData，list 未标泛型，此处自定义泛型）
export interface PaginatedData<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}
