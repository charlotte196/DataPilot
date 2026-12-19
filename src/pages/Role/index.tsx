import { roleService } from "@/api/role";
import { useCallback, useEffect, useState } from "react";
import { Button, Table, Space, Popconfirm, message, Typography, Form, Modal, Input, Tag, Checkbox } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import type { RoleItem, PermissionNode } from '@/types';
import TableSkeleton from '@/components/TableSkeleton';

const { Title } = Typography;

export default function RolePage() {
    const [form] = Form.useForm();
    // 用 useMessage 拿到带主题上下文的实例，静态 message.xxx 在暗色模式下样式会不对
    const [messageApi, holder] = message.useMessage();
    const [roleList, setRoleList] = useState<RoleItem[]>([]);
    // 首屏即为加载中，避免进入页面先闪一下空表格
    const [loading, setLoading] = useState(true);

    // 弹窗状态
    const [modalOpen, setModalOpen] = useState(false);
    const [isAdd, setIsAdd] = useState(true);
    const [currentRole, setCurrentRole] = useState<any>(null);

    // 权限弹窗
    const [permModalOpen, setPermModalOpen] = useState(false);
    const [permRoleName, setPermRoleName] = useState("");
    const [permRoleId, setPermRoleId] = useState<number>(0);
    const [checkedPermissionIds, setCheckedPermissionIds] = useState<number[]>([]);
    const [treePermissionList, setTreePermissionList] = useState<PermissionNode[]>([]);

    // 删除确认弹窗
    const [delModalOpen, setDelModalOpen] = useState(false);
    const [delId, setDelId] = useState<number>(0);

    // 加载角色列表
    const init = useCallback(async () => {
        setLoading(true)
        try {
            const res = await roleService.roleList()
            if (res.code === 200) {
                setRoleList(res.data)
            }
        } catch (err) {
            messageApi.error('获取角色列表失败')
        } finally {
            setLoading(false)
        }
    }, [])

    // 获取权限树
    const fetchPermTree = useCallback(async () => {
        try {
            const res = await roleService.getPermissions()
            if (res.code === 200) {
                setTreePermissionList(res.data)
            }
        } catch (err) {
            messageApi.error("加载权限树失败")
        }
    }, [])

    useEffect(() => {
        init()
        fetchPermTree()
    }, [init, fetchPermTree])

    // 打开新增角色弹窗
    const openAddModal = () => {
        setIsAdd(true);
        setCurrentRole(null);
        form.resetFields();
        setModalOpen(true);
    };

    // 打开编辑角色弹窗
    const openEditModal = async (record: any) => {
        setIsAdd(false);
        setCurrentRole(record);
        // 调用详情接口回显
        const res = await roleService.role(record.id)
        if (res.code === 200) {
            form.setFieldsValue(res.data);
        }
        setModalOpen(true);
    };

    // 打开配置权限弹窗
    const openPermModal = async (record: any) => {
        setPermRoleName(record.name);
        setPermRoleId(record.id);
        // 获取角色已有的权限ID
        const res = await roleService.role(record.id)
        if (res.code === 200) {
            setCheckedPermissionIds(res.data.permissionIds ?? [])
        }
        setPermModalOpen(true);
    };

    // 打开删除确认
    const openDelConfirm = (id: number) => {
        setDelId(id)
        setDelModalOpen(true);
    };

    // 新增/编辑角色 确定提交
    const handleModalOk = async () => {
        try {
            const values = await form.validateFields()
            if (isAdd) {
                await roleService.createRole(values)
                messageApi.success("新增角色成功")
            } else {
                await roleService.updateRole(currentRole.id, values)
                messageApi.success("编辑角色成功")
            }
            setModalOpen(false)
            init() // 刷新列表
        } catch (err) {
            messageApi.error("提交失败")
        }
    }

    // 保存权限配置
    const handlePermOk = async () => {
        try {
            await roleService.rolePermissions(permRoleId, { permissionIds: checkedPermissionIds })
            messageApi.success("权限配置成功")
            setPermModalOpen(false)
            init()
        } catch (err) {
            messageApi.error("权限保存失败")
        }
    }

    // 删除角色
    const handleDelOk = async () => {
        try {
            await roleService.delRole(delId)
            messageApi.success("删除成功")
            setDelModalOpen(false)
            init()
        } catch (err) {
            messageApi.error("删除失败")
        }
    }

    // 递归把权限树转为Checkbox需要的options
    const getCheckboxOptions = (list: PermissionNode[]) => {
        return list.map(item => ({
            label: `${item.label} (${item.name})`,
            value: item.id,
        }))
    }

    const columns = [
        {
            title: "序号",
            render: (_: any, __: any, index: number) => index + 1
        },
        {
            title: "角色名称",
            dataIndex: "name",
        },
        {
            title: "编码",
            dataIndex: "code",
        },
        {
            title: "描述",
            dataIndex: "description",
        },
        {
            title: "用户数",
            dataIndex: "userCount",
        },
        {
            title: "状态",
            dataIndex: "status",
            render: () => (
                <Tag color="green">启用</Tag>
            )
        },
        {
            title: "操作",
            render: (_: any, record: any) => (
                <Space size="small">
                    <Button type="link" onClick={() => openEditModal(record)}>编辑</Button>
                    <Button type="link" onClick={() => openPermModal(record)}>配置权限</Button>
                    <Popconfirm
                        title="确认删除该角色？"
                        onConfirm={() => openDelConfirm(record.id)}
                        okText="确定"
                        cancelText="取消"
                    >
                        <Button type="link" danger>删除</Button>
                    </Popconfirm>
                </Space>
            )
        }
    ];

    return (
        <div style={{ padding: 12 }}>
            {holder}
            <Title level={4} style={{ margin: '0 0 16px' }}>🔐角色权限管理</Title>
            <Button type="primary" icon={<PlusOutlined />} onClick={openAddModal} style={{ marginBottom: 16 }}>
                添加角色
            </Button>

            {
                loading ? (
                    // 加载中展示表格骨架屏，与其他列表页保持一致
                    <TableSkeleton rows={6} />
                ) : (
                    <Table
                        rowKey="id"
                        columns={columns}
                        dataSource={roleList}
                    />
                )
            }

            {/* 添加/编辑角色弹窗 */}
            <Modal
                open={modalOpen}
                title={isAdd ? "添加角色" : "编辑角色"}
                onCancel={() => setModalOpen(false)}
                mask={{ closable: false }}
                onOk={handleModalOk}
            >
                <Form form={form} layout="vertical">
                    <Form.Item name="name" label="角色名称" rules={[{ required: true, message: "请输入角色名称" }]}>
                        <Input placeholder="如：数据分析师" />
                    </Form.Item>
                    <Form.Item name="code" label="角色编码" rules={[{ required: true, message: "请输入角色编码" }]}
                        help="唯一标识，如 analyst。创建后不可修改">
                        <Input placeholder="如：analyst" disabled={!isAdd} />
                    </Form.Item>
                    <Form.Item name="description" label="描述">
                        <Input.TextArea placeholder="角色描述" />
                    </Form.Item>
                </Form>
            </Modal>

            {/* 配置权限弹窗 */}
            <Modal
                open={permModalOpen}
                title={`配置权限 - ${permRoleName}`}
                onCancel={() => setPermModalOpen(false)}
                mask={{ closable: false }}
                onOk={handlePermOk}
            >
                <Checkbox.Group
                    value={checkedPermissionIds}
                    onChange={(vals) => setCheckedPermissionIds(vals as number[])}
                    options={getCheckboxOptions(treePermissionList)}
                />
            </Modal>

            {/* 删除提示弹窗 */}
            <Modal
                open={delModalOpen}
                title="提示"
                onCancel={() => setDelModalOpen(false)}
                mask={{ closable: false }}
                onOk={handleDelOk}
            >
                <p>确认删除该角色？</p>
            </Modal>
        </div>
    )
}