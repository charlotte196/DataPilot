import { useMemo, useState, useEffect, useCallback } from 'react';
import './MainLayout.css'
import {
    MenuFoldOutlined,
    MenuUnfoldOutlined,
    UserOutlined,
    DashboardOutlined,
    DatabaseOutlined,
    FundOutlined,
    EyeOutlined,
    RobotOutlined,
    SettingOutlined,
    SafetyOutlined,
    ProfileOutlined,
    BarChartOutlined,
    GlobalOutlined,
    BoxPlotOutlined,
    HomeOutlined
} from '@ant-design/icons';
import { Button, Layout, Menu, theme, Avatar, Dropdown, Space, Breadcrumb, Switch } from 'antd';
import type { MenuProps } from 'antd';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { useAuthority } from '@/hooks/useAuthority';
import type { RootState } from '@/store'
import { logout } from '@/store/slice/authSlice'
import { setThemeColor } from '@/store/slice/appSlice';

const { Header, Sider, Content } = Layout;

//菜单配置
const ALL_MENUS = [
    {
        key: '/',
        icon: <DashboardOutlined />,
        label: '城市总览',
        roles: ['super_admin', 'admin', 'analyst', 'user']
    },
    {
        key: 'data',
        icon: <DatabaseOutlined />,
        label: '数据管理',
        roles: ['super_admin', 'admin', 'analyst'],
        children: [
            {
                key: '/dashboards',
                icon: <FundOutlined />,
                label: '仪表盘管理'
            },
            {
                key: '/chart',
                icon: <BarChartOutlined />,
                label: '图表管理'
            }
        ]
    },
    {
        key: 'viz',
        icon: <EyeOutlined />,
        label: '可视化',
        roles: ['super_admin', 'admin', 'analyst', 'user'],
        children: [
            {
                key: '/map',
                icon: <GlobalOutlined />,
                label: '地图可视化'
            },
            {
                key: '/scene',
                icon: <BoxPlotOutlined />,
                label: '3D场景'
            }
        ]
    },
    {
        key: '/ai',
        icon: <RobotOutlined />,
        label: 'AI助手',
        roles: ['super_admin', 'admin', 'analyst', 'user']
    },
    {
        key: 'system',
        icon: <SettingOutlined />,
        label: '系统管理',
        roles: ['super_admin', 'admin'],
        children: [
            {
                key: '/user',
                icon: <UserOutlined />,
                label: '用户管理'
            },
            {
                key: '/role',
                icon: <SafetyOutlined />,
                label: '角色权限'
            }
        ]
    },
    {
        key: '/profile',
        icon: <ProfileOutlined />,
        label: '个人中心',
        roles: ['super_admin', 'admin', 'analyst', 'user']
    }
];
//根据不同权限 滤出不同菜单
const filterMenus = (menus: any[], code: string | undefined) => {
    if (!code) return []
    // 只过滤外层菜单，子菜单不再做权限筛选
    return menus.filter(item => item?.roles?.includes(code)).map(item => {
        return { ...item }
    })
}
// 面包屑与菜单展开key返回值类型定义
type BreadResult = {
    breadList: Array<{ title: string | React.ReactNode }>;
    openKeys: string[];
};

// 递归遍历菜单，根据当前路由key查找对应菜单
function getBreadAndOpenKeys(
    menus: any[],
    targetKey: string,
    parents: any[] = [],
    openKeyList: string[] = []
): BreadResult {
    for (const item of menus) {
        if (item.key === targetKey) {
            return {
                breadList: [...parents, { title: item.label }],
                openKeys: openKeyList
            };
        }
        if (item.children?.length) {
            const result: BreadResult = getBreadAndOpenKeys(
                item.children,
                targetKey,
                [...parents, { title: item.label }],
                [...openKeyList, item.key]
            );
            if (result.breadList.length) return result;
        }
    }
    return { breadList: [], openKeys: [] };
}
//主页渲染
export default function MainLayout() {
    const location = useLocation()
    const currentPath = location.pathname
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const [collapsed, setCollapsed] = useState(false);
    const [openKeys, setOpenKeys] = useState<string[]>([]);
    // 页面亮暗调节
    const { themeColor } = useSelector((state: RootState) => state.apps)
    const changeTheme = useCallback(()=>{
        dispatch(setThemeColor(themeColor == 'dark' ? 'light' : 'dark'))
    },[dispatch,themeColor])
    const {
        token: { colorBgContainer, borderRadiusLG },
    } = theme.useToken();
    // redux读取登录用户信息
    const user = useSelector((state: RootState) => state.auth.user)
    // console.log(user, "用户");
    const { hasAuthority, roleCode } = useAuthority();
    // console.log(roleCode, "角色");
    // 根据角色过滤得到侧边栏渲染菜单，roleCode变化才重新计算
    const menuItems = useMemo(() => filterMenus(ALL_MENUS, roleCode), [roleCode])

    // 用户下拉菜单列表
    const userDropdownItems: MenuProps['items'] = [
        { key: 'profile', label: '个人中心' },
        { type: 'divider' },
        { key: 'logout', label: '退出登录' }
    ]

    // 下拉菜单点击事件
    const onDropdownClick: MenuProps['onClick'] = ({ key }) => {
        if (key === 'profile') {
            navigate('/profile')
        }
        if (key === 'logout') {
            dispatch(logout())
            // navigate('/login')
        }
    }
    //路由变化，计算应该展开哪些父菜单
    const { breadList: breadcrumbPath, openKeys: targetOpenKeys } = useMemo(() => {
        return getBreadAndOpenKeys(ALL_MENUS, currentPath)
    }, [currentPath])
    // 侧边菜单点击事件，点击菜单执行路由跳转
    const handleMenu: MenuProps['onClick'] = ({ key }) => {
        navigate(key)
    }
    //组装面包屑items：首页 + 递归得到的路径
    const breadItems = [
        { title: <HomeOutlined /> },
        ...breadcrumbPath
    ]

    useEffect(() => {
        // 只有目标展开数组不为空，并且当前openKeys不包含，才自动设置；允许用户手动折叠
        if (targetOpenKeys.length > 0) {
            setOpenKeys(targetOpenKeys)
        }
    }, [currentPath, targetOpenKeys])
    /**
 * 页面权限守卫：检测当前页面需要的权限，无权限跳转到403
 */
    useEffect(() => {
        const urlMap: Record<string, string> = {
            '/': 'dataPilot:view',
            '/dataPilot': 'dataPilot:view',
            '/dashboards': 'dashboards:view',
            '/chart': 'chart:view',
            '/map': 'map:view',
            '/scene': 'scene:view',
            '/ai': 'ai:chat',
            '/role': 'role:view',
            '/user': 'user:view',
        }
        const need = urlMap[currentPath];
        if (need && !hasAuthority(need)) {
            navigate('/403')
        }
    }, [currentPath, navigate, hasAuthority])
    
    return (
        
        <Layout className='main'>
            <Sider trigger={null} collapsible collapsed={collapsed} theme={themeColor === 'dark' ? 'dark' : 'light'}>
                <div className="demo-logo-vertical"><h2>{collapsed ? 'DP' : 'DataPilot'}</h2></div>
                <Menu
                    theme={themeColor === 'dark' ? 'dark' : 'light'}
                    mode="inline"
                    selectedKeys={[currentPath]}
                    openKeys={openKeys}
                    onOpenChange={(newOpenList) => setOpenKeys(newOpenList)}
                    items={menuItems}
                    onClick={handleMenu}
                />
            </Sider>
            <Layout>
                <Header className='header' style={{ padding: 0, background: colorBgContainer }}>
                    <div className='header-left'>
                        <Button
                            type="text"
                            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                            onClick={() => setCollapsed(!collapsed)}
                            style={{
                                fontSize: '16px',
                                width: 64,
                                height: 64,
                            }} />
                        <Switch
                            checked={themeColor  === 'dark'}
                            onChange={changeTheme}
                            checkedChildren="Dark"
                            unCheckedChildren="Light"
                        />
                        <Breadcrumb className='bread' items={breadItems} />
                    </div>
                    <div className="header-right">
                        <Dropdown
                            menu={{ items: userDropdownItems, onClick: onDropdownClick }}
                            trigger={['click']}>
                            <Space style={{ cursor: 'pointer' }}>
                                <Avatar
                                    className='ava'
                                    size={23}
                                    src={user?.avatar || undefined}
                                    icon={<UserOutlined />}
                                />
                                {/* 用户名，空值兜底 */}
                                <span>{user?.username ?? '未知用户'}</span>
                            </Space>
                        </Dropdown>
                    </div>

                </Header>

                <Content
                    style={{
                        margin: '24px 16px',
                        padding: 24,
                        minHeight: 0,
                        overflow: 'auto',
                        background: colorBgContainer,
                        borderRadius: borderRadiusLG,
                    }}
                >
                    <Outlet></Outlet>
                </Content>
            </Layout>
        </Layout>
    );
}