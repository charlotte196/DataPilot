import { dashBoardService } from "@/api/dashBoard";
import ChartRender from "@/components/ChartRender";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Col, Row, Table, Card, Space, Button, Tooltip } from 'antd';
import {
    ArrowUpOutlined,/*  */
    ArrowDownOutlined,
    ThunderboltOutlined,
    FireOutlined,
    AlertOutlined,
    ReloadOutlined
} from '@ant-design/icons';
import { useNavigate } from "react-router-dom";
import { thingService } from "@/utils/downLoad";
import type { CityOverview, TrafficRankingItem, EventStats, PaginatedData, CityEvent, FacilityStat } from "@/types";

export function DataPilot() {
    const navigate = useNavigate();
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    // 城市概览统计
    const [overview, setOverview] = useState<CityOverview | null>(null);
    // 各城市平均拥堵指数排名
    const [trafficRanking, setTrafficRanking] = useState<TrafficRankingItem[]>([]);
    // 统计城市事件
    const [eventStats, setEventStats] = useState<EventStats | null>(null);
    // 城市事件列表
    const [citiesEvents, setCitiesEvents] = useState<PaginatedData<CityEvent> | null>(null);
    // 统计设施数量
    const [facilityStats, setFacilityStats] = useState<FacilityStat[]>([]);

    const fetchData = useCallback(async (currentPage?: number, currentPageSize?: number) => {
        const p = currentPage ?? page
        const ps = currentPageSize ?? pageSize
        try {
            const [overview, trafficRanking, eventStats, citiesEvents, facilityStats] = await Promise.all([
                dashBoardService.overviewInfo(),
                dashBoardService.trafficRankingInfo(),
                dashBoardService.eventStatsInfo(),
                dashBoardService.citiesEventsInfo({ page: p, pageSize: ps }),
                dashBoardService.facilityStatsInfo(),
            ])
            // 打印完整的后端返回体
            // console.log('citiesEvents完整返回：', citiesEvents)
            setOverview(overview.data)
            setTrafficRanking(trafficRanking.data)
            setEventStats(eventStats.data)
            setCitiesEvents(citiesEvents.data)
            setFacilityStats(facilityStats.data)
            // console.log(res,"res");

        } catch (err) {
            // console.error(err)
        }
    }, [page, pageSize])

    const newList = overview ? [
        {
            title: "监测城市",
            value: overview.totalCities,
            color: '#52c41a', // ✅新增颜色字段
            icon: <ArrowUpOutlined />,
            unit: "",
            statusText: "全覆盖"
        },
        {
            title: "交通拥堵指数",
            value: overview.avgCongestionIndex,
            color: '#52c41a',
            icon: <ArrowUpOutlined />,
            unit: "",
            statusText: "畅通"
        },
        {
            title: "平均AQI",
            value: overview.avgAqi,
            color: '#52c41a',
            icon: <ArrowUpOutlined />,
            unit: "",
            statusText: "良好"
        },
        {
            title: "待处理事件",
            value: overview.pendingEvents,
            color: '#f5222d',
            icon: <ArrowDownOutlined />,
            unit: "",
            statusText: "需关注"
        },
        {
            title: "事件处理率",
            value: overview.eventProcessRate,
            color: '#52c41a',
            icon: <ArrowUpOutlined />,
            unit: "%",
            statusText: "达标"
        },
        {
            title: "PM2.5 均值",
            value: overview.avgPM25,
            color: '#52c41a',
            icon: <ThunderboltOutlined />,
            unit: "μg/m³",
            statusText: "良"
        },
        {
            title: "平均气温",
            value: overview.avgTemperature,
            color: '#fa8c16',
            icon: <FireOutlined />,
            unit: "℃",
            statusText: ""
        },
        {
            title: "今日事件",
            value: citiesEvents?.total ?? 0,
            color: '#722ed1',
            icon: <AlertOutlined />,
            unit: "",
            statusText: ""
        },
    ] : [];
    // 公共设施分布柱状图
    const facilityColumnar = useMemo(() => {
        return {
            xAxis: {
                type: 'category',
                data: facilityStats.map(item => item.type)
            },
            yAxis: {
                type: 'value'
            },
            grid: {
                left: 50, right: 20, top: 20, bottom: 30
            },
            series: [
                {
                    data: facilityStats.map(item => item.count),
                    type: 'bar',
                    barMaxWidth: 40,
                    label: { show: true, position: 'top' },
                    itemStyle: {
                        borderRadius: [4, 4, 0, 0]
                    },
                }
            ]
        }
    }, [facilityStats]);
    // 城市交通拥堵排行柱状图
    const trafficRankingColumnar = useMemo(() => {
        return {
            xAxis: {
                type: 'value',
                name: '拥堵指数'
            },
            yAxis: {
                type: 'category',
                data: trafficRanking.map(item => item.name),
                inverse: true, // 倒序，第一条数据在最上方
            },
            grid: {
                left: 15, right: 65, top: 20, bottom: 10, containLabel: true
            },
            series: [
                {
                    data: trafficRanking.map(item => ({
                        value: item.value,
                        itemStyle: {
                            color: item.value > 7 ? 'rgb(243, 85, 85)' : '#faad14'
                        }
                    })),
                    type: 'bar',
                    barMaxWidth: 15,
                    itemStyle: {
                        borderRadius: [0, 4, 4, 0]
                    },
                    label: {
                        show: true,
                        position: 'right',
                    }
                }
            ]
        }
    }, [trafficRanking]);
    // 城市事件类型分布饼状图
    const eventStatsColumnar = {
        tooltip: {
            trigger: 'item',
            formatter: '{b}:{c} ({d}%)'
        },
        legend: {
            bottom: '2%',
            left: 'center'
        },
        color: ['#1677ff', '#52c41a', '#faad14', '#fa8c16', '#ff4d4f', '#722ed1', 'aqua'],
        series: [
            {
                type: 'pie',
                radius: ['40%', '70%'],
                center: ['45%', '40%'],
                avoidLabelOverlap: false,
                itemStyle: {
                    borderRadius: 5,
                    borderColor: '#fff',
                    borderWidth: 2
                },
                label: {
                    show: true,
                    position: 'outside',
                    formatter: '{b}\n{d}%'
                },
                labelLine: {
                    show: true,
                    length: 6,
                    length2: 9
                },
                emphasis: {
                    label: {
                        show: false,
                    }
                },

                data: eventStats?.byType?.map(item => ({
                    value: item.count,
                    name: item.type
                }))
            }
        ]
    };
    // 最新城市事件表格
    const tableColumns = [
        {
            title: "城市",
            dataIndex: "city",
            key: "city",
            render: (cityObj: any) => cityObj?.name
        },
        {
            title: "事件",
            dataIndex: "title",
            key: "title"
        },
        {
            title: "类型",
            dataIndex: "eventType",
            key: "eventType"
        },
        {
            title: "级别",
            dataIndex: "severity",
            key: "severity",
            render: (val: any) => {
                let color = ''
                if (val === '低') color = '#369bee'
                if (val === '中') color = '#faad14'
                if (val === '高') color = '#ff1616'
                if (val === '紧急') color = '#c800ff'
                return <span style={{ color }}>{val}</span>
            }
        },
        {
            title: "状态",
            dataIndex: "status",
            key: "status",
            render: (val: any) => {
                let color = ''
                if (val === '已处理') color = '#52c41a'
                if (val === '待处理') color = '#faad14'
                if (val === '处理中') color = '#1677ff'
                return <span style={{ color }}>{val}</span>
            }
        },
        {
            title: "上报时间",
            dataIndex: "reportedAt",
            key: "reportedAt"
        }
    ]
    useEffect(() => {
        fetchData();
    }, [])
    // 每五分钟自动刷新
    useEffect(() => {
        const timer = setInterval(() => {
            //不传参数，函数内部自动读取最新state
            void fetchData()
        }, 1000 * 60 * 5);
        return () => clearInterval(timer);
    }, [])
    // 导出城市
    const handleCitys = () => {
        thingService.exportData('/export/cities', '城市')
    }
    //导出事件
    const handleEvents = () => {
        thingService.exportData('/export/events', '事件')
    }
    return (
        <div>
            <div className="header">
                <div className="header-left">
                    <h2 style={{ marginBottom: 6 }}>智慧城市运行总览</h2>
                    <div style={{ marginBottom: 10 }}>全国重点城市实时监测数据·{new Date().toLocaleDateString()}</div>
                </div>
                <div className="header-right">
                    <Space>
                        <Button size="small" onClick={() => handleCitys()}>📥 导出城市</Button>
                        <Button size="small" onClick={() => handleEvents()}>📥 导出事件</Button>
                        <Button size="small" onClick={() => navigate('/dashboards')}>📊 管理仪表盘</Button>
                        <Tooltip title="自动每 5 分钟刷新">
                            {/* <Text type="secondary" style={{ fontSize: 12 }}>自动</Text> */}
                        </Tooltip>
                        <Button icon={<ReloadOutlined />} onClick={() => fetchData()}>刷新</Button>
                    </Space>
                </div>
            </div>
            <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                {
                    newList.map((item, index) => (
                        <Col xs={10} sm={8} md={6} lg={4} xl={3} key={index}>
                            <Card
                                variant="borderless"
                                style={{ textAlign: 'center' }}
                                styles={{
                                    body: {
                                        padding: "16px 10px",
                                        display: "flex",
                                        flexDirection: "column",
                                        gap: 8,
                                    }
                                }}>
                                {/* 标题 永远占一行 */}
                                <div style={{ fontSize: 14, color: "#8c8c8c" }}>
                                    {item.title}
                                </div>

                                {/* 图标+数值+单位 永远占一行 */}
                                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                                    <span style={{ color: item.color }}>{item.icon}</span>
                                    <span style={{ fontSize: 24, fontWeight: 500, color: item.color }}>{item.value}</span>
                                    {item.unit && <span style={{ fontSize: 14, color: item.color }}>{item.unit}</span>}
                                </div>
                                {/* 状态行*/}
                                <div style={{
                                    fontSize: 12,
                                    minHeight: 16, /* 固定这一行的行高，空的时候也占位置 */
                                    color: item.statusText === '需关注' ? '#f5222d' : '#52c41a'
                                }}>
                                    {item.statusText ?? ''}
                                </div>
                            </Card>
                        </Col>
                    ))
                }
            </Row>
            <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                <Col span={24}>
                    <Card title="🏢 公共设施分布" size="small">
                        {
                            facilityColumnar ? <><ChartRender option={facilityColumnar}
                                heights={300}></ChartRender></> : '暂无数据'
                        }
                    </Card>
                </Col>
            </Row>
            <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                <Col xs={24} md={12}>
                    <Card title="🚗 城市交通拥堵排行" size="small">
                        {
                            trafficRankingColumnar ? <><ChartRender option={trafficRankingColumnar}
                                heights={380}></ChartRender></> : '暂无数据'
                        }
                    </Card>
                </Col>
                <Col xs={24} md={12}>
                    <Card title="🚨 城市事件类型分布" size="small">
                        {
                            eventStatsColumnar ? <><ChartRender option={eventStatsColumnar}
                                heights={380}></ChartRender></> : '暂无数据'
                        }
                    </Card>
                </Col>
                <Col span={24}>
                    <Card title="📅 最新城市事件" size="small">
                        <Table
                            rowKey="id"
                            dataSource={citiesEvents?.list ?? []}
                            pagination={{
                                total: citiesEvents?.total ?? 0,
                                pageSize: pageSize,
                                current: page,
                                size: "small"
                            }}
                            onChange={(pagination) => {
                                setPage(pagination.current!)
                                setPageSize(pagination.pageSize!)
                                fetchData(pagination.current, pagination.pageSize)
                            }}
                            columns={tableColumns}
                        />
                    </Card>
                </Col>
            </Row>
        </div>
    )
}

export default DataPilot;