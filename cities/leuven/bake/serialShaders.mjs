// Exercise the browser path without asynchronous shader queries.
export async function serialShaders(page) {
  await page.addInitScript(() => {
    const get = WebGL2RenderingContext.prototype.getExtension;
    WebGL2RenderingContext.prototype.getExtension = function (name) {
      return name === 'KHR_parallel_shader_compile' ? null : get.apply(this, arguments);
    };
  });
}
