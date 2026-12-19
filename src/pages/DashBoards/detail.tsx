import { Row, Button, Space, Col, Tag, Card, Skeleton } from 'antd';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { dashBoardListService } from '@/api/dashBoardList';
import { dataSourcesService } from '@/api/dataSources';
import { ArrowLeftOutlined, ReloadOutlined } from '@ant-design/icons';
import ChartRender from '@/components/ChartRender';
import { buildChartOptions } from '@/utils/chartOptions';
import type { DashboardDetail } from '@/types';



export default function DashBoardsDetail() {
    const navigate = useNavigate();
    // 首屏即为加载中，避免进入详情页先闪一下空内容
    const [loading, setLoading] = useState(true);
    const { id } = useParams();
    const [detailInfo, setDetailInfo] = useState<DashboardDetail | null>(null)
    const [chartMap, setChartMap] = useState<Record<string, any[]>>({})

    useEffect(() => {
        if (id) fetchData();
    }, [id])

    const fetchData = useCallback(async () => {
        setLoading(true)
        try {
            const maps: Record<string, any[]> = {}
            const result = await dashBoardListService.detailInfo(Number(id))
            setDetailInfo(result.data)
            const dataMap = result.data?.charts ?? [];

            // ✅ 用promise.allSettled，一个失败不影响其他图表
            const promiseList = dataMap.map(async (item: any) => {
                try {
                    // 这里400，检查参数顺序：datasourceId、queryConfig是否传对
                    const res = await dataSourcesService.queryInfo(item.datasourceId, item.queryConfig)
                    maps[item.id] = res.data?.rows ?? [];
                } catch (e) {
                    // console.error('单个图表请求失败', item.id, e)
                    maps[item.id] = []
                }
            })
            await Promise.allSettled(promiseList)
            setChartMap(maps)
        } catch (err) {
            // console.error('获取仪表盘列表失败', err)
        } finally {
            setLoading(false)
        }
    }, [id])

    const handleBack = () => {
        navigate(-1)
    }

    return (
        <div>
            {loading ? (
                // 加载中展示骨架屏：头部信息 + 图表卡片，和加载完成后的布局保持一致
                <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
                        <div style={{ flex: 1 }}>
                            <Skeleton.Input active size="large" style={{ width: 260, marginBottom: 12 }} />
                            <div>
                                <Skeleton.Input active size="small" style={{ width: 420 }} />
                            </div>
                        </div>
                        <Skeleton.Button active />
                    </div>
                    <Row gutter={[16, 16]}>
                        {
                            Array.from({ length: 3 }).map((_, idx) => (
                                <Col key={idx} xs={24} md={12} lg={8}>
                                    <Card>
                                        <Skeleton.Input active size="small" style={{ width: 120, marginBottom: 16 }} />
                                        <Skeleton.Node active style={{ width: '100%', height: 300 }}>
                                            <span />
                                        </Skeleton.Node>
                                    </Card>
                                </Col>
                            ))
                        }
                    </Row>
                </>
            ) : (
                <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                                <Button type="text" icon={<ArrowLeftOutlined />} onClick={handleBack}>返回</Button>
                                <h1 style={{ margin: 0, fontSize: 28, fontWeight: 600 }}>
                                    {detailInfo?.title ?? '智慧城市总览1'}
                                </h1>
                            </div>
                            <div style={{ color: '#666', fontSize: 15 }}>
                                {detailInfo?.description ?? '全国重点城市运行监测仪表盘，包含空气质量、交通流量、城市事件等核心指标'}
                            </div>
                        </div>
                        <Space>
                            <Button icon={<ReloadOutlined />} onClick={fetchData}>刷新</Button>
                        </Space>
                    </div>

                    <Row gutter={[16, 16]}>
                        {
                            (detailInfo?.charts ?? []).map((chart: any) => {
                                const realData = chartMap[chart.id] ?? []
                                const options = buildChartOptions(chart, realData)
                                return (
                                    <Col key={chart.id} xs={24} md={12} lg={8}>
                                        <Card
                                            title={chart.title}
                                            size="small"
                                            extra={<Tag>{chart.chartType || '未知类型'}</Tag>}
                                        >
                                            <ChartRender
                                                option={options ?? {}}
                                                heights={300}
                                            />
                                        </Card>
                                    </Col>
                                )
                            })
                        }
                    </Row>
                </>
            )}
        </div>
    )
}