// 嵌套最内层：角色role结构
export interface RoleItem {
  id: number
  name: string
  code: string
  description: string
  status: number
  createdAt: string
  updatedAt: string
}

// user 对象内部包含 role 属性，直接引用上面的 RoleItem 接口即可
export interface UserItem {
  id: number
  username: string
  email: string
  avatar: string
  status: number
  roleId: number
  role: RoleItem // 直接嵌套引用，无需继承
  lastLogin: string
  createdAt: string
  updatedAt: string
}
// 登录
export interface LoginParams {
  username?: string;
  password?: string;
  captchaId?: string;
  captchaCode?: string;
}
// 验证码
export interface CaptchaData {
  captchaId: string,
  svg: string
}

export type FieldType = {
  username?: string;
  password?: string;
  captchaId?: string;
  captchaCode?: string;
};



// 登录接口整体data返回值
export interface LoginResData {
  token: string
  user: UserItem
}

// 注册接口入参
export interface RegisterParams {
  username?: string;
  password?: string;
  email?: string;
  roleId?: number;
  captchaId?: string;
  captchaCode?: string;
}

// 注册页面表单Field类型
export type RegisterFieldType = {
  username?: string;
  password?: string;
  confirmPassword?: string; //确认密码，仅表单用，不传给后端
  email?: string;
  captchaId?: string;
  captchaCode?: string;
};

// 注册接口返回data，和UserItem结构一致
export type RegisterResData = UserItem;

// ── 用户管理相关（对应接口文档 schemas: UserCreate / UserUpdate / UploadResult）──

// 用户列表查询参数
export interface UserListParams {
  page?: number
  pageSize?: number
  username?: string
  status?: number
  roleId?: number
}

// 创建用户入参（文档 required: username / password / roleId）
export interface UserCreate {
  username: string
  password: string
  roleId: number
  email?: string
  avatar?: string
}

// 更新用户入参（文档全部可选：传 password 即修改密码）
export interface UserUpdate {
  username?: string
  email?: string
  avatar?: string
  roleId?: number
  password?: string
}

// 重置密码接口返回的新密码
export interface ResetPasswordData {
  newPassword: string
}

// 头像上传返回
export interface UploadResult {
  url: string
  filename: string
}