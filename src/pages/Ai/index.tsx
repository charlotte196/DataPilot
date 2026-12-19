import { useEffect, useRef, useState } from "react";
import { UserOutlined, DeepSeekFilled, SendOutlined, ClearOutlined, SettingOutlined, StopOutlined } from '@ant-design/icons';
import { Avatar, Space, Input, Button, Tooltip, Form, Modal, message, theme } from 'antd';
import { useSelector } from "react-redux";
import ReactMarkdown from 'react-markdown'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'

// 与 axios 共用同一套接口前缀，切换后端地址时只需改一处环境变量
const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'

// 闪烁方块 Loading 组件
const AiLoadingBlock = () => {
    return (
        <div style={{ display: 'flex', gap: '4px', alignItems: 'center', height: 24 }}>
            <span style={{
                width: 6, height: 16, backgroundColor: '#1677ff',
                animation: 'blink 1s infinite ease-in-out', animationDelay: '0s'
            }}></span>
            <span style={{
                width: 6, height: 16, backgroundColor: '#1677ff',
                animation: 'blink 1s infinite ease-in-out', animationDelay: '0.2s'
            }}></span>
            <span style={{
                width: 6, height: 16, backgroundColor: '#1677ff',
                animation: 'blink 1s infinite ease-in-out', animationDelay: '0.4s'
            }}></span>
            <style>{`
        @keyframes blink {
          0%,100% { opacity: 0.3; transform: scaleY(0.6); }
          50% { opacity: 1; transform: scaleY(1); }
        }
      `}</style>
        </div>
    )
}

interface AiMessage {
    id: number
    role: string
    content: string
    streaming?: boolean
    // 被用户主动打断的回复，内容保留但需要标注未完成
    interrupted?: boolean
}

export default function AIPage() {
    const token = useSelector((state: any) => state.auth.token)
    const user = useSelector((state: any) => state.auth.user)
    // 用 useMessage 拿到带主题上下文的实例，静态 message.xxx 在暗色模式下样式会不对
    const [messageApi, holder] = message.useMessage()
    const { token: themeToken } = theme.useToken();
    const getConfig = () => {
        return JSON.parse(localStorage.getItem("ai_config") || '{}')
    }
    const [openModal, setOpenModal] = useState(false)
    // 是否已配置 AI Key，用于头部状态展示
    const [hasKey, setHasKey] = useState(() => Boolean(getConfig().aiKey))
    const [form] = Form.useForm()
    const contentRef = useRef<HTMLDivElement>(null)
    const [messageMain, setMessageMain] = useState<AiMessage[]>([
        {
            id: 1,
            role: "assistant",
            content: "你好！我是 **DataPilot AI 助手** 🤖\n\n💡 当前运行在**本地智能模式**（未配置 AI Key），数据查询为真实数据库查询，闲聊回复为规则匹配。\n\n我可以查询真实的智慧城市数据：\n\n📊 **概览** — 城市运行 KPI\n🚗 **交通排行** — 拥堵指数排名\n🌿 **天气** — 各城市天气\n🏥 **设施** — 公共设施统计\n🚨 **事件** — 最新城市事件\n📍 **城市名** — 查询具体城市\n\n直接输入关键词即可 👇\n\n> 如需大模型对话，点击右上角 ⚙️ 配置自己的 API Key"
        }
    ])
    const [inputValue, setInputValue] = useState("")
    // 当前正在进行中的流式请求，用于打断上一轮生成
    const controllerRef = useRef<AbortController | null>(null)
    // 是否有回复正在生成，用于展示"停止"按钮
    const isStreaming = messageMain.some(item => item.streaming)
    // 组件卸载时中止未完成的流，避免残留请求继续写入
    useEffect(() => () => {
        controllerRef.current?.abort()
    }, [])
    useEffect(() => {
        contentRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messageMain])
    // 打开弹窗时读取本地缓存回填表单
    const handleOpenModal = () => {
        const cfg = getConfig()
        form.setFieldsValue({
            aiKey: cfg.aiKey || '',
            baseUrl: cfg.baseUrl || 'https://api.deepseek.com',
            modelName: cfg.modelName || 'deepseek-v4-flash'
        })
        setOpenModal(true)
    }

    // 保存配置到localStorage
    const handleSaveConfig = () => {
        form.validateFields().then(values => {
            localStorage.setItem("ai_config", JSON.stringify(values))
            setHasKey(Boolean(values.aiKey))
            messageApi.success("保存并生效")
            setOpenModal(false)
        }).catch(err => {
            // console.log(err)
        })
    }

    // 清理流式回复：去掉 undefined 占位、DSML/tool_call/ds_safety 标签、裸露的 query_data 调用
    const cleanContent = (raw: string) => {
        return raw
            .replaceAll('undefined', '')
            .replace(/<[^>]*DSML[^>]*>/g, '')
            .replace(/query_data\s*\([^)]*\)/g, '')
            // 工具调用块整体丢弃，兼容 <tool_call> 与 <tool_calls> 两种写法
            .replace(/<tool_calls?>[\s\S]*?<\/tool_calls?>/g, '')
            // 标签还没闭合（流式过程中）时，把后面的残片一并丢弃，避免漏出半截标记
            .replace(/<tool_calls?>[\s\S]*$/g, '')
            // 兜底清掉孤立的开/闭标签
            .replace(/<\/?tool_calls?>/g, '')
            .replace(/<ds_safety>[\s\S]*?<\/ds_safety>/g, '')
            // 过滤工具调用参数的 JSON 代码块（后端把 query_data 的入参以 ```json 围栏形式返回）
            .replace(/```json[\s\S]*?```/g, '')
    }

    async function* steamChat(messages: { role: string; content: string }[], token: string | null, signal: AbortSignal) {
        // console.log(messages, token, 1)
        const cfg = getConfig()
        const headers = {
            "Content-type": "application/json",
            ...token ? {
                Authorization: `Bearer ${token}`
            } : {},
            ...(cfg.aiKey ? { "X-AI-KEY": cfg.aiKey } : {}),
            ...(cfg.baseUrl ? { "X-AI-BASE-URL": cfg.baseUrl } : {}),
            ...(cfg.modelName ? { "X-AI-MODAL": cfg.modelName } : {})
        }
        const response = await fetch(`${API_BASE}/ai/chat`, {
            method: "POST",
            headers,
            signal, // 传入中止信号，abort 后 fetch 与流读取都会抛 AbortError
            body: JSON.stringify({ messages })
        });
        const reads = response.body?.getReader();
        const decoder = new TextDecoder();
        let buffer = ''
        while (true) {
            const result = await reads?.read()
            if (!result) break
            const { done, value } = result
            if (done) break;
            // 累积解码结果，避免跨 chunk 的 SSE 事件被截断丢字
            buffer += decoder.decode(value, { stream: true })
            const lines = buffer.split('\n')
            // 最后一行可能不完整，留到下次再拼
            buffer = lines.pop() ?? ''
            for (const key of lines) {
                if (key.startsWith("data:")) {
                    try {
                        yield JSON.parse(key.slice(6))
                    } catch (err) {
                        // console.error(err)
                    }
                }
            }
        }
    }
    // 主动停止当前生成
    const stopGenerating = () => {
        controllerRef.current?.abort()
    }

    // 打断后收尾：有内容就保留并标注，一个字都没有则整条移除，避免留空气泡
    const finalizeAborted = (id: number) => {
        setMessageMain(prev => {
            const idx = prev.findIndex(item => item.id == id)
            if (idx == -1) return prev
            // 清洗后为空（比如只吐出了工具调用标签）也当作没有内容
            if (!cleanContent(prev[idx].content).trim()) {
                return prev.filter(item => item.id !== id)
            }
            const news = [...prev]
            news[idx] = { ...news[idx], streaming: false, interrupted: true }
            return news
        })
    }

    const handleSend = async () => {
        const text = inputValue.trim()
        if (!text) return;
        // 新一轮提问前，先打断上一轮还没结束的生成
        controllerRef.current?.abort()
        const controller = new AbortController()
        controllerRef.current = controller

        const userMessage = {
            id: Date.now(),
            role: "user",
            content: text
        }
        const aiMessage = {
            id: Date.now() + 1,
            role: "assistant",
            content: "",
            streaming: true
        }
        setInputValue("");
        setMessageMain(prev => [...prev, userMessage, aiMessage]);
        // 空内容不进上下文：被打断后留下的空 assistant 消息会让后端校验失败
        const history = [...messageMain, userMessage]
            .map((item) => ({ role: item.role, content: cleanContent(item.content).trim() }))
            .filter((item) => item.content);
        let finished = false;
        // 兜底1：30 秒超时，后端冷启动或 query_data 一直不返回时给出明确提示
        const timeoutId = setTimeout(() => {
            if (finished) return;
            finished = true;
            // 超时后不再接收后续 chunk，否则内容会继续往已提示的消息里追加
            controller.abort()
            setMessageMain(prev => {
                const idx = prev.findIndex(item => item.id == aiMessage.id)
                if (idx == -1) return prev;
                const news = [...prev];
                const raw = news[idx].content || '';
                news[idx] = {
                    ...news[idx],
                    streaming: false,
                    content: raw + "\n\n> ⚠️ **查询超时**：后端服务可能尚未就绪，请稍后重试。"
                }
                return news;
            })
        }, 30000);
        try {
            for await (const event of steamChat(history, token, controller.signal)) {
                // 已打断则丢弃尾部残留的 chunk，避免写进新一轮回复
                if (controller.signal.aborted) break
                if (event.type === 'text') {
                    setMessageMain(prev => {
                        const idx = prev.findIndex(item => item.id == aiMessage.id)
                        if (idx == -1) return prev;
                        const news = [...prev];
                        news[idx] = {
                            ...news[idx],
                            // 存原始内容，渲染时再清洗，避免跨 chunk 标签被拆开后清洗不干净
                            content: news[idx].content + event.content
                        }
                        return news;
                    })
                } else if (event.type === 'done') {
                    finished = true;
                    clearTimeout(timeoutId);
                    setMessageMain(prev => {
                        const idx = prev.findIndex(item => item.id == aiMessage.id)
                        if (idx == -1) return prev;
                        const news = [...prev];
                        const raw = news[idx].content;
                        // 兜底2：流已结束但回复还停在"获取中"占位，说明数据没真正回传
                        const isWaiting = /正在获取|请稍等|正在为你获取|查询中/.test(raw);
                        news[idx] = {
                            ...news[idx],
                            streaming: false,
                            content: isWaiting
                                ? raw + "\n\n> ⚠️ **数据暂未返回**：后端服务可能刚启动尚未就绪，请稍后重试。"
                                : raw
                        }
                        return news;
                    })
                }
            }
        } catch (err) {
            clearTimeout(timeoutId);
            // 超时或正常结束已经处理过状态，这里不再覆盖
            if (finished) return;
            finished = true;
            // 主动打断：保留已生成内容并标注为未完成，不当作网络异常提示
            if (err instanceof DOMException && err.name === 'AbortError') {
                finalizeAborted(aiMessage.id)
                return;
            }
            // console.log("网络异常", err)
            // 报错时关闭流式状态
            setMessageMain(prev => {
                const idx = prev.findIndex(item => item.id == aiMessage.id)
                if (idx == -1) return prev;
                const news = [...prev];
                news[idx] = { ...news[idx], streaming: false, content: news[idx].content || "请求异常，请重试" }
                return news;
            })
        } finally {
            // 流被静默结束（既没抛错也没收到 done）时，按打断收尾，避免一直停在 loading
            if (!finished && controller.signal.aborted) {
                finalizeAborted(aiMessage.id)
            }
            // 只清理自己这一轮的 controller，避免把新一轮的引用清掉
            if (controllerRef.current === controller) {
                controllerRef.current = null
            }
        }
    }

    return (
        <div style={{
            height: '100%',
            display: 'flex',
            flexDirection: "column",
            backgroundColor: themeToken.colorBgContainer,
            boxSizing: 'border-box'
        }}>
            {holder}
            {/* 头部 */}
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16
            }}>
                <div style={{ fontSize: 16, fontWeight: 500 }}>🤖AI助手</div>
                <Space>
                    {hasKey
                        ? <span style={{ color: themeToken.colorSuccess }}>已配置 ✅</span>
                        : <span style={{ color: themeToken.colorTextTertiary }}>未配置（本地智能模式）</span>}
                    <Tooltip title="配置API Key">
                        <Button icon={<SettingOutlined />} onClick={handleOpenModal} />
                    </Tooltip>
                </Space>
            </div>
            {/* 配置AI密钥弹窗 */}
            <Modal
                title="配置你的 AI 密钥"
                open={openModal}
                onCancel={() => setOpenModal(false)}
                footer={
                    <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
                        <Button onClick={() => setOpenModal(false)}>取消</Button>
                        <Button type="primary" onClick={handleSaveConfig}>保存并生效</Button>
                    </Space>
                }
            >
                <div style={{ marginBottom: 12, fontSize: 13, color: themeToken.colorTextSecondary }}>
                    只需 Key：去 platform.deepseek.com 注册 → 创建 API Key → 粘贴到下方。地址和模型名已有默认值，不用改。
                </div>
                <Form form={form} layout="vertical">
                    <Form.Item name="aiKey" label="API Key" rules={[{ required: true, message: '请输入API Key' }]}>
                        <Input.Password placeholder="请输入API Key" />
                    </Form.Item>
                    <Form.Item name="baseUrl" label="Base URL (选填)">
                        <Input placeholder="默认 DeepSeek，换其他模型时修改" />
                    </Form.Item>
                    <Form.Item name="modelName" label="模型名 (选填)">
                        <Input placeholder="默认 deepseek-v4-flash" />
                    </Form.Item>
                </Form>
                <div style={{ marginTop: 12, fontSize: 12, color: themeToken.colorTextTertiary }}>
                    配置保存在浏览器本地，不经过服务器。不填 Key 则使用本地智能模式。
                </div>
            </Modal>

            {/* 消息容器 */}
            <div
                className="ai-message-list"
                style={{
                    flex: 1,
                overflowY: 'auto',
                padding: 16,
                marginBottom: 16,
                backgroundColor: themeToken.colorBgLayout
            }}>
                {messageMain.map(msg => (
                    <div
                        key={msg.id}
                        style={{
                            display: 'flex',
                            flexDirection: msg.role == 'user' ? 'row-reverse' : "row",
                            gap: 12,
                            marginBottom: 20
                        }}
                    >
                        <Avatar
                            src={msg.role === 'user' ? user?.avatar : undefined}
                            icon={msg.role === 'assistant' ? <DeepSeekFilled /> : <UserOutlined />}
                            style={{
                                backgroundColor: msg.role === 'assistant' ? '#1677ff' : '#86909c',
                                flexShrink: 0
                            }}
                        />
                        <div style={{
                            maxWidth: '80%',
                            padding: '12px 16px',
                            borderRadius: 8,
                            backgroundColor: msg.role === 'assistant' ? themeToken.colorBgContainer : themeToken.colorPrimaryBg,
                        }}>
                            {/* 当还没有内容，并且streaming为true，展示闪烁方块loading */}
                            {msg.role === 'assistant' && msg.streaming && !msg.content
                                ? <AiLoadingBlock />
                                : (
                                    <ReactMarkdown
                                        remarkPlugins={[remarkGfm, remarkBreaks]}
                                        components={{
                                            h1: ({ children }) => <h1 style={{ fontSize: 20, fontWeight: 600, margin: '16px 0 8px', lineHeight: 1.4 }}>{children}</h1>,
                                            h2: ({ children }) => <h2 style={{ fontSize: 17, fontWeight: 600, margin: '14px 0 6px', lineHeight: 1.4 }}>{children}</h2>,
                                            h3: ({ children }) => <h3 style={{ fontSize: 15, fontWeight: 600, margin: '12px 0 4px', lineHeight: 1.4 }}>{children}</h3>,
                                            p: ({ children }) => <p style={{ margin: '4px 0', lineHeight: 1.7 }}>{children}</p>,
                                            ul: ({ children }) => <ul style={{ margin: '4px 0', paddingLeft: 20, lineHeight: 1.7 }}>{children}</ul>,
                                            ol: ({ children }) => <ol style={{ margin: '4px 0', paddingLeft: 20, lineHeight: 1.7 }}>{children}</ol>,
                                            li: ({ children }) => <li style={{ margin: '4px 0' }}>{children}</li>,
                                            hr: () => <hr style={{ border: 'none', borderTop: `1px solid ${themeToken.colorBorderSecondary}`, margin: '16px 0' }} />,
                                            table: ({ children }) => (
                                                <div style={{ overflowX: 'auto', margin: '12px 0' }}>
                                                    <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 13 }}>{children}</table>
                                                </div>
                                            ),
                                            th: ({ children }) => <th style={{ border: `1px solid ${themeToken.colorBorderSecondary}`, padding: '8px 12px', background: themeToken.colorFillTertiary, fontWeight: 600, textAlign: 'left' }}>{children}</th>,
                                            td: ({ children }) => <td style={{ border: `1px solid ${themeToken.colorBorderSecondary}`, padding: '8px 12px' }}>{children}</td>,
                                            blockquote: ({ children }) => <blockquote style={{ borderLeft: `3px solid ${themeToken.colorPrimary}`, margin: '8px 0', paddingLeft: 12, color: themeToken.colorTextSecondary }}>{children}</blockquote>,
                                            code: ({ children }) => <code style={{ background: themeToken.colorFillTertiary, padding: '2px 6px', borderRadius: 4, fontSize: 12 }}>{children}</code>,
                                        }}
                                    >
                                        {cleanContent(msg.content)}
                                    </ReactMarkdown>
                                )
                            }
                            {/* 被打断的回复：内容保留，但明确告诉用户这是半截 */}
                            {msg.interrupted && (
                                <div style={{ marginTop: 6, fontSize: 12, color: themeToken.colorTextTertiary }}>
                                    ⏹ 已停止生成
                                </div>
                            )}
                        </div>
                    </div>
                ))}
                <div ref={contentRef}></div>
            </div>

            {/* 底部输入区域 */}
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                <Input.TextArea
                    placeholder="输入关键词：概览 | 交通排行 | 天气 | 设施 | 事件 | 北京"
                    onChange={e => setInputValue(e.target.value)}
                    value={inputValue}
                    onKeyDown={e => {
                        if (e.code === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSend();
                        }
                    }}
                    style={{ flex: 1 }}
                    autoSize={{ minRows: 1, maxRows: 4 }}
                />
                {isStreaming && (
                    <Button icon={<StopOutlined />} onClick={stopGenerating}>停止</Button>
                )}
                <Button type="primary" icon={<SendOutlined />} onClick={handleSend}>发送</Button>
                <Tooltip title="清空对话">
                    <Button icon={<ClearOutlined />} />
                </Tooltip>
            </div>
        </div>
    )
}