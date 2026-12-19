import {
    Steps, Select, Card, Button, Typography, theme, Tag, Input, message, Space
} from 'antd'
import { EyeOutlined, DatabaseOutlined, BarChartOutlined, SaveOutlined } from '@ant-design/icons';
import { dashBoardListService } from '@/api/dashBoardList';
import { dataSourcesService } from '@/api/dataSources';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams, useNavigate, useLocation, useParams } from 'react-router-dom';
import ChartRender from '@/components/ChartRender';
import { buildChartOptions } from '@/utils/chartOptions';
import { chartListService } from '@/api/chartList';
import type { Dashboard, Datasource, TableInfo, FieldInfo } from '@/types';


const { Title, Text } = Typography;
// 字段中文名映射（数据库字段 → 用户可读名称）
const FIELD_LABELS: Record<string, string> = {
    id: 'INTEGER',
    city_id: 'INTEGER',
    name: '名称', province: '省份', population: '人口（万）', area: '面积（km²）', gdp: 'GDP（亿元）',
    lng: '经度', lat: '纬度',
    district: '辖区', road_name: '道路名称', congestion_index: '拥堵指数', traffic_flow: '车流量',
    avg_speed: '平均车速（km/h）',
    aqi: 'AQI 空气质量', pm25: 'PM2.5（μg/m³）', pm10: 'PM10（μg/m³）',
    temperature: '气温（°C）', humidity: '湿度（%）', noise: '噪音（dB）', weather: '天气',
    type: '设施类型', capacity: '容量', event_type: '事件类型', title: '事件标题',
    description: '描述', severity: '严重程度', status: '状态',
    recorded_at: '记录时间', reported_at: '上报时间', resolved_at: '解决时间', created_at: '创建时间',
};
// 数据表中文名
const TABLE_LABELS: Record<string, string> = {
    cities: '城市基础信息',
    traffic_data: '交通流量数据',
    environment_data: '环境监测数据',
    city_events: '城市事件',
    facilities: '公共设施',
};
// X 轴建议（哪些字段适合做分类轴）
const X_AXIS_HINT: Record<string, string> = {
    cities: '建议 X 轴选 name（城市名），Y 轴选 population/gdp/area',
    traffic_data: '建议 X 轴选 district/road_name，Y 轴选 congestion_index',
    environment_data: '建议 X 轴选 district/weather，Y 轴选 aqi/temperature',
    city_events: '建议 X 轴选 event_type/severity，Y 轴可任意选',
    facilities: '建议 X 轴选 type（设施类型），Y 轴选 capacity',
};
//图表类型
const CHART_TYPES = [
    { value: 'bar', label: '柱状图', icon: '📊' },
    { value: 'line', label: '折线图', icon: '📈' },
    { value: 'pie', label: '饼图', icon: '🥧' },
    { value: 'scatter', label: '散点图', icon: '⚬' },
];

export default function ChatAdd() {
    const navigate = useNavigate();
    const { token } = theme.useToken();
    const [messageApi, contextHolder] = message.useMessage();
    const [dashBoardsList, setDashBoardsList] = useState<Dashboard[]>([])
    const [dataSourcesList, setDataSourcesList] = useState<Datasource[]>([])
    const [tablesInfo, setTablesInfo] = useState<TableInfo[]>([])
    const [step, setStep] = useState(0)
    const [table, setTable] = useState<FieldInfo[]>([])
    // 字段加载中
    const [fieldLoading, setFieldLoading] = useState(false)
    // 选中仪表盘id
    const [selectedDashboardId, setSelectedDashboardId] = useState<number | null>(null)
    // 选中数据表
    const [selectedTableName, setSelectedTableName] = useState<string | null>(null)
    const [searchParams] = useSearchParams()
    const ids = searchParams.get('dashboardId')
    // ✔ 修改：字段是字符串，不是number
    const [xField, setXField] = useState<string | null>(null)
    const [yField, setYField] = useState<string | null>(null)
    const [title, setTitle] = useState('');
    const [chartType, setChartType] = useState<string | null>(null);
    const [options, setOptions] = useState<Record<string, unknown>>({})
    const [isEdit, setIsEdit] = useState(false)
    const location = useLocation()

    const filterLabel = (val: string) => {
        return `${val} (${FIELD_LABELS[val]})`
    }

    // 兼容表接口可能返回的不同结构：字符串数组 / 对象数组（字段名可能是 name/table 而非 tableName）
    const normalizeTables = (raw: unknown): TableInfo[] => {
        let arr: unknown[] = []
        if (Array.isArray(raw)) {
            arr = raw
        } else if (raw && typeof raw === 'object') {
            const o = raw as Record<string, unknown>
            const c = o.list ?? o.tables ?? o.data ?? o.items
            if (Array.isArray(c)) arr = c
        }
        return arr
            .map((t): TableInfo => {
                if (typeof t === 'string') return { tableName: t }
                const o = (t ?? {}) as Record<string, unknown>
                return {
                    tableName: (o.tableName ?? o.name ?? o.table ?? o.table_name ?? '') as string,
                    description: (o.description ?? o.desc ?? '') as string,
                    estimatedRows: (o.estimatedRows ?? o.rowCount ?? o.rows ?? 0) as number,
                }
            })
            .filter(t => t.tableName)
    }

    // 兼容字段接口可能返回的不同结构：数组 / { columns } / { fields } / 字符串数组
    const normalizeFields = (raw: unknown): FieldInfo[] => {
        let arr: unknown[] = []
        if (Array.isArray(raw)) {
            arr = raw
        } else if (raw && typeof raw === 'object') {
            const o = raw as Record<string, unknown>
            const candidate = o.columns ?? o.fields ?? o.list ?? o.rows
            if (Array.isArray(candidate)) arr = candidate
        }
        return arr
            .map((f): FieldInfo => {
                if (typeof f === 'string') return { columnName: f, dataType: '' }
                const o = (f ?? {}) as Record<string, unknown>
                return {
                    columnName: (o.columnName ?? o.name ?? o.column ?? o.field ?? o.column_name ?? '') as string,
                    dataType: (o.dataType ?? o.type ?? o.data_type ?? '') as string,
                }
            })
            .filter(f => f.columnName)
    }

    const fetchData = useCallback(() => {
        Promise.all([
            dashBoardListService.dashBoardsList({ page: 1, pageSize: 100 }).then(res => {
                setDashBoardsList(res.data.list)
            }),
            dataSourcesService.dataSourcesList({ page: 1, pageSize: 50 }).then(res => {
                setDataSourcesList(res.data.list)
            }),
            dataSourcesService.tablesInfo(1).then(res => {
                // console.log('表接口返回', JSON.stringify(res))
                setTablesInfo(normalizeTables(res.data))
            }),
        ])
    }, [])
    const { id } = useParams()
    // console.log(id, "id");
    const init = useCallback(async () => {
        const { data } = await chartListService.chartCheck(Number(id))
        // console.log(data, "main");
        const cfg = data.queryConfig ?? {}
        setSelectedDashboardId(data.dashboard.id)
        setSelectedTableName(cfg.table ?? null)
        setXField(cfg.xField ?? null)
        setYField(cfg.yField ?? null)
        const res = await dataSourcesService.fieldsInfo(1, cfg.table)
        setTable(res.data)
        setChartType(data.chartType)
        setTitle(data.chartConfig.title.text)
    }, [id, dataSourcesService])
    useEffect(() => {
        // console.log(location, '路径');
        if (location.pathname != '/chart/add') {
            setIsEdit(true)
            setStep(0)
            init()
        }
        if (ids) {
            setStep(1)
            setSelectedDashboardId(Number(ids))

        }
    }, [ids])
    useEffect(() => {
        fetchData()
    }, [fetchData])

    const handleChoose = async (val: TableInfo) => {
        setSelectedTableName(val.tableName)
        setXField(null)
        setYField(null)
        setTable([])
        setFieldLoading(true)
        try {
            const res = await dataSourcesService.fieldsInfo(1, val.tableName)
            // console.log('字段接口返回', val.tableName, JSON.stringify(res))
            let list = normalizeFields(res.data)

            // 字段接口返回空时，用查询接口兜底：拉一行数据，从列名/row keys 反推字段
            if (!list.length) {
                // console.log('字段接口为空，改用查询接口兜底', val.tableName)
                const q = await dataSourcesService.queryInfo(1, { table: val.tableName })
                // console.log('查询接口返回', val.tableName, JSON.stringify(q))
                const qd = (q.data ?? {}) as { columns?: unknown; rows?: unknown }
                const colList = normalizeFields(qd.columns)
                if (colList.length) {
                    list = colList
                } else if (Array.isArray(qd.rows) && qd.rows.length > 0) {
                    list = Object.keys(qd.rows[0] as object).map(k => ({ columnName: k, dataType: '' }))
                }
            }

            setTable(list)
            if (!list.length) {
                messageApi.warning(`「${val.tableName}」字段接口与查询接口都没拿到字段，请检查后端`)
            }
        } catch (err) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
            // console.error('字段加载失败', err)
            messageApi.error(msg || '字段加载失败，请稍后重试')
        } finally {
            setFieldLoading(false)
        }
    }
    // 预览
    const handleView = async () => {
        setStep(3)
        // console.log(xField, yField, selectedTableName);
        const res = await dataSourcesService.queryInfo(1, {
            xField: xField,
            yField: yField,
            table: selectedTableName
        })
        // console.log(res, "res");
        const chart = {
            title: title,
            chartType: chartType,
            queryConfig: {
                xField: xField,
                yField: yField
            }
        }
        setOptions(buildChartOptions(chart, res.data.rows))
    }
    // 保存仪表盘
    const handleSave = async () => {
        const obj = {
            chartConfig: {
                title: {
                    left: 'center',
                    text: title
                },
            },
            chartType: chartType!,
            dashboardId: selectedDashboardId!,
            datasourceId: 1,
            queryConfig: {
                xField: xField,
                yField: yField,
                table: selectedTableName
            },
            title: title
        }
        try {
            if (isEdit) {
                await chartListService.chartUpdate(Number(id), obj)
                messageApi.success('修改图表成功')
            } else {
                await chartListService.chartSave(obj)
                messageApi.success('保存图表成功')
            }
            navigate("/chart")
        } catch {
            messageApi.error('保存失败，请检查参数')
        }
    }
    return (
        <div>
            {contextHolder}
            <Title level={4} style={{ marginBottom: 16 }}>+ 新建图表</Title>
            <Steps
                current={step}
                size="small"
                style={{ marginBottom: 24 }}
                items={[
                    { title: '选择仪表盘', icon: <DatabaseOutlined /> },
                    { title: '配置数据', icon: <DatabaseOutlined /> },
                    { title: '选择类型', icon: <BarChartOutlined /> },
                    { title: '预览保存', icon: <EyeOutlined /> },
                ]}
            />

            {step === 0 && (
                <Card title="选择目标仪表盘">
                    <Space >
                        <Select
                            allowClear
                            placeholder="选择仪表盘"
                            style={{ width: 320 }}
                            value={selectedDashboardId}
                            onChange={(val) => {
                                setSelectedDashboardId(val)
                                setStep(1)
                            }}
                            options={dashBoardsList.map((d) => ({ value: d.id, label: d.title }))}
                        />
                        <Button type="primary" onClick={() => setStep(1)}>下一步</Button>
                    </Space>
                    <div style={{ marginTop: 8, fontSize: 12, color: token.colorTextTertiary }}>
                        图表将添加到选中的仪表盘中。如需新建仪表盘，请先到仪表盘管理页面创建。
                    </div>
                </Card>
            )}

            {step === 1 && (
                <Card title="配置数据查询">
                    <div style={{ marginBottom: 12 }}>
                        <Text type="secondary">数据源：</Text>
                        <span style={{
                            background: token.colorPrimaryBg, color: token.colorPrimary, padding: '2px 8px',
                            borderRadius: 4, fontSize: 12
                        }}>
                            {dataSourcesList?.[0]?.name}
                        </span>
                    </div>

                    <div style={{ marginBottom: 16 }}>
                        <div style={{ fontSize: 13, marginBottom: 8 }}>数据表</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                            {tablesInfo.map(item => {
                                const active = selectedTableName === item.tableName
                                return (
                                    <div
                                        key={item.tableName}
                                        onClick={() => handleChoose(item)}
                                        style={{
                                            width: 160,
                                            padding: 12,
                                            cursor: 'pointer',
                                            borderRadius: 6,
                                            border: `1px solid ${active ? token.colorPrimary : token.colorBorder}`,
                                            background: active ? token.colorPrimaryBg : token.colorBgContainer,
                                            transition: 'all .2s',
                                        }}
                                    >
                                        <div style={{ fontSize: 13, fontWeight: 500 }}>
                                            {TABLE_LABELS[item.tableName] || item.tableName}
                                        </div>
                                        <div style={{ fontSize: 11, color: token.colorTextSecondary, marginTop: 4 }}>
                                            {item.description}
                                        </div>
                                        <div style={{ fontSize: 11, color: token.colorTextSecondary }}>
                                            ≈{item.estimatedRows}行数据
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    {/* ✔ 黄色提示建议条，选中数据表才显示 */}
                    {selectedTableName && X_AXIS_HINT[selectedTableName] && (
                        <div style={{
                            background: '#fffbe6',
                            border: '1px solid #ffe58f',
                            borderRadius: 4,
                            padding: '8px 12px',
                            marginBottom: 16,
                            color: '#d48806',
                            fontSize: 13
                        }}>
                            💡 {X_AXIS_HINT[selectedTableName]}
                        </div>
                    )}

                    {selectedTableName && fieldLoading && (
                        <div style={{ marginBottom: 16, fontSize: 13, color: token.colorTextSecondary }}>
                            正在加载字段…
                        </div>
                    )}

                    {selectedTableName && !fieldLoading && table.length === 0 && (
                        <div style={{ marginBottom: 16, fontSize: 13, color: token.colorError }}>
                            没有获取到该表的字段，请按 F12 查看 fields 接口的返回内容
                        </div>
                    )}

                    {/* ✔ X轴Y轴选择区域，修复value取d.name */}
                    {
                        table.length > 0 && (
                            <>
                                <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 16 }}>
                                    <div>
                                        <div style={{ fontSize: 12, color: token.colorTextSecondary, marginBottom: 4 }}>X轴 — 分类维度（如城市名、日期、类型）</div>
                                        <Select
                                            allowClear
                                            placeholder="选择分类字段"
                                            style={{ width: 360 }}
                                            value={xField}
                                            onChange={(v) => setXField(v)}
                                            options={table.map((d) => ({
                                                key: d.columnName,
                                                value: d.columnName,
                                                label: filterLabel(d.columnName)
                                            }))}
                                        />
                                    </div>
                                    <div>
                                        <div style={{ fontSize: 12, color: token.colorTextSecondary, marginBottom: 4 }}>Y轴 — 数值指标（如人口、GDP、AQI）</div>
                                        <Select
                                            allowClear
                                            placeholder="选择数值字段"
                                            style={{ width: 360 }}
                                            value={yField}
                                            onChange={(v) => setYField(v)}
                                            options={table.map((d) => ({
                                                key: d.columnName,
                                                value: d.columnName,
                                                label: filterLabel(d.columnName)
                                            }))}
                                        />
                                    </div>
                                </div>
                            </>
                        )
                    }

                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <Button onClick={() => setStep(0)}>上一步</Button>
                        <Button
                            type="primary"
                            disabled={!selectedTableName || !xField || !yField}
                            onClick={() => setStep(2)}
                        >
                            下一步
                        </Button>
                    </div>
                </Card>
            )}

            {step === 2 && (
                <Card title="选择图表类型">
                    <div style={{ marginBottom: 20 }}>
                        <Text style={{ display: 'block', marginBottom: 8 }}>图表标题</Text>
                        <Input
                            placeholder="请输入图表标题"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            style={{ width: 320 }}
                        />
                    </div>

                    <div style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
                        {CHART_TYPES.map((chart) => (
                            <Card
                                hoverable
                                key={chart.value}
                                onClick={() => setChartType(chart.value)}
                                style={{
                                    width: 120,
                                    textAlign: 'center',
                                    cursor: 'pointer',
                                    borderColor:
                                        chartType === chart.value
                                            ? token.colorPrimary
                                            : token.colorBorder,
                                    background:
                                        chartType === chart.value
                                            ? token.colorPrimaryBg
                                            : token.colorBgContainer,
                                }}
                            >
                                <div style={{ marginBottom: 8 }}>{chart.icon}</div>
                                <div style={{ fontSize: 13 }}>{chart.label}</div>
                            </Card>
                        ))}
                    </div>

                    <div style={{ display: 'flex', gap: 12 }}>
                        <Button onClick={() => setStep(1)}>上一步</Button>
                        <Button
                            type="primary"
                            disabled={!chartType || !title.trim()}
                            onClick={() => handleView()}>
                            预览
                        </Button>
                    </div>
                </Card>
            )}
            {step === 3 && (
                <Card
                    title={title}
                    size="small"
                    extra={<Tag>{chartType || '未知类型'}</Tag>}
                >
                    <ChartRender option={options ?? {}} heights={300} />
                    <div style={{ display: 'flex', gap: 12 }}>
                        <Button onClick={() => setStep(2)}>上一步</Button>
                        <Button icon={<EyeOutlined />} onClick={handleView}>重新生成预览</Button>
                        <Button type="primary" icon={<SaveOutlined />} onClick={() => handleSave()}>
                            {isEdit ? '修改仪表盘' : '保存仪表盘'}</Button>
                    </div>
                </Card>
            )}
        </div>
    )
}