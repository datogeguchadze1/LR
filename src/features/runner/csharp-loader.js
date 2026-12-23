/**
 * Starts the C# runner from runtime.pack. Used by the worker of csharp-sandbox.ts
 * (copied to public/vendor/csharp) and by the tests in Node.js.
 *
 * @param {any} dotnet The builder that dotnet.js exports.
 * @param {ArrayBuffer} pack The unpacked content of runtime.pack.
 */
export async function startCSharp(dotnet, pack) {
  const size = new DataView(pack).getUint32(0, true);
  const index = JSON.parse(new TextDecoder().decode(new Uint8Array(pack, 4, size)));
  const { getAssemblyExports, getConfig, runMain } = await dotnet
    .withResourceLoader((type, name, url) => {
      const entry = index[name];
      if (!entry) return url;
      const bytes = new Uint8Array(pack, 4 + size + entry[0], entry[1]);
      const mime = type === "dotnetwasm" ? "application/wasm" : "application/octet-stream";
      return Promise.resolve(new Response(bytes, { headers: { "content-type": mime } }));
    })
    .create();
  await runMain();
  const { Runner } = await getAssemblyExports(getConfig().mainAssemblyName);
  await Runner.WarmUp();
  return Runner;
}
