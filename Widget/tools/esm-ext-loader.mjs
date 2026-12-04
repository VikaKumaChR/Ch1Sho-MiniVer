// @material/material-color-utilities 0.4.0 的 ESM import 没写 ".js"，Node 22 解析不到。
// 这个 resolve hook 在找不到相对路径模块时，补上 ".js" 再试一次。
export async function resolve(specifier, context, next) {
  try {
    return await next(specifier, context);
  } catch (e) {
    if (e.code === 'ERR_MODULE_NOT_FOUND' && /^\.\.?\//.test(specifier) && !specifier.endsWith('.js')) {
      return next(specifier + '.js', context);
    }
    throw e;
  }
}
