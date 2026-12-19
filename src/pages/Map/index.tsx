import { useCallback, useEffect, useRef, useState } from "react";
import AMapLoader from '@amap/amap-jsapi-loader';
import { dashBoardService } from "@/api/dashBoard";
import { Segmented, Skeleton, Card, Statistic, Row, Col } from 'antd';
import { TeamOutlined, RiseOutlined, CloudOutlined, CheckCircleOutlined, WarningOutlined, EnvironmentOutlined, NodeIndexOutlined } from '@ant-design/icons';
import type { City } from '@/types';

const ENV_COLOR = [
    {
        color: '#52c41a',
        value: [0, 50],
        label: '优(0-50)'
    },
    {
        color: '#fac916',
        value: [50, 100],
        label: '良(50-100)'
    },
    {
        color: '#fa8c16',
        value: [100, 150],
        label: '轻度污染(100-150)'
    },
    {
        color: '#ff4d4f',
        value: [150, 999],
        label: '重度污染(150+)'
    },
]

const selectColor = (aqi: number) => {
    for (const i of ENV_COLOR) {
        if (aqi >= i.value[0] && aqi <= i.value[1]) return i.color;
    }
    return 'black'
}
export default function MapPage() {
    // 首屏即为加载中，避免进入页面先闪一下空地图容器
    const [loading, setLoading] = useState(true)
    const AMAP_KEY = import.meta.env.VITE_AMAP_KEY;
    const [Amap, setAmap] = useState<any>(null)
    const mapInstanceRef = useRef<any>(null)
    const mapDomRef = useRef<HTMLDivElement>(null)

    // 城市标记marker
    const cityRef = useRef<any[]>([])
    // 环境圆圈circle
    const markRef = useRef<any[]>([])

    const [cities, setCities] = useState<City[]>([])
    const [environmentList, setEnvironmentList] = useState<Record<string, any>>({})
    const [mode, setMode] = useState('city')

    // 加载高德SDK
    useEffect(() => {
        AMapLoader.load({
            key: AMAP_KEY,
            version: "2.0",
        }).then((AMap) => {
            setAmap(AMap);
        }).catch((e) => {
            // console.error('高德sdk加载失败', e);
        });
    }, [AMAP_KEY])


    // 初始化地图
    useEffect(() => {
        if (!Amap || !mapDomRef.current) return;
        if (mapInstanceRef.current) return;

        // console.log('开始初始化地图');
        const map = new Amap.Map(mapDomRef.current, {
            viewMode: '2D',
            zoom: 11,
            center: [126.64, 45.76],
            resizeEnable: true
        });
        mapInstanceRef.current = map;

       const timer = setTimeout(() => {
        // 一定要判断实例还存在，才执行resize
        if(mapInstanceRef.current){
            mapInstanceRef.current.resize();
        }
        }, 100)

        return () => {
            clearTimeout(timer)
            if (mapInstanceRef.current) {
                mapInstanceRef.current.destroy()
                mapInstanceRef.current = null
            }
        }
    }, [Amap, loading])


    const fetchData = useCallback(async () => {
        setLoading(true)
        try {
            const cityList = await dashBoardService.citiesList({ pageSize: 20 })
            const cityData = cityList.data || []
            setCities(cityData)

            const envObj: Record<string, any> = {}
            await Promise.all(
                cityData.slice(0, 20).map(async (item: City) => {
                    const { data } = await dashBoardService.citiesEnvironment(item.id)
                    if (data?.length) {
                        envObj[item.id] = {
                            aqi: data[0].aqi,
                            weather: data[0].weather,
                            pm25: data[0].pm25
                        }
                    }
                })
            )
            setEnvironmentList(envObj)
        } catch (err) {
            // console.error(err);
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchData()
    }, [fetchData])

    // ==========【你的marker渲染逻辑，已经改好变量名】==========
    useEffect(() => {
        const map = mapInstanceRef.current;
        if (!map || !Amap) return;

        // 关键：先清除上一轮所有marker，避免重复堆标记
        cityRef.current.forEach(marker => marker.remove())
        cityRef.current = []
        markRef.current.forEach(circle => circle.remove())
        markRef.current = []

        if (mode === 'city') {
            cities.forEach(item => {
                // console.log(item, 'item')
                const position = new Amap.LngLat(Number(item.lng), Number(item.lat));
                const marker = new Amap.Marker({
                    position: position,
                    label: { content: item.name, direction: 'bottom', offset: [0, 3] }
                });
                const infoWindow = new Amap.InfoWindow({
                    content: `
                      <div style="width:150px">
                        <h3>📍${item.name}</h3>
                        <table>
                          <tr><td>🏷️省份:</td><td>${item.name}</td></tr>
                          <tr><td>👥人口:</td><td>${item.population}万</td></tr>
                          <tr><td>📐面积:</td><td>${item.area}km²</td></tr>
                          <tr><td>💰GDP:</td><td>${item.gdp}亿元</td></tr>
                        </table>
                      </div>
                    `,
                });
                marker.on("click", () => {
                    infoWindow.open(map, marker.getPosition())
                    map.setZoomAndCenter(10, marker.getPosition())
                })
                marker.setMap(map);
                cityRef.current.push(marker);
            })
        }
        if (mode === 'mark') {
            // 环境圈逻辑
            cities.forEach(item => {
                const env = environmentList[item.id];
                if (!env?.aqi) return;
                const color = selectColor(env.aqi);
                const centerPos = new Amap.LngLat(Number(item.lng), Number(item.lat));
                const circle = new Amap.Circle({
                    center: centerPos,
                    radius: env.aqi * 0.1 * 1000,
                    fillColor: color,
                    fillOpacity: 0.3,
                    strokeColor: color,
                    strokeWeight: 4,
                    zIndex: 10
                })
                const infoWindow = new Amap.InfoWindow({
                    content: `
                        <div style="width:200px">
                          <h3>🌿${item.name} 环境</h3>
                          <table>
                            <tr><td>🌫️ AQI:</td><td>${env.aqi}</td></tr>
                            <tr><td>🔵 PM2.5:</td><td>${env.pm25}μg/m³</td></tr>
                            <tr><td>🌤️ 天气:</td><td>${env.weather}</td></tr>
                          </table>
                        </div>
                      `,
                });
                circle.on("click", () => {
                    infoWindow.open(map, circle.getCenter())
                    map.setZoomAndCenter(10, circle.getCenter())
                })
                circle.setMap(map);
                markRef.current.push(circle);
            })
        }
    }, [mode, cities, environmentList, Amap])


    // console.log(environmentList, "environmentList");
    const totalPerson = ((cities.reduce((x, y) => {
        return x + y.population
    }, 0)) / 10000).toFixed(2)
    const totalGDP = (cities.reduce((x, y) => {
        return x + Number(y.population)
    }, 0))
    const envValues = Object.values(environmentList)
    const aveAqiNum = envValues.length
        ? envValues.reduce((i, c) => i + c.aqi, 0) / envValues.length
        : 0
    const aveAqi = aveAqiNum.toFixed(1)
    const clearCity = (Object.values(environmentList)).filter(item => item.aqi <= 50).length
    const pollution = (Object.values(environmentList)).filter(item => item.aqi >= 150).length

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <Segmented
                    value={mode} onChange={(m) => setMode(m)}
                    options={[
                        { icon: <EnvironmentOutlined />, label: '城市标记', value: 'city' },
                        { icon: <NodeIndexOutlined />, label: '环境监测', value: 'mark' },
                    ]}
                />
                <span style={{ fontSize: 12, color: '#999' }}>点击标记查看详情 | 滚动缩放</span>
            </div>
            <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
                {
                    mode == 'city' ?
                        <>
                            <Col xs={8}><Card size="small"><Statistic title="覆盖城市" value={cities.length}
                                prefix={<EnvironmentOutlined />} styles={{ content: { color: '#1677ff' } }}></Statistic></Card></Col>
                            <Col xs={8}><Card size="small"><Statistic title="总人口(万)" value={totalPerson}
                                prefix={<TeamOutlined />} styles={{ content: { color: '#52c41a' } }}></Statistic></Card></Col>
                            <Col xs={8}><Card size="small"><Statistic title="总GDP(亿)" value={totalGDP}
                                prefix={<RiseOutlined />} styles={{ content: { color: '#faad14' } }}></Statistic></Card></Col>
                        </> : <></>
                }
                {
                    mode == 'mark' ?
                        <>
                            <Col xs={6}><Card size="small"><Statistic title="监测城市" prefix={<EnvironmentOutlined />}
                                styles={{ content: { color: '#1677ff' } }} value={Object.keys(environmentList).length}></Statistic></Card></Col>
                            <Col xs={6}><Card size="small"><Statistic title="平均AQI" prefix={<CloudOutlined />}
                                styles={{ content: { color: aveAqiNum <= 50 ? '#52c41a' : aveAqiNum <= 150 ? '#faad14' : '#f5222d' } }} value={aveAqi}></Statistic></Card></Col>
                            <Col xs={6}><Card size="small"><Statistic title="空气优良" prefix={<CheckCircleOutlined />} suffix='城'
                                styles={{ content: { color: '#52c41a' } }} value={clearCity}></Statistic></Card></Col>
                            <Col xs={6}><Card size="small"><Statistic title="污染城市" prefix={<WarningOutlined />} suffix='城'
                                styles={{ content: { color: '#f5222d' } }} value={pollution}></Statistic></Card></Col>
                        </> : <></>
                }
            </Row>

            {loading ? (
                // 地图加载中展示与地图同尺寸的骨架块，避免蓝色转圈
                <div style={{ width: '100%', height: 600, marginBottom: 16 }}>
                    <Skeleton.Node active style={{ width: '100%', height: '100%' }}>
                        <EnvironmentOutlined style={{ fontSize: 40 }} />
                    </Skeleton.Node>
                </div>
            ) : (
                <>
                    <div ref={mapDomRef} style={{ width: '100%', height: '600px', marginBottom: 16, position: 'relative',padding: '22px' }}>
                        {/* AQI图例，循环ENV_COLOR生成，仅环境监测模式显示 */}
                        {mode === 'mark' && (
                            <div style={{
                                position: 'absolute',
                                bottom: 25,
                                left: 16,
                                background: '#fff',
                                padding: 12,
                                borderRadius: 6,
                                boxShadow: '0 2px 8px rgba(0,0,0,0.22)',
                                zIndex: 999
                            }}>
                                <div style={{ fontWeight: 500, marginBottom: 8 }}>🌿 AQI空气质量等级</div>
                                {
                                    ENV_COLOR.map((item, idx) => (
                                        <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                                            <div style={{ width: 14, height: 14, backgroundColor: item.color, borderRadius: '50%' }}></div>
                                            <span>{item.label}</span>
                                        </div>
                                    ))
                                }
                            </div> 
                        )}
                    </div>
                </>
            )}
        </div>
    )
}