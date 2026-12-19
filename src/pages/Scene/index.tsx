import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { useThree, Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three';
import { OrbitControls, RoundedBox, Html } from "@react-three/drei";
import { dashBoardService } from "@/api/dashBoard";
import { Space, Skeleton, Card, Statistic, Row, Col, Button, message } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import type { City } from "@/types";

const PILLAR = [
    '#f00',
    'rgb(255, 153, 0)',
    'rgb(183, 255, 0)',
    'rgb(0, 255, 34)',
    'rgb(0, 162, 255)',
    'rgb(221, 0, 255)',
    'rgb(255, 0, 115)',
    'rgba(0, 255, 34, 0.19)',
    'rgba(0, 119, 187, 0.73)',
    'rgb(251, 255, 0)',
    '#f00',
    'rgb(255, 153, 0)',
    'rgb(183, 255, 0)',
    'rgb(0, 255, 34)',
    'rgb(0, 162, 255)',
    'rgb(221, 0, 255)',
    'rgb(255, 0, 115)',
    'rgba(0, 255, 34, 0.19)',
    'rgba(0, 119, 187, 0.73)',
    'rgb(251, 255, 0)',
]
const CHOOSE = {
    population: { label: "人口", unit: "万人", maxH: 8 },
    area: { label: "面积", unit: "km²", maxH: 8 },
    gdp: { label: "GDP", unit: "亿元", maxH: 8 }
}
const DEG: [number, number, number] = [-Math.PI / 2, 0, 0]
//城市数据
function cityData() {
    const [loading, setLoading] = useState(true)
    const [list, setList] = useState<City[]>([])
    const [cut, setCut] = useState<keyof typeof CHOOSE>("population")
    const fetchData = useCallback(async () => {
        try {
            setLoading(true)
            const { data } = await dashBoardService.citiesList()
            // console.log(data, 'data');
            setList(data)
        } catch (err) {
            // console.error(err)
        } finally {
            setLoading(false)
        }
    }, [])
    useEffect(() => {
        fetchData()
    }, [fetchData])

    const dataMain = useMemo(() => {
        const sorted = [...list].sort((a, b) => Number(b[cut]) - Number(a[cut]));
        let maxValue = 1;
        for (const key of sorted) {
            const val = Number(key[cut])
            if (val > maxValue) {
                maxValue = val;
            }
        }
        const positions = sorted.map((_, i) => (i / sorted.length) * Math.PI * 2 - Math.PI)
        const totalMain = {
            count: sorted.length,
            personNumber: ((sorted.reduce((x, y) => {
                return Number(x) + Number(y.population)
            }, 0)) / 10000).toFixed(2),
            gdpNumber: ((sorted.reduce((x, y) => {
                return Number(x) + Number(y.gdp)
            }, 0)) / sorted.length).toFixed(0),
            area: (((sorted.reduce((x, y) => {
                return Number(x) + Number(y.area)
            }, 0))) / 10000).toFixed(1)
        }
        // console.log(totalMain)
        return {
            cities: sorted,
            positions,
            totalMain,
            maxValue
        }
    }, [list, cut])
    return {
        loading, cut, setCut, ...dataMain, fetchData
    }
}

interface RingProps {
    x: number
    y: number
    z: number
    inner: number
    outer: number
    segments: number
    color: string
    opacity: number
}

// 底部和顶部的光环
function Ring({ x, y, z, inner, outer, segments, color, opacity }: RingProps) {
    return (
        <mesh position={[x, y, z]} rotation={DEG}>
            <ringGeometry args={[inner, outer, segments]} />
            <meshBasicMaterial color={color} transparent opacity={opacity} side={THREE.DoubleSide}
                depthWrite={false} />
        </mesh>
    )
}

interface RingBarProps {
    name: string
    value: number
    unit: string
    range: number
    radius: number
    color: string
    height: number
    delay: number
    onHover: (info: string) => void
}

//柱体
function RingBar({ name, value, unit, range, radius, color, height, delay, onHover }: RingBarProps) {
    const [hovered, setHovered] = useState(false);
    // 截面宽度
    const width = 0.6;
    const group = useRef<THREE.Group>(null!);
    const x = Math.cos(range) * radius;
    const z = Math.sin(range) * radius;

    const time = useRef(0);
    useFrame((_, dt) => {
        // console.log(dt, 'dt')
        time.current += dt;
        // group.current.scale.y = THREE.MathUtils.smoothstep(time.current - delay / 0.5, 0, 1)
        group.current.scale.y = THREE.MathUtils.smoothstep(time.current, delay, delay + 0.8)
    })

    const info = `${name}\n${value}${unit}`
    const thing = {
        onPointerOver: () => {
            setHovered(true)
            onHover(info)
        },
        onPointerOut: () => {
            setHovered(false)
            // onHover("")
        },
    }

    return (
        <>
            <group ref={group}>
                {/* 底座光环 */}
                <Ring x={x} z={z} y={0.04} inner={0.3} outer={0.45} segments={6} color={color} opacity={0.3} />
                {/* 柱体 */}
                <RoundedBox args={[width, height, width]} radius={0.1} smoothness={4} position={[x, height / 2, z]} {...thing}>
                    <meshPhysicalMaterial color={color} roughness={0.3} metalness={0.1} clearcoat={0.2} emissive={color}
                        emissiveIntensity={hovered ? 0.5 : 0.1} />
                </RoundedBox>
                {/* 顶座光环 */}
                <Ring x={x} z={z} y={height + 0.04} inner={0.3} outer={0.45} segments={32} color={color}
                    opacity={hovered ? 0.6 : 0.3} />
                {/* Hover光柱 */}
                {
                    hovered &&
                    <mesh position={[x, height / 2, z]}>
                        <cylinderGeometry args={[width * 0.7, width * 0.4, height, 32, 1, true]}></cylinderGeometry>
                        <meshBasicMaterial color={color} transparent opacity={0.1} side={THREE.DoubleSide}
                            depthWrite={false} />
                    </mesh>
                }
                {/* 数值 */}
                <Html position={[x, height + 0.4, z]} center>
                    <span style={{ color: hovered ? '#000' : '#676464', fontSize: 12, fontWeight: 600 }}>{value}</span>
                </Html>
            </group >

            {/* 城市值 */}
            <Html position={[x, -0.4, z]} transform={false}>
                <div style={{
                    color: hovered ? '#000' : '#676464', fontSize: 12, fontWeight: 600,
                    width: 80, textAlign: 'center', marginLeft: '-40px'
                }}>
                    {name}
                </div>
            </Html>
        </>
    )
}

// 场景
function SceneMain() {
    const { scene } = useThree();
    useEffect(() => {
        const canvas = document.createElement("canvas");
        canvas.width = 10;
        canvas.height = 10;
        const ctx = canvas.getContext("2d");
        if (!ctx) return
        const grd = ctx.createRadialGradient(1, 50, 0, 90, 60, 100);
        grd.addColorStop(0, "#fff");
        grd.addColorStop(1, "#eee");
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, 10, 10);
        const bgMain = new THREE.CanvasTexture(canvas)
        scene.background = bgMain;
    }, [scene])

    return (
        <>
            {/* 灯光 */}
            <ambientLight intensity={0.5}></ambientLight>
            <directionalLight intensity={0.5} position={[3, -3, 4]}></directionalLight>
            <hemisphereLight args={['#fff', '#ccc', .8]}></hemisphereLight>
            {/* 地面+圆盘 */}
            <mesh position={[0, -0.02, 0]} rotation={DEG}>
                <ringGeometry args={[2, 7, 32]}></ringGeometry>
                <meshStandardMaterial color={'#f0ecec'} transparent opacity={0.2} side={THREE.DoubleSide}
                    depthWrite={false} />
            </mesh>
            {/* 地面+网格 */}
            <mesh position={[0, -0.05, 0]} rotation={DEG}>
                <planeGeometry args={[20, 20]}></planeGeometry>
                <meshStandardMaterial color={'#ff0'} transparent opacity={0.3} side={THREE.DoubleSide}
                    depthWrite={false} />
            </mesh>
            <gridHelper args={[20, 30, '#f8f8f8', '#fff']}></gridHelper>
            {/* 相机 */}
            <OrbitControls enableDamping dampingFactor={0.05} maxPolarAngle={Math.PI / 2.2} minDistance={8}
                maxDistance={30} target={[0, 0, 0]}></OrbitControls>
        </>
    )
}

export default function ScenePage() {
    const { cities, cut, positions, loading, totalMain, maxValue, fetchData, setCut } = cityData()
    const [infoMain, setInfoMain] = useState("")
    const [messageApi, holder] = message.useMessage();

    // 刷新
    const handleRefresh = () => {
        fetchData()
        messageApi.success("刷新完成")
    }
    return (
        <div>
            {holder}
            <Space style={{ marginBottom: 16 }}>
                <Button icon={<ReloadOutlined />} onClick={handleRefresh}>刷新</Button>
                <span style={{
                    color: "#f77ef7", backgroundColor: '#f7e4f7', fontSize: 13, padding: "3px 8px",
                    borderRadius: '5px'
                }}>拖拽旋转|滚轮缩放|右键平移|Hover 看详情</span>
                <Button onClick={() => setCut('population')} type={cut == 'population' ? 'primary' : 'default'}>人口</Button>
                <Button onClick={() => setCut('gdp')} type={cut === 'gdp' ? 'primary' : 'default'}>GDP</Button>
                <Button onClick={() => setCut('area')} type={cut === 'area' ? 'primary' : 'default'}>面积</Button>
            </Space>

            {/* <div className="info">{infoMain}</div> */}
            <div style={{ height: '600px' }}>
                <Canvas camera={{ position: [0, 12, 14], fov: 45 }}>
                    <SceneMain></SceneMain>
                    {
                        cities.map((city, i) => (
                            <RingBar key={i} name={city.name} value={Number(city[cut])} unit={CHOOSE[cut].unit}
                                range={positions[i]} radius={5} color={PILLAR[i]} delay={i * 0.05} onHover={setInfoMain}
                                height={Math.max((Number(city[cut]) / maxValue * CHOOSE[cut].maxH), 0.5)}></RingBar>
                        ))
                    }
                </Canvas>
                {infoMain && (
                    <div style={{
                        position: 'absolute',
                        left: 260,
                        top: 180,
                        background: '#fff',
                        color:'#000',
                        padding: '6px 10px',
                        borderRadius: 4,
                        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                        fontSize: 12,
                        whiteSpace: 'pre-line',
                        pointerEvents: 'none',
                        zIndex: 10
                    }}>
                        {infoMain}
                    </div>
                )}
            </div>
            {/*
        三要素：场景 相机 渲染器
        useThree:scene
        Canvas中的camera的prop
        Canvas中的gl的prop
        坐标：x y z
        一个物体:形状+材质+变换
        <mesh> 物体本身：负责在哪里摆 怎么摆
          <boxGeometry /> 形状：长什么样
          <MeshBasicMaterial />材质：看起来是什么样
        </mesh>
      */}
            <Skeleton loading={loading} active paragraph={{ rows: 4 }}>
                <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                    <Col span={6}>
                        <Card size="small">
                            <Statistic
                                title="监测城市"
                                value={totalMain.count}
                                styles={{ content: { color: '#1677ff' } }}
                            />
                        </Card>
                    </Col>
                    <Col span={6}>
                        <Card size="small">
                            <Statistic
                                title="总人口(亿)"
                                value={totalMain.personNumber}
                                precision={2}
                                styles={{ content: { color: '#52c41a' } }}
                            />
                        </Card>
                    </Col>
                    <Col span={6}>
                        <Card size="small">
                            <Statistic
                                title="平均GDP(亿元)"
                                value={totalMain.gdpNumber}
                                styles={{ content: { color: '#faad14' } }}
                            />
                        </Card>
                    </Col>
                    <Col span={6}>
                        <Card size="small">
                            <Statistic
                                title="总面积(万km²)"
                                value={totalMain.area}
                                styles={{ content: { color: '#722ed1' } }}
                            />
                        </Card>
                    </Col>
                </Row>
            </Skeleton>
        </div>
    )
}