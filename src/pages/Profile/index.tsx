import { useEffect, useState, useCallback } from 'react';
import { Card, Avatar, Descriptions, Button, Space, Tag, message, Modal, Form, Input } from 'antd';
import { UserOutlined, LockOutlined, LogoutOutlined } from '@ant-design/icons';
import { useDispatch } from 'react-redux';
import { authService } from '@/api/auth';
import { usersService } from '@/api/users';
import { logout } from '@/store/slice/authSlice';

interface UserInfo {
  id: number;
  username: string;
  email: string;
  avatar: string;
  status: number;
  role: {
    id: number;
    name: string;
    code: string;
  };
  lastLogin: string;
  createdAt: string;
  updatedAt: string;
}

export default function ProfilePage() {
  const dispatch = useDispatch();
  // 用 useMessage 拿到带主题上下文的实例，静态 message.xxx 在暗色模式下样式会不对
  const [messageApi, holder] = message.useMessage();
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [subLoading, setSubLoading] = useState(false);
  const [form] = Form.useForm();

  // 获取当前用户信息
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authService.Me();
      if (res.code === 200) {
        setUserInfo(res.data);
      }
    } catch (err) {
      messageApi.error('获取用户信息失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // 退出登录 和MainLayout逻辑完全一致
  const handleLogout = () => {
    dispatch(logout());
  };

  // 修改密码 仅按钮占位
  const handleChangePwd = () => {
    form.resetFields();
    setPwdModalOpen(true);
  };
  // 提交修改密码
  const submitPwd = async () => {
    try {
      const values = await form.validateFields();
      setSubLoading(true);
      // 接口只需要传password字段
      const res = await usersService.changeUser(userInfo!.id, {
        password: values.newPwd
      })
      if (res.code === 200) {
        messageApi.success('密码修改成功！')
        setPwdModalOpen(false)
      }
    } catch (err) {
      // console.error(err)
    } finally {
      setSubLoading(false)
    }
  }

  return (
    <>
      {holder}
      <Card loading={loading} style={{ maxWidth: 850 }}>
      {/* 头像+用户名 */}
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <Avatar
          size={88}
          src={userInfo?.avatar || undefined}
          icon={<UserOutlined />}
        />
        <div style={{ fontSize: 18, fontWeight: 500, marginTop: 10 }}>
          {userInfo?.username}
        </div>
        <Tag color="red" style={{ marginTop: 4 }}>
          {userInfo?.role?.name}
        </Tag>
      </div>

      <Descriptions column={1} bordered>
        <Descriptions.Item label="用户名">{userInfo?.username ?? '-'}</Descriptions.Item>
        <Descriptions.Item label="邮箱">{userInfo?.email ?? '-'}</Descriptions.Item>
        <Descriptions.Item label="角色">{userInfo?.role?.name ?? '-'}</Descriptions.Item>
        <Descriptions.Item label="状态">
          {userInfo?.status === 1 ? <Tag color="green">启用</Tag> : <Tag color="red">禁用</Tag>}
        </Descriptions.Item>
        <Descriptions.Item label="最后登录">{userInfo?.lastLogin?.slice(0, 19) ?? '-'}</Descriptions.Item>
        <Descriptions.Item label="注册时间">{userInfo?.createdAt?.slice(0, 19) ?? '-'}</Descriptions.Item>
      </Descriptions>

      <Space style={{ marginTop: 24 }}>
        <Button icon={<LockOutlined />} onClick={handleChangePwd}>修改密码</Button>
        <Button danger icon={<LogoutOutlined />} onClick={handleLogout}>退出登录</Button>
      </Space>
      {/* 修改密码弹窗 */}
      <Modal
        title="修改密码"
        open={pwdModalOpen}
        onCancel={() => setPwdModalOpen(false)}
        confirmLoading={subLoading}
        onOk={submitPwd}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="newPwd"
            label="新密码"
            rules={[{ required: true, message: '请输入新密码' }, { min: 6, message: '密码至少6位' }]}
          >
            <Input.Password placeholder="请输入新密码" />
          </Form.Item>
          <Form.Item
            name="confirmPwd"
            label="确认密码"
            rules={[
              { required: true, message: '请再次输入新密码' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPwd') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('两次输入密码不一致'));
                }
              })
            ]}
          >
            <Input.Password placeholder="再次输入新密码" />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
    </>
  );
}