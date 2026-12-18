import { useEffect, useRef } from 'react'

interface StarItem {
  x: number
  y: number
  r: number
  opacity: number
  speed: number
}

const Star = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    // 设置画布大小为窗口尺寸
    function resizeCanvas() {
      canvas!.width = window.innerWidth
      canvas!.height = window.innerHeight
    }
    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)

    // 星星数据
    const starList: StarItem[] = []
    const starCount = 800 //星星数量，可以改

    // 初始化星星
    for(let i = 0; i < starCount; i++){
      starList.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 1.2, //星星半径大小
        opacity: Math.random(),
        speed: Math.random() * 0.015 //闪烁速度
      })
    }

    let animationId = 0
    function render(){
      // 深紫色背景
      ctx!.fillStyle = '#191435'
      ctx!.fillRect(0,0,canvas!.width,canvas!.height)

      starList.forEach(star=>{
        // 透明度来回变化，实现闪烁
        star.opacity += star.speed
        if(star.opacity >1 || star.opacity <0){
          star.speed = -star.speed
        }
        ctx!.beginPath()
        ctx!.arc(star.x, star.y, star.r, 0, Math.PI*2)
        ctx!.fillStyle = `rgba(255,255,255,${star.opacity})`
        ctx!.fill()
      })
      animationId = requestAnimationFrame(render)
    }
    render()

    //销毁清除
    return ()=>{
      cancelAnimationFrame(animationId)
      window.removeEventListener('resize', resizeCanvas)
    }
  },[])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 0,
        pointerEvents: 'none' //⭐关键：canvas不拦截鼠标，表单输入点击正常使用
      }}
    />
  )
}

export default Star
