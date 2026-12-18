// ── 仪表盘 / 图表域类型（对应接口文档 schemas: Dashboard / DashboardDetail / DashboardCreate / Chart / ChartCreate / MapLayer）──

export interface Dashboard {
  id: number
  title: string
  description: string | null
  layout: Record<string, any>[] | null // GridItem 数组
  isPublic: number // 1=公开 / 0=私有
  bgTheme: string // light / dark
  createdBy: number
  createdAt: string
  updatedAt: string
  creator: { id: number; username: string }
  _count: { charts: number }
}

export interface MapLayer {
  id: number
  dashboardId: number
  title: string
  layerType: string // point / heatmap / route / polygon / cluster
  center: { lng: number; lat: number }
  zoom: number
  dataConfig: Record<string, any> | null
  createdAt: string
}

export interface Chart {
  id: number
  dashboardId: number
  title: string
  chartType: string // line / bar / pie / scatter / table
  datasourceId: number | null
  // JSON blob：{sql, table, xField, yField, endpoint, params, refreshInterval}
  queryConfig: Record<string, any> | null
  // JSON blob：ECharts 配置项
  chartConfig: Record<string, any>
  // JSON blob：{x, y, w, h}
  position: Record<string, any>
  sortOrder: number
  createdAt: string
  updatedAt: string
  dashboard: { id: number; title: string }
  datasource: { id: number; name: string; type: string } | null
}

export interface DashboardDetail extends Dashboard {
  charts: Chart[]
  mapLayers: MapLayer[]
}

export interface DashboardCreate {
  title: string
  description?: string
  layout?: Record<string, any>[]
  bgTheme?: string
}

export interface ChartCreate {
  dashboardId: number
  title: string
  chartType: string
  datasourceId?: number | null
  queryConfig?: Record<string, any>
  chartConfig?: Record<string, any>
  position?: Record<string, any>
  sortOrder?: number
}
