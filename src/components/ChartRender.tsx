import * as echarts from 'echarts';
import { memo, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '@/store';

interface ChartRenderProps {
    option?: Record<string, unknown> | null;
    heights?: number;
}

const ChartRender = memo(({ option,heights }: ChartRenderProps) => {
    //dom的ref
    const chartRef = useRef<HTMLDivElement | null>(null);
    //echarts实例
    const instanceRef = useRef<echarts.ECharts | null>(null);
    const {themeColor} = useSelector((state: RootState)=>state.apps)
    const isDark = themeColor == 'dark' ? 'dark' : 'light'
    //风格变化
    useEffect(() => {
        if (!chartRef.current) return;
        // 销毁旧实例
        if(instanceRef.current){
            instanceRef.current.dispose();
        }
        const instance = echarts.init(chartRef.current,isDark);
        // 初始化完成立刻setOption，主题切换后重新渲染图表
        instanceRef.current = instance;
        if(option){
            instance.setOption(option)
        }

        const handleResize = () => instance.resize();
        window.addEventListener("resize", handleResize)
        return () => {
            window.removeEventListener("resize", handleResize)
            instance.dispose();
            instanceRef.current = null
        }
    }, [isDark])
    //option变化
    useEffect(() => {
        if (option && instanceRef.current) {
            instanceRef.current.setOption(option)
        }
    }, [option])

    return (
        <div ref={chartRef} style={{ width: '100%' ,height:`${heights}px`}}></div>
    )
})

export default ChartRender;
