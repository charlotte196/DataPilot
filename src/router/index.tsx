import { createBrowserRouter, Navigate } from 'react-router-dom'
import { lazy, Suspense, type ComponentType } from 'react'
import UseAuth from '@/hooks/useAuth'
import MainLayout from '@/Layout/MainLayout'

const DataPilot = lazy(() => import("@/pages/DataPilot"))
const Login = lazy(() => import('@/pages/Login'));
const Register = lazy(() => import('@/pages/Register'));
const DashBoard = lazy(() => import('@/pages/DashBoards'));
const DashBoardDetail = lazy(() => import('@/pages/DashBoards/detail'));
const ChartPage = lazy(() => import('@/pages/Chart'));
const ChartPageAdd = lazy(() => import('@/pages/Chart/add'));
const MapPage = lazy(() => import('@/pages/Map'));
const ScenePage = lazy(() => import('@/pages/Scene'));
const AIPage = lazy(() => import('@/pages/Ai'));
const UserPage = lazy(() => import('@/pages/User'));
const RolePage = lazy(() => import('@/pages/Role'));
const ProfilePage = lazy(() => import('@/pages/Profile'));
const Forbidden = lazy(() => import('@/pages/Error/403'));
const ErrorPage = lazy(() => import('@/pages/Error/404'));

const withSuspense = ((Component: ComponentType) => {
    return (<Suspense  fallback={(
        <div style={{height: '900px', display:'flex',justifyContent:'center', alignItems: 'center', color: '#999' }}>
            <div>⏳</div>
            <p>加载中...</p>
        </div>
    )}>
        <Component></Component>
    </Suspense>)
})
const routes = [
    {
        path: '/login',
        element: (
            <UseAuth>
                {withSuspense(Login)}
            </UseAuth>
        ),
    },
    {
        path: '/register',
        element: (
          <UseAuth>
            {withSuspense(Register)}
          </UseAuth>
        ),
    },
    {
        path: '/',
        element: (<UseAuth><MainLayout></MainLayout></UseAuth>),
        children: [
            {
                index: true,
                element: withSuspense(DataPilot)
            },
            { path: 'dataPilot', element: <Navigate to="/" replace /> },
            { path: 'dashboards', element: withSuspense(DashBoard) },
            { path: 'dashboards/:id', element: withSuspense(DashBoardDetail) },
            { path: 'chart', element: withSuspense(ChartPage) },
            { path: 'chart/add', element: withSuspense(ChartPageAdd) },
            { path: 'chart/:id/edit', element: withSuspense(ChartPageAdd) },
            { path: 'map', element: withSuspense(MapPage) },
            { path: 'scene', element: withSuspense(ScenePage) },
            { path: 'ai', element: withSuspense(AIPage) },
            { path: 'user', element: withSuspense(UserPage) },
            { path: 'role', element: withSuspense(RolePage) },
            { path: 'profile', element: withSuspense(ProfilePage) },
        ],
    },
    { path: '/403', element: withSuspense(Forbidden) },
    { path: '*', element: withSuspense(ErrorPage) },
]

const router = createBrowserRouter(routes);

export default router;