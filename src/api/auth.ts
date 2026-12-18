import request from '@/utils/request'
import type { LoginParams, ApiResponse, CaptchaData, LoginResData,
     RegisterParams, RegisterResData, UserItem } from '@/types'

export const authService = {
    // 登录
    Login(data: LoginParams): Promise<ApiResponse<LoginResData>> {
        return request.post('/auth/login', data)
    },
    // 验证码
    Captcha(): Promise<ApiResponse<CaptchaData>> {
        return request.get('/auth/captcha')
    },
    // 注册
    Register(data: RegisterParams): Promise<ApiResponse<RegisterResData>> {
        return request.post('/auth/register', data)
    },
    //获取当前用户信息
    Me(): Promise<ApiResponse<UserItem>> {
        return request.get('/auth/me')
    },
}