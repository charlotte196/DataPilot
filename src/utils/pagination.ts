// 分页「每页条数」选项：只保留小于数据总量的档位，避免只有 24 条数据时还提供 50/100 条每页
export function buildPageSizeOptions(
    total: number,
    currentPageSize: number,
    baseSizes: number[] = [10, 20, 50, 100]
) {
    const options = baseSizes.filter(size => size < total)
    // 当前档位必须在选项里，否则下拉框里找不到自己
    if (!options.includes(currentPageSize)) {
        options.push(currentPageSize)
    }
    return options.sort((a, b) => a - b)
}
