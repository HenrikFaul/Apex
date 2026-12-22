// Legacy-alapvonal segedszkript (W01 4.13): illeszd be a bongeszo
// konzoljaba a legacy jatek oldalan. CSAK OLVAS: a teljesitmeny-
// interfeszeket es a legacy nyilvanos hibakereso kampoit; semmit nem
// modosit. A kimenet JSON a jegyzokonyvbe (README.md ebben a konyvtarban).
(() => {
  const nav = performance.getEntriesByType('navigation')[0];
  const resources = performance.getEntriesByType('resource');
  const memory = performance.memory
    ? {
        usedJsHeapMB: Math.round((performance.memory.usedJSHeapSize / 1048576) * 10) / 10,
        totalJsHeapMB: Math.round((performance.memory.totalJSHeapSize / 1048576) * 10) / 10,
      }
    : null;
  const apex = window.__apex ?? null;
  const rendererInfo =
    apex && apex.renderer && apex.renderer.info
      ? {
          drawCalls: apex.renderer.info.render?.calls ?? null,
          triangles: apex.renderer.info.render?.triangles ?? null,
          geometries: apex.renderer.info.memory?.geometries ?? null,
          textures: apex.renderer.info.memory?.textures ?? null,
        }
      : null;
  const result = {
    measuredAtUtc: new Date().toISOString(),
    userAgent: navigator.userAgent,
    hardwareConcurrency: navigator.hardwareConcurrency ?? null,
    deviceMemoryGB: navigator.deviceMemory ?? null,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    navigation: nav
      ? {
          domContentLoadedMs: Math.round(nav.domContentLoadedEventEnd),
          loadEventMs: Math.round(nav.loadEventEnd),
          transferKB: Math.round((nav.transferSize ?? 0) / 1024),
        }
      : null,
    resourceCount: resources.length,
    resourceTransferKB: Math.round(
      resources.reduce((sum, r) => sum + (r.transferSize ?? 0), 0) / 1024,
    ),
    memory,
    rendererInfo,
    note: 'Kezi meresek (betoltes, rajt, kepkockaido, arany-kepek) a README jegyzokonyve szerint.',
  };
  console.log(JSON.stringify(result, null, 2));
  return result;
})();
