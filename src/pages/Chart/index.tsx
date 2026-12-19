import { dashBoardListService } from "@/api/dashBoardList"
import { useCallback, useEffect, useState } from "react"
import ChartRender from "@/components/ChartRender";
import { Table, Button, Space, Select, message, Popconfirm, Modal } from 'antd';
import TableSkeleton from '@/components/TableSkeleton';
import { buildPageSizeOptions } from '@/utils/pagination';
import { PlusOutlined, ReloadOutlined, EyeOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import type { TableColumnsType } from 'antd';
import { useNavigate } from 'react-router-dom';
import { chartListService } from "@/api/chartList";
import type { Dashboard, Chart } from "@/types";

export default function ChartPage() {
    const [messageApi, holder] = message.useMessage();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const navigate = useNavigate()
    const [dashBoardsList, setDashBoardsList] = useState<Dashboard[]>([])
    const [chartsList, setChartsList] = useState<Chart[]>([])
    // 列表加载状态，避免首次进入时空表提示和请求同时出现
    const [loading, setLoading] = useState(true)
    // 分页状态
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [total, setTotal] = useState(0)
    //筛选仪表盘id
    const [selectDashboardId, setSelectDashboardId] = useState<number | undefined>()
    const [options, setOptions] = useState<Record<string, unknown>>({})

    const fetchData = useCallback(async (currentPage = 1, size = 10, dashboardId?: number) => {
        setLoading(true)
        try {
            const list = await dashBoardListService.dashBoardsList({ page: 1, pageSize: 100 })
            const chartParams: any = { page: currentPage, pageSize: size }
            if (dashboardId) chartParams.dashboardId = dashboardId
            const chart = await chartListService.chartList(chartParams)
            // console.log(list, chart, "list");
            setDashBoardsList(list.data?.list || [])
            setChartsList(chart.data?.list || [])
            setTotal(chart.data?.total || 0)
        } finally {
            setLoading(false)
        }
    }, [])
    // useEffect(() => {
    //     fetchData();
    // }, [fetchData])
    useEffect(() => {
        fetchData(page, pageSize, selectDashboardId)
    }, [fetchData, page, pageSize, selectDashboardId])

    //刷新
    const handleRefresh = () => {
        fetchData(page, pageSize, selectDashboardId)
        messageApi.success("刷新完成")
    }
    //重置筛选
    const handleReset = () => {
        setSelectDashboardId(undefined)
        setPage(1)
    }
    //新建图表跳转
    const handleAdd = () => {
        navigate("/chart/add")
    }
    //预览
   const handlePreview = async (record: any) => {
    // 先请求接口，拿到数据再弹窗
    const res = await chartListService.chartPreview(record.id)
    // console.log('预览返回', res)
    const chartOption = res.data
    setOptions(chartOption)
    setIsModalOpen(true);
}
    const handleOk = () => {
        setIsModalOpen(false);
    };

    const handleCancel = () => {
        setIsModalOpen(false);
    };
    //编辑
    const handleEdit = (record: any) => {
        navigate(`/chart/${record.id}/edit`)
    }
    //删除
    const handleDelete = async (id: number) => {
        await chartListService.chartDelete(id)
        messageApi.success('删除成功')
        fetchData(page, pageSize, selectDashboardId)
    }

    interface DataType {
        id: number;
        title: string;
        chartType: string;
        dashboard?: { title: string } | null;
        datasource?: { name: string } | null;
        updatedAt: string;
    }

    const columns: TableColumnsType<DataType> = [
        {
            title: 'ID',
            dataIndex: 'id',
            // width: 150,
        },
        {
            title: '图表标题',
            dataIndex: 'title',
            // width: 150,
        },
        {
            title: '类型',
            dataIndex: 'chartType',
        },
        {
            title: '所属仪表盘',
            dataIndex: ['dashboard', 'title'],
        },
        {
            title: '数据源',
            dataIndex: ['datasource', 'name'],
        },
        {
            title: '更新时间',
            dataIndex: 'updatedAt',
            render: (item => item?.slice(0, 16).replace('T', ' '))
        },
        {
            title: '操作',
            key: 'action',
            render: (_: any, record: DataType) => (
                <Space>
                    <Button size="small" icon={<EyeOutlined />} onClick={() => handlePreview(record)}>预览</Button>
                    <Button size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>编辑</Button>
                    <Popconfirm
                        title="确认删除"
                        description="确定要删除这条图表吗？"
                        onConfirm={() => handleDelete(record.id)}
                        okText="确定"
                        cancelText="取消"
                    >
                        <Button size="small" danger icon={<DeleteOutlined />}>删除</Button>
                    </Popconfirm>
                </Space>
            )
        }
    ];

    return (
        <div >
            {holder}
            <Space style={{ marginBottom: 16 }}>
                <Select
                    placeholder="按仪表盘筛选"
                    allowClear
                    style={{ width: 320 }}
                    value={selectDashboardId}
                    onChange={(val) => {
                        setSelectDashboardId(val)
                        setPage(1)
                    }}
                    options={dashBoardsList.map((item: any) => ({
                        label: item.title,
                        value: item.id
                    }))}
                />
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新建图表</Button>
                <Button icon={<ReloadOutlined />} onClick={handleRefresh}>刷新</Button>
                <Button onClick={handleReset}>重置筛选</Button>
            </Space>

            {
                loading ? (
                    // 加载中展示表格骨架屏，与仪表盘管理页保持一致
                    <TableSkeleton rows={6} />
                ) : (
                    <Table<DataType>
                        columns={columns}
                        dataSource={chartsList}
                        rowKey="id"
                        locale={{ emptyText: '暂无图表' }}
                        // scroll={{ y: 55 * 5 }}
                        pagination={{
                            current: page,
                            pageSize: pageSize,
                            total: total,
                            showSizeChanger: true,
                            // 每页条数选项按当前总条数收敛，不再固定 10/20/50/100
                            pageSizeOptions: buildPageSizeOptions(total, pageSize),
                            showTotal: (tot) => `共 ${tot} 条`,
                            onChange: (p, ps) => {
                                setPage(p)
                                setPageSize(ps)
                            }
                        }}
                    />
                )
            }
            <Modal
                title="图表预览"
                closable={{ 'aria-label': 'Custom Close Button' }}
                open={isModalOpen}
                onOk={handleOk}
                onCancel={handleCancel}
            >
                <ChartRender option={options} heights={350} />
            </Modal>
        </div>
    )
}