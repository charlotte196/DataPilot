// ── 城市域类型（对应接口文档 schemas: City / CityOverview / TrafficRankingItem / FacilityStat / EventStats / CityEvent / EnvironmentItem）──

export interface City {
  id: number
  name: string
  province: string
  population: number
  area: number
  gdp: number | null
  lng: number
  lat: number
  createdAt: string
}

export interface CityOverview {
  totalCities: number
  avgCongestionIndex: number | null
  avgAqi: number | null
  avgPM25: number | null
  avgTemperature: number | null
  avgSpeed: number | null
  pendingEvents: number
  eventProcessRate: number
}

export interface TrafficRankingItem {
  name: string
  value: number
}

export interface FacilityStat {
  type: string
  count: number
}

export interface EventTypeStat {
  type: string
  count: number
}

export interface EventSeverityStat {
  severity: string
  count: number
}

export interface EventStatusStat {
  status: string
  count: number
}

export interface EventStats {
  total: number
  byType: EventTypeStat[]
  bySeverity: EventSeverityStat[]
  byStatus: EventStatusStat[]
}

export interface CityEvent {
  id: number
  title: string
  eventType: string
  severity: string
  status: string
  reportedAt: string
  city: { id: number; name: string }
}

export interface EnvironmentItem {
  id: number
  cityId: number
  district: string
  aqi: number
  pm25: number
  pm10: number
  temperature: number
  humidity: number
  noise: number
  weather: string
  recordedAt: string
}
