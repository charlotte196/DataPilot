import { createSlice } from "@reduxjs/toolkit";
import type { UserItem } from '@/types'

interface AuthState {
  token: string | null
  user: UserItem | null  //这里用
}
const initialState: AuthState = {
    token: null,
    user: null
}

const authSlice = createSlice({
    name:"authSlice",
    initialState,
    reducers:{
        setInfo(state,action){
            state.token = action.payload.token;
            state.user = action.payload.user;
        },
        logout(state){
            state.token = null;
            state.user = null;
        }
    }
})

export const {setInfo,logout} = authSlice.actions;
export default authSlice.reducer;