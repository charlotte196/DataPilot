// ── 数据源域类型（对应接口文档 schemas: Datasource / TableInfo / FieldInfo / QueryResult / QueryExecuteRequest）──

export interface Datasource {
  id: number
  name: string
  type: string // mysql / postgresql / rest_api / csv_upload / excel_upload
  config: Record<string, any> // 连接配置（密码已脱敏）
  status: number // 1=在线 / 0=离线 / -1=异常
  description: string | null
  createdBy: number
  createdAt: string
  updatedAt: string
}

export interface TableInfo {
  tableName: string
  // 接口文档只声明了 tableName，以下为页面展示所需的后端附加字段（可选）
  description?: string
  estimatedRows?: number
}

export interface FieldInfo {
  columnName: string
  dataType: string
}

export interface QueryResult {
  columns: FieldInfo[]
  rows: Record<string, unknown>[]
  total: number
  sql: string // 实际执行的 SQL
}

export interface QueryExecuteRequest {
  // 文档约定 sql / table / endpoint 三选一
  sql?: string
  table?: string | null
  endpoint?: string
  // 以下为页面实际传参（接口文档未标注，Chart/add.tsx 在用）
  xField?: string | null
  yField?: string | null
}
