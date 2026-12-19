import requeset from './request';

export const thingService = {
  async exportData(urls:string, filename:string): Promise<boolean> {
    const ALLOW_DATA = ['/export/traffic', '/export/events', '/export/cities'];
    if (!ALLOW_DATA.includes(urls)) return false;
    try {
      // 第二个泛型参数 R 指定响应体类型：拦截器返回的是 response.data，运行时为 Blob
      const result = await requeset.get<unknown, Blob>(urls,{responseType:'blob'})
      // console.log(result, '结果')
      const objUrl = URL.createObjectURL(result);
      const a = document.createElement("a")
      a.href = objUrl;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(objUrl);
      return true;
    } catch (err) {
      // throw new Error(err)
      return false;
    }
  }
}