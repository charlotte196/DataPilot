interface ChartOptionInput {
    title?: string
    chartType?: string | null
    // JSON blob：查询配置 / ECharts 配置，运行时无固定 schema
    queryConfig?: Record<string, any> | null
    chartConfig?: Record<string, any> | null
}

// 图表的表述 + 真实数据 => 可以直接在chartRender组件上渲染的option对象
export function buildChartOptions(chart: ChartOptionInput, realData: Record<string, unknown>[]): Record<string, any> {
    // chart dashBoards
    // realData dataSources
    // console.log(chart, "chart")
    // console.log(realData, "realData")
    // 判断 到底走什么
    const cfg = chart.chartConfig || {};
    // 以 series 是否存在为主：所有 ECharts 图表（含饼图）都必须有 series，
    // xAxis/yAxis 只有柱状、折线、散点才需要，不能作为判断依据
    const hasEcharts = Array.isArray(cfg.series) && cfg.series.length > 0;
    if (hasEcharts) {
        return { ...cfg, title: cfg.title?.text }
    }

    const querys = chart.queryConfig || {};
    const xField = querys.xField || 'name';
    const yField = querys.yField || 'value';
    const title = chart.title;
    const chartType = chart.chartType;

    if (realData && realData.length > 0) {
        return buildRealData(xField, yField, title, chartType, realData)
    }
    return buildEmpty()


    // 有数据 将数据配置到option上 然后将数据回显出去 展示在chartRender组件上
    function buildRealData(xField: string, yField: string, title: string | undefined, chartType: string | null | undefined, realData: Record<string, unknown>[]): Record<string, any> {
        // console.log("真实的", xField, yField, title, chartType, realData)
        const firstData = realData[0];
        const keys = Object.keys(firstData);
        // console.log(realData, '12')
        const resolveX = keys.includes(xField) ? xField : keys[0];
        const resolveY = keys.includes(yField) ? yField : keys[1];
        const sortList = [...realData].sort((a, b) => Number(b[resolveY] || 0) - Number(a[resolveY] || 0));
        // 判断x字段是否为数字，用于scatter自动切换坐标轴类型
        const isXNumber = !isNaN(Number(realData[0][resolveX]));

        switch (chartType) {
            case 'pie':
                const pieMaxLength = 8;
                return {
                    // ...base,
                    tooltip: {
                        trigger: 'item',
                    },
                    legend: {
                        bottom: 8,   // 往下挪一点，不要0
                        left: 'center'
                    },
                    series: [
                        {
                            type: 'pie',
                            radius: ['40%', '70%'],
                            center: ['50%', '42%'],
                            avoidLabelOverlap: false,
                            itemStyle: {
                                borderRadius: 4,
                                borderColor: '#fff',
                                borderWidth: 2
                            },
                            emphasis: {
                                label: {
                                    show: true,
                                    fontSize: 20,
                                    fontWeight: 'bold'
                                }
                            },
                            labelLine: {
                                show: true,
                                length: 6,
                                length2: 9
                            },
                            data: sortList.slice(0, pieMaxLength).map(item => ({
                                name: item[resolveX],
                                value: item[resolveY]
                            }))
                        }
                    ]
                }
            case 'bar':
                const barMaxLength = 10;
                return {
                    // ...base,
                    xAxis: {
                        type: 'category',
                        data: sortList.slice(0, barMaxLength).map(item => item[resolveX])
                    },
                    yAxis: {
                        type: 'value'
                    },
                    grid: {
                        left: 20, right: 20, top: 20, bottom: 30
                    },
                    series: [
                        {
                            data: sortList.slice(0, barMaxLength).map(item => item[resolveY]),
                            type: 'bar',
                            barMaxWidth: 20,
                            label: { show: true, position: 'top' },
                            itemStyle: {
                                borderRadius: [4, 4, 0, 0]
                            },
                        }
                    ]
                }
            case 'line':
                const lineMaxLength = 12;
                return {
                    // ...base,
                    xAxis: {
                        type: 'category',
                        data: sortList.slice(0, lineMaxLength).map(item => item[resolveX])
                    },
                    yAxis: {
                        type: 'value'
                    },
                    grid: {
                        left: 20, right: 20, top: 20, bottom: 30
                    },
                    series: [
                        {
                            data: sortList.slice(0, lineMaxLength).map(item => item[resolveY]),
                            type: 'line',
                            barMaxWidth: 40,
                            // label: { show: true, position: 'top' },
                            itemStyle: {
                                borderRadius: [4, 4, 0, 0]
                            },
                        }
                    ]
                }

            case 'scatter':
                return {
                    // ...base,
                    grid: { left: 20, right: 20, top: 20, bottom: 30 },
                    xAxis: { type: 'category', name: resolveX, },
                    yAxis: { type: 'value', name: resolveY },
                    series: [
                        {
                            symbolSize: 5,
                            data: sortList.map(item => {
                                return isXNumber
                                    ? [Number(item[resolveX]), Number(item[resolveY])]
                                    : [item[resolveX], Number(item[resolveY])]
                            }),
                            type: 'scatter'
                        }
                    ]
                }

            default:
                // 未识别的图表类型：回退为空数据占位
                return buildEmpty()
        }
    }

    // 没有数据 暂无数据进行占位显示
    function buildEmpty(): Record<string, any> {
        return {
            title: { text: '暂无数据', left: 'center' },
            xAxis: { show: false },
            yAxis: { show: false },
            series: []
        }
    }
}