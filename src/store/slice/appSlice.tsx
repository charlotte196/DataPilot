import { createSlice } from "@reduxjs/toolkit";

// const isDark = typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme:dark)').matches;
// 读取localStorage保存的主题，兜底light
const getInitTheme = () => {
  const saved = localStorage.getItem('themeColor');
  if(saved === 'dark' || saved === 'light'){
    return saved
  }
  return 'light'
}

const appSlice = createSlice({
    name:"appSlice",
    initialState:{
        themeColor:getInitTheme()
    },
    reducers:{
        setThemeColor(state,{payload}){
            state.themeColor = payload;
            localStorage.setItem('themeColor', payload)
        }
    }
})

export const {setThemeColor} = appSlice.actions;
export default appSlice.reducer;