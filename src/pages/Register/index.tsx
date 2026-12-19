import Star from "../../components/Star.tsx";
import { Button, Form, Input, Spin, message } from 'antd';
import type { FormProps } from 'antd';
import { UserOutlined, LockOutlined, SafetyCertificateOutlined, ReloadOutlined, MailOutlined } from '@ant-design/icons';
import './index.css'
import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authService } from '@/api/auth.ts'
import type { RegisterFieldType } from '@/types'

export function Register() {
    const [form] = Form.useForm();
    // 用 useMessage 拿到带主题上下文的实例，静态 message.xxx 在暗色模式下样式会不对
    const [messageApi, holder] = message.useMessage();
    const [loading, setLoading] = useState(false);
    const [captchaLoading, setCaptchaLoading] = useState(false);
    const [captchaId, setCaptchaId] = useState("");
    const [captchasvg, setCaptchaSvg] = useState("");
    const navigate = useNavigate();

    // 验证码接口
    const init = useCallback(async () => {
        setCaptchaLoading(true);
        try {
            const res = await authService.Captcha()
            // console.log(res, "res1");
            if (res.code == 200) {
                setCaptchaSvg(res.data.svg)
                setCaptchaId(res.data.captchaId)
            }
        } catch {
            messageApi.error("获取验证码失败");
        } finally {
            setCaptchaLoading(false);
        }
    }, [])

    useEffect(() => {
        init();
    }, [init])
    //   注册接口
    const onFinish: FormProps<RegisterFieldType>['onFinish'] = async (values) => {
        // console.log('注册表单值:', values);
        setLoading(true)
        try {
            setLoading(true)
            const { confirmPassword, ...submitData } = values
            const res = await authService.Register({ ...submitData, captchaId })
            // console.log(res, "res2");
            if (res.code == 200) {
                messageApi.success(res.message)
                navigate('/login')
            }
        } catch {
            messageApi.error('注册失败')
            form.resetFields()
            init()
        } finally {
            setLoading(false)
        }
    };
    //    刷新验证码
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
                    {/* ---------------------用户名 */}
                    <Form.Item name="username" rules={[
                        { required: true, message: '请输入用户名' },
                        { min: 1, max: 20, message: '用户名 3-20 个字符' },
                        { pattern: /^[a-zA-Z0-9_]+$/, message: '仅支持字母、数字、下划线' },
                    ]}>
                        <Input prefix={<UserOutlined />} placeholder="用户名" />
                    </Form.Item>
                    {/* ---------------------邮箱（选填） */}
                    <Form.Item name="email" rules={[
                        { type: 'email', message: '邮箱格式不正确' }
                    ]}>
                        <Input prefix={<MailOutlined />} placeholder="邮箱(选填)" />
                    </Form.Item>
                    {/* ---------------------密码 */}
                    <Form.Item name="password" rules={[
                        { required: true, message: '请输入密码' },
                        { min: 6, max: 20, message: '密码长度 8-20 个字符' },
                        { pattern: /[a-zA-Z]/, message: '密码需包含字母' },
                        { pattern: /[0-9]/, message: '密码需包含数字' },
                    ]}>
                        <Input.Password prefix={<LockOutlined />} placeholder="密码" />
                    </Form.Item>
                    {/* ---------------------确认密码，只做校验，不提交后端 */}
                    <Form.Item name="confirmPassword"
                        dependencies={['password']}
                        rules={[
                            { required: true, message: '请确认密码' },
                            ({ getFieldValue }) => ({
                                validator(_, value) {
                                    if (!value || getFieldValue('password') === value) {
                                        return Promise.resolve();
                                    }
                                    return Promise.reject(new Error('两次输入密码不一致!'));
                                },
                            }),
                        ]}>
                        <Input.Password prefix={<LockOutlined />} placeholder="确认密码" />
                    </Form.Item>
                    {/* ---------------------验证码输入框 */}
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
                    {/* ---------------------验证码图片  */}
                    <div className="check">
                        {captchaLoading ? <Spin /> : (<img src={`data:image/svg+xml;base64,${btoa(captchasvg)}`}
                            style={{ width: 300 }}></img>)}
                    </div>

                    <Form.Item>
                        <Button type="primary" htmlType="submit" block loading={loading} >
                            注册
                        </Button>
                    </Form.Item>
                </Form>

                <div className="login-hint">
                    已有账号? <Link to="/login">去登录</Link>
                </div>
            </div>
        </div>
    )
}

export default Register;