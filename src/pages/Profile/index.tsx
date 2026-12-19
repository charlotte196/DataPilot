import { useEffect, useState, useCallback } from 'react';
import { Card, Avatar, Descriptions, Button, Space, Tag, message, Modal, Form, Input, Upload, theme } from 'antd';
import { UserOutlined, LockOutlined, LogoutOutlined, CameraOutlined, UploadOutlined } from '@ant-design/icons';
import { useDispatch, useSelector } from 'react-redux';
import { authService } from '@/api/auth';
import { usersService } from '@/api/users';
import { logout, setInfo } from '@/store/slice/authSlice';
import type { RootState } from '@/store';
import type { UserItem } from '@/types';

export default function ProfilePage() {
  const dispatch = useDispatch();
  const { token } = theme.useToken();
  const authToken = useSelector((state: RootState) => state.auth.token);
  // 用 useMessage 拿到带主题上下文的实例，静态 message.xxx 在暗色模式下样式会不对
  const [messageApi, holder] = message.useMessage();
  const [userInfo, setUserInfo] = useState<UserItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [subLoading, setSubLoading] = useState(false);
  // 头像相关
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [avatarHover, setAvatarHover] = useState(false);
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

  // 打开更换头像弹窗，回填当前头像
  const handleOpenAvatar = () => {
    setAvatarUrl(userInfo?.avatar ?? '');
    setAvatarModalOpen(true);
  };
  // 提交新头像：先同步到后端，再更新本地与头部头像
  const submitAvatar = async () => {
    if (!avatarUrl) {
      messageApi.warning('请先选择要上传的头像图片');
      return;
    }
    try {
      setAvatarSaving(true);
      const res = await usersService.changeUser(userInfo!.id, {
        username: userInfo!.username,
        email: userInfo!.email,
        avatar: avatarUrl,
        roleId: userInfo!.role?.id
      });
      if (res.code === 200) {
        const nextUser = { ...userInfo!, avatar: avatarUrl };
        setUserInfo(nextUser);
        // 同步 redux，让右上角头像即时刷新
        dispatch(setInfo({ token: authToken, user: nextUser }));
        messageApi.success('头像更新成功');
        setAvatarModalOpen(false);
      }
    } catch (err) {
      messageApi.error('头像更新失败，请稍后重试');
    } finally {
      setAvatarSaving(false);
    }
  };

  return (
    <>
      {holder}
      <Card loading={loading} style={{ maxWidth: 850 }}>
      {/* 头像+用户名 */}
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <div
          onClick={handleOpenAvatar}
          onMouseEnter={() => setAvatarHover(true)}
          onMouseLeave={() => setAvatarHover(false)}
          style={{
            position: 'relative',
            width: 88,
            height: 88,
            margin: '0 auto',
            borderRadius: '50%',
            overflow: 'hidden',
            cursor: 'pointer'
          }}
        >
          <Avatar
            size={88}
            src={userInfo?.avatar || undefined}
            icon={<UserOutlined />}
          />
          {/* hover 遮罩提示可点击更换 */}
          {avatarHover && (
            <div style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
              background: token.colorBgMask,
              color: '#fff',
              fontSize: 12
            }}>
              <CameraOutlined style={{ fontSize: 18 }} />
              更换头像
            </div>
          )}
        </div>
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
      {/* 更换头像弹窗 */}
      <Modal
        title="更换头像"
        open={avatarModalOpen}
        onCancel={() => setAvatarModalOpen(false)}
        confirmLoading={avatarSaving}
        onOk={submitAvatar}
        okText="保存"
        width={360}
      >
        <div style={{ textAlign: 'center', padding: '8px 0' }}>
          <Avatar size={120} src={avatarUrl || undefined} icon={<UserOutlined />} />
          <div style={{ marginTop: 16 }}>
            <Upload
              accept="image/*"
              showUploadList={false}
              customRequest={async ({ file, onSuccess, onError }) => {
                const formData = new FormData();
                formData.append('file', file);
                try {
                  const res = await usersService.upUserAvatar(formData);
                  if (res.code === 200) {
                    setAvatarUrl(res.data.url);
                    onSuccess?.(res);
                  }
                } catch (err) {
                  messageApi.error('图片上传失败，请稍后重试');
                  onError?.(err as Error);
                }
              }}
            >
              <Button icon={<UploadOutlined />}>选择图片</Button>
            </Upload>
          </div>
          <div style={{ marginTop: 8, color: token.colorTextSecondary, fontSize: 12 }}>
            支持 jpg / png 等常见图片格式，上传后点击保存生效
          </div>
        </div>
      </Modal>
    </Card>
    </>
  );
}