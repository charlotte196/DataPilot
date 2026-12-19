import { Card, Skeleton, theme } from 'antd'

interface TableSkeletonProps {
    // 骨架行数
    rows?: number
}

// 固定 4 列且宽度不等分，模拟真实表格的列宽差异，避免列太多显得杂乱
const COLUMN_TEMPLATE = '0.6fr 2fr 1.2fr 1fr'
const COLUMN_COUNT = 4

// 表格加载骨架屏，多个列表页统一使用，避免各页 loading 样式不一致
export default function TableSkeleton({ rows = 6 }: TableSkeletonProps) {
    const { token: themeToken } = theme.useToken()
    return (
        <Card>
            {/* 表头占位 */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: COLUMN_TEMPLATE,
                gap: 16,
                paddingBottom: 12,
                borderBottom: `1px solid ${themeToken.colorBorderSecondary}`
            }}>
                {
                    Array.from({ length: COLUMN_COUNT }).map((_, idx) => (
                        <Skeleton.Input key={idx} active size="small" block />
                    ))
                }
            </div>
            {/* 数据行占位 */}
            {
                Array.from({ length: rows }).map((_, row) => (
                    <div key={row} style={{
                        display: 'grid',
                        gridTemplateColumns: COLUMN_TEMPLATE,
                        gap: 16,
                        padding: '16px 0',
                        borderBottom: row === rows - 1 ? 'none' : `1px solid ${themeToken.colorBorderSecondary}`
                    }}>
                        {
                            Array.from({ length: COLUMN_COUNT }).map((_, idx) => (
                                <Skeleton.Input key={idx} active size="small" block />
                            ))
                        }
                    </div>
                ))
            }
        </Card>
    )
}
