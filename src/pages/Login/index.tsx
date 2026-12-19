import Star from "../../components/Star.tsx";
import { Button, Form, Input, Spin, message } from 'antd';
import type { FormProps } from 'antd';
import { UserOutlined, LockOutlined, SafetyCertificateOutlined, ReloadOutlined } from '@ant-design/icons';
import './index.css'
import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authService } from '@/api/auth.ts'
import type { FieldType } from '@/types'
import { setInfo } from '@/store/slice/authSlice.tsx'
import { useDispatch } from "react-redux";

function Login() {
  const [form] = Form.useForm();
  // 用 useMessage 拿到带主题上下文的实例，静态 message.xxx 在暗色模式下样式会不对
  const [messageApi, holder] = message.useMessage();
  const [loading, setLoading] = useState(false);
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const [captchaId, setCaptchaId] = useState("");
  const [captchasvg, setCaptchaSvg] = useState("");
  const dispatch = useDispatch();
  const navigate = useNavigate();
  // 验证码接口
  const init = useCallback(async () => {
    setCaptchaLoading(true);
    try {
      const res = await authService.Captcha()
      // 拿不到 svg 时清空并提示，避免拼出非法 data URI 变成一张裂图
      if (res.code == 200 && res.data?.svg) {
        setCaptchaSvg(res.data.svg)
        setCaptchaId(res.data.captchaId)
      } else {
        setCaptchaSvg("")
        setCaptchaId("")
        messageApi.error('验证码加载失败，请点击右侧刷新重试')
      }
    } catch {
      setCaptchaSvg("")
      setCaptchaId("")
      messageApi.error('验证码加载失败，请检查网络或接口地址')
    } finally {
      setCaptchaLoading(false);
    }
  }, [])
  // 登录接口
  useEffect(() => {
    init();
  }, [init])
  const onFinish: FormProps<FieldType>['onFinish'] = async (values) => {
    // console.log('Success:', values);
    try {
      setLoading(true)
      const res = await authService.Login({ ...values, captchaId })
      // console.log(res, "res2");
      if (res.code == 200) {
        messageApi.success(res.message)
        dispatch(setInfo({ token: res.data.token, user: res.data.user }))
        navigate('/')
      }
    } catch {
      messageApi.error('登录失败')
      form.resetFields()
      init()
    }finally {
    setLoading(false)
  }
  };
  const handleRefresh = () => {
    init();
  }

  return (
    <div className="login-container">
      {holder}
      <Star />
      <div className="login-card">
        <h1 className="login-logo">DataPilot</h1>
        <p className="login-subtitle">智慧城市数据驾驶舱</p>

        <Form form={form} size="large" autoComplete="off"
          onFinish={onFinish}
          style={{ maxWidth: 300, width: "100%" }} >

          <Form.Item name="username" rules={[
            { required: true, message: '请输入用户名' },
            { min: 1, max: 20, message: '用户名 3-20 个字符' },
            { pattern: /^[a-zA-Z0-9_]+$/, message: '仅支持字母、数字、下划线' },
          ]}>
            <Input prefix={<UserOutlined />} placeholder="用户名" />
          </Form.Item>

          <Form.Item name="password" rules={[
            { required: true, message: '请输入密码' },
            { min: 6, max: 20, message: '密码长度 8-20 个字符' },
            { pattern: /[a-zA-Z]/, message: '密码需包含字母' },
            { pattern: /[0-9]/, message: '密码需包含数字' },
          ]}>
            <Input.Password prefix={<LockOutlined />} placeholder="密码" />
          </Form.Item>

          <Form.Item name="captchaCode" rules={[
            { required: true, message: '请输入验证码' },
            { min: 4, max: 6, message: '验证码为 4 位' },
          ]}>
            <Input
              prefix={<SafetyCertificateOutlined />}
              placeholder="验证码"
              maxLength={4}
              suffix={
                <span style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                  <ReloadOutlined spin={captchaLoading} onClick={handleRefresh} />
                </span>
              }
            />
          </Form.Item>
          {/* 验证码图片  */}
          <div className="check">
            {captchaLoading ? <Spin /> : captchasvg ? (
              <img src={`data:image/svg+xml;base64,${btoa(captchasvg)}`} style={{ width: 300 }}></img>
            ) : (
              <span style={{ color: '#999' }}>验证码加载失败，点击右侧刷新</span>
            )}
          </div>

          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading} >
              登录
            </Button>
          </Form.Item>
        </Form>

        <div className="login-hint">
          还没有账号? <Link to="/register">去注册</Link>
        </div>
      </div>
    </div>
  )
}
export default Login;