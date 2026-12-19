import { Button, Space, Typography, Empty, Col, Row, Card, Avatar, message, Popconfirm, Skeleton, Modal, Form, Input, Select } from 'antd';
import { dashBoardListService } from '@/api/dashBoardList'
import {
    PlusOutlined, ReloadOutlined, PlusCircleOutlined, EditOutlined, CopyOutlined, DeleteOutlined, DashboardOutlined
} from '@ant-design/icons';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Dashboard } from '@/types';

const { Title } = Typography;
const { Meta } = Card;

export default function Dashboards() {
    const [messageApi, holder] = message.useMessage();
    const [loading, setLoading] = useState(true)
    const navigate = useNavigate()
    const [dashBoards, setDashBoards] = useState<Dashboard[]>([])
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [form] = Form.useForm();
    const [editId, setEditId] = useState<number | null>(null);
    const fetchList = useCallback(async () => {
        setLoading(true)
        try {
            const result = await dashBoardListService.dashBoardsList({
                page: 1,
                pageSize: 20
            })
            // console.log(result);
            setDashBoards(result?.data?.list)
        } catch (err) {
            // console.error('获取仪表盘列表失败', err)
        } finally {
            setLoading(false)
        }
    }, [])
    useEffect(() => {
        fetchList()
    }, [fetchList])
    // 添加仪表盘弹框
    const showModal = () => {
        setEditId(null);
        form.resetFields();
        setIsModalOpen(true);
    };

    // 修改仪表盘
    const handleChange = (val: Dashboard) => {
        setEditId(val.id);
        // 表单回填，后端字段 bgTheme
        form.setFieldsValue({
            title: val.title,
            description: val.description,
            bgTheme: val.bgTheme
        })
        setIsModalOpen(true);
    }

    // 确定：调用新建接口
    const handleOk = async () => {
        try {
            const values = await form.validateFields();
            // 后端要求字段 bgTheme，layout传空数组
            const submitData = {
                title: values.title,
                description: values.description,
                bgTheme: values.bgTheme,
                layout: []
            }
            if (editId !== null) {
                // 编辑模式 PUT
                await dashBoardListService.editDashBoards(editId, submitData);
                messageApi.success('编辑仪表盘成功');
            } else {
                // 新增模式 POST
                await dashBoardListService.addDashBoards(submitData);
                messageApi.success('新建仪表盘成功');
            }

            setIsModalOpen(false);
            form.resetFields();
            fetchList();
        } catch (err) {
            // console.log('提交失败', err);
        }
    };

    const handleCanceled = () => {
        setIsModalOpen(false);
        setEditId(null);
    };
    //详情
    const handleDetail = (id: number) => {
        navigate(`/dashboards/${id}`)
    }
    // 添加图表
    const handleAdd = (id: number) => {
        // console.log(id, "id");
        navigate(`/chart/add?dashboardId=${id}`)
    }

    // 克隆仪表盘
    const handleClone = async (id: number) => {
        try {
            await dashBoardListService.cloneInfo(id);
            messageApi.success('克隆成功')
            fetchList();
        } catch (err) {
            // console.log(err);
            messageApi.error('克隆失败')
        }
    }
    // 删除仪表盘
    const handleDelete = async (id: number) => {
        try {
            await dashBoardListService.deleteInfo(id);
            messageApi.success('删除成功');
            fetchList();
        } catch (err) {
            // console.log(err);
            messageApi.error('删除失败');
        }
    }
    // 用户点取消弹窗
    const handleCancel = () => {
        messageApi.info('已取消删除')
    };

    return (
        <div >
            {holder}
            <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <Title level={4} style={{ margin: 0 }}>仪表盘管理</Title>
                    <Space>
                        <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
                        <Button type="primary" icon={<PlusOutlined />} onClick={showModal}>
                            新建仪表盘
                        </Button>
                    </Space>
                </div>
                <Modal
                    title={editId ? "编辑仪表盘" : "新建仪表盘"}
                    open={isModalOpen}
                    width={480}
                    onOk={handleOk}
                    onCancel={handleCanceled}
                    okText="确定"
                    cancelText="取消"
                >
                    <Form
                        form={form}
                        layout="vertical"
                        initialValues={{ bgTheme: 'light' }}
                    >
                        <Form.Item
                            name="title"
                            label="标题"
                            rules={[{ required: true, message: '请输入仪表盘标题' }]}
                        >
                            <Input placeholder="仪表盘名称" />
                        </Form.Item>

                        <Form.Item
                            name="description"
                            label="描述"
                        >
                            <Input.TextArea rows={3} placeholder="仪表盘描述说明" />
                        </Form.Item>

                        <Form.Item
                            name="bgTheme"
                            label="主题"
                        >
                            <Select
                                placeholder="请选择主题"
                                options={[
                                    { value: 'light', label: '浅色主题' },
                                    { value: 'dark', label: '深色主题' }
                                ]}
                            />
                        </Form.Item>
                    </Form>
                </Modal>
                {
                    loading ? (
                        // 加载中展示卡片骨架屏，避免转圈和空态同时出现
                        <Row gutter={[16, 16]}>
                            {
                                Array.from({ length: 3 }).map((_, idx) => (
                                    <Col key={idx} xl={8} lg={8} md={12} xs={24}>
                                        <Card>
                                            <Skeleton active avatar paragraph={{ rows: 2 }} />
                                        </Card>
                                    </Col>
                                ))
                            }
                        </Row>
                    ) : dashBoards.length === 0 ? (
                        <div><Empty description="暂无仪表盘" /></div>
                    ) : (
                        <Row gutter={[16, 16]}>
                            {
                                dashBoards.map(item => (
                                    <Col key={item.id} xl={8} lg={8} md={12} xs={24}>
                                        {/* 移除Card的onClick、hoverable！！ */}
                                        <Card
                                            actions={[
                                                <Button
                                                    onClick={() => handleAdd(item.id)}
                                                    type="text"
                                                    icon={<PlusCircleOutlined />}
                                                >添加图表</Button>,
                                                <Button
                                                    onClick={() => handleChange(item)}
                                                    type="text"
                                                    icon={<EditOutlined />}
                                                >编辑</Button>,
                                                <Button
                                                    onClick={() => handleClone(item.id)}
                                                    type="text"
                                                    icon={<CopyOutlined />}
                                                >克隆</Button>,
                                                <Popconfirm
                                                    title="删除提示"
                                                    description="确认是否删除吗?"
                                                    onConfirm={() => handleDelete(item.id)}
                                                    onCancel={handleCancel}
                                                    okText="确定"
                                                    cancelText="取消"
                                                >
                                                    <Button
                                                        type="text"
                                                        danger
                                                        icon={<DeleteOutlined />}
                                                    >删除</Button>
                                                </Popconfirm>
                                            ]}
                                        >
                                            {/* 跳转点击只作用在Meta头像标题区域 */}
                                            <div onClick={() => handleDetail(item.id)} style={{ cursor: 'pointer' }}>
                                                <Meta
                                                    avatar={
                                                        <Avatar icon={<DashboardOutlined />}
                                                            style={{ color: '#1677ff', backgroundColor: '#e8f3ff' }} />
                                                    }
                                                    title={item.title}
                                                    description={item.description}
                                                />
                                            </div>
                                        </Card>
                                    </Col>
                                ))
                            }
                        </Row>
                    )
                }</>
        </div>
    )
}