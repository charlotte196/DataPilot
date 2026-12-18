import { usersService } from "@/api/users";
import { roleService } from "@/api/role";
import { useCallback, useEffect, useState } from "react";
import { Button, Table, Input, Select, Space, Switch, Popconfirm, message, Typography, Avatar, Tag, Form, Modal, Upload } from 'antd';
import { SearchOutlined, ReloadOutlined, PlusOutlined, UserOutlined, UploadOutlined } from '@ant-design/icons';
import type { TableProps } from 'antd/es/table';
import type { UserItem, RoleItem } from "@/types";
import { formatDate } from "@/utils/formatTime";

const { Title } = Typography;

export default function UserPage() {
    const [searchForm] = Form.useForm();
    const [modalForm] = Form.useForm();
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(8)
    const [userList, setUserList] = useState<UserItem[]>([])
    const [roleList, setRoleList] = useState<RoleItem[]>([])
    const [total, setTotal] = useState(0)
    const [loading, setLoading] = useState(false)
    const [messageApi, holder] = message.useMessage();
    const [modalOpen, setModalOpen] = useState(false)
    const [isAdd, setIsAdd] = useState(true) // true添加用户 false编辑用户
    const [id, setId] = useState(0)

    const init = useCallback(async (searchValues?: any) => {
        setLoading(true)
        try {
            let { data } = await usersService.userList({
                page, pageSize,
                ...searchValues
            })
            setUserList(data.list)
            setTotal(data.total)
            console.log(data, 'data1');
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }, [page, pageSize])

    const roleMain = useCallback(async () => {
        let { data } = await roleService.roleList()
        setRoleList(data)
        console.log(data, 'data2');
    }, [])

    useEffect(() => {
        init()
    }, [init])

    useEffect(() => {
        roleMain()
    }, [roleMain])

    // 分页切换
    const handleTableChange: TableProps<any>['onChange'] = (pagination) => {
        setPage(pagination.current || 1)
        setPageSize(pagination.pageSize || 8)
    }

    // 查询：用 form.getFieldsValue() 获取表单值，和截图代码一致
    const handleSearch = () => {
        const val = searchForm.getFieldsValue();
        console.log(val, '表单');
        setPage(1);
        init(val);
    }
    // 重置
    const handleReset = () => {
        searchForm.resetFields();
        setPage(1);
        init();
    }
    const handleStaus = async (val: boolean, record: UserItem) => {
        console.log(val, record, "111");
        const switchVal = val == true ? 1 : 0
        await usersService.changeUserStatus(record.id, switchVal)
        init()
    }
    const handleResetPwd = async (val: number) => {
        let res = await usersService.resetPassword(val)
        console.log(res, "res");
    }
    const handleDelPwd = async (val: number) => {
        let res = await usersService.delPassword(val)
        console.log(res, "res");
        messageApi.success('删除用户成功');
        init()
    }

    // 打开【添加用户弹窗】
    const openAddModal = () => {
        setIsAdd(true)
        modalForm.resetFields()
        setId(0)
        setModalOpen(true)
    }
    // 打开【编辑用户弹窗】
    const openEditModal = (record: UserItem) => {
        console.log('编辑的record头像', record.avatar)
        setIsAdd(false)
        modalForm.setFieldsValue(record)
        // setAvatar(record.avatar)
        setModalOpen(true)
        setId(record.id)
    }
    // 弹窗确定（仅占位，不写接口）
    const handleModalOk = async () => {
        try {
            const values = await modalForm.validateFields();
            // values里面自动包含 avatar！
            if (isAdd) {
                await usersService.createUser(values);
                messageApi.success('新增用户成功');
            } else {
                await usersService.changeUser(id, values);
                messageApi.success('编辑用户成功');
            }
            setModalOpen(false);
            init();
        } catch (err) {
            console.log('提交失败', err);
        }
    };

    const columns = [
        {
            title: '序号',
            render: (_: any, __: any, index: number) => {
                return (page - 1) * pageSize + index + 1
            }
        },
        {
            title: 'ID',
            dataIndex: 'id',
        },
        {
            title: '头像',
            dataIndex: 'avatar',
            render: (avatar: string) => {
                if (avatar) {
                    return <img src={avatar} style={{ width: 32, height: 32, borderRadius: '50%' }} alt="avatar" />
                }
                return <Avatar size={32} icon={<UserOutlined />} />
            }
        },
        {
            title: '用户名',
            dataIndex: 'username',
        },
        {
            title: '邮箱',
            dataIndex: 'email',
            render: (val: string) => val || '-'
        },
        {
            title: '角色',
            dataIndex: 'role',
            render: (val: RoleItem) => (<Tag color='blue'>{val.name}</Tag>)
        },
        {
            title: '状态',
            dataIndex: 'status',
            render: (val: number, record: UserItem) => <Switch checked={val == 1 ? true : false}
                onChange={(val) => handleStaus(val, record)} />
        },
        {
            title: '最后登录',
            dataIndex: 'lastLogin',
            render: (val: string) => formatDate(val) || '-'
        },
        {
            title: '创建时间',
            dataIndex: 'createdAt',
            render: (val: string) => formatDate(val) || '-'
        },
        {
            title: '操作',
            render: (_: any, record: any) => (
                <Space size="small">
                    <Button type="link" onClick={() => openEditModal(record)}>编辑</Button>
                    <Popconfirm title={`确认重置${record.username}的密码？`} description="系统将随机生成八位随机密码"
                        onConfirm={() => handleResetPwd(record.id)}>
                        <Button type="link" >重置密码</Button>
                    </Popconfirm>
                    <Popconfirm title={`确认删除${record.username}？`} description="删除后将不可恢复"
                        onConfirm={() => handleDelPwd(record.id)}>
                        <Button type="link" danger>删除</Button>
                    </Popconfirm>
                </Space>
            )
        }
    ]

    return (
        <div style={{ padding: 12 }}>
            {holder}
            <Title level={4} style={{ margin: '0 0 16px' }}>用户管理</Title>
            {/* 搜索表单 */}
            <Form form={searchForm} layout="inline" style={{ marginBottom: 16 }}>
                <Form.Item name="username">
                    <Input placeholder="用户名" style={{ width: 140 }} />
                </Form.Item>
                <Form.Item name="status">
                    <Select placeholder="状态" style={{ width: 100 }} options={[
                        { value: 1, label: '启用' },
                        { value: 0, label: '禁用' }
                    ]} />
                </Form.Item>
                <Form.Item name="roleId">
                    <Select placeholder="角色" style={{ width: 120 }} options={roleList.map(item => ({
                        value: item.id,
                        label: item.name
                    }))} />
                </Form.Item>
                <Form.Item>
                    <Space>
                        <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>查询</Button>
                        <Button icon={<ReloadOutlined />} onClick={handleReset}>重置</Button>
                        <Button type="primary" icon={<PlusOutlined />} onClick={openAddModal}>添加用户</Button>
                    </Space>
                </Form.Item>
            </Form>

            <Table
                rowKey="id"
                loading={loading}
                columns={columns}
                dataSource={userList}
                pagination={{
                    current: page,
                    pageSize,
                    total: total,
                    showSizeChanger: true
                }}
                onChange={handleTableChange}
            />

            {/* =========弹窗【添加/编辑用户】========= */}
            <Modal
                open={modalOpen}
                title={isAdd ? "添加用户" : "编辑用户"}
                onCancel={() => setModalOpen(false)}
                onOk={handleModalOk}
                mask={{ closable: false }}
            >
                <Form form={modalForm} layout="vertical">
                    <Form.Item name="username" label="用户名" rules={[{ required: true, message: '请输入用户名' }]}>
                        <Input placeholder="请输入用户名" />
                    </Form.Item>
                    {/* 添加模式才显示密码项 */}
                    {isAdd && (
                        <Form.Item name="password" label="密码" rules={[
                            { required: true, message: '请输入密码' },
                            { min: 8, max: 20, message: '密码长度 8-20 个字符' },
                            { pattern: /[a-zA-Z]/, message: '密码需包含字母' },
                            { pattern: /[0-9]/, message: '密码需包含数字' },
                        ]}>
                            <Input.Password placeholder="请输入密码" />
                        </Form.Item>
                    )}
                    <Form.Item name="email" label="邮箱">
                        <Input placeholder="请输入邮箱" />
                    </Form.Item>
                    <Form.Item label="头像" name="avatar">
                        <Space>
                            <Avatar size={48} src={modalForm.getFieldValue('avatar')} icon={<UserOutlined />} />
                            <Upload
                                accept="image/*"
                                customRequest={async ({ file ,onSuccess}) => {
                                    const formData = new FormData();
                                    formData.append('file', file);
                                    const res = await usersService.upUserAvatar(formData);
                                    console.log('上传结果', res);
                                    if (res.code === 200) {
                                        modalForm.setFieldsValue({ avatar: res.data.url });
                                        onSuccess?.(res);
                                    }
                                }}
                            >
                                <Button icon={<UploadOutlined />}>上传头像</Button>
                            </Upload>
                        </Space>
                    </Form.Item>
                    <Form.Item name="roleId" label="角色" rules={[{ required: true, message: '请选择角色' }]}>
                        <Select placeholder="请选择角色" options={roleList.map(item => ({
                            value: item.id,
                            label: item.name
                        }))} />
                    </Form.Item>
                    {/* 编辑模式才显示状态下拉 */}
                    {!isAdd && (
                        <Form.Item name="status" label="状态">
                            <Select options={[
                                { value: 1, label: '启用' },
                                { value: 0, label: '禁用' }
                            ]} />
                        </Form.Item>
                    )}
                </Form>
            </Modal>
        </div>
    )
}