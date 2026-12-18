/** Feature-detects WebGL without leaking a context. Client-only. */
export function isWebGLAvailable(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;

  try {
    const canvas = document.createElement("canvas");
    const contextNames = ["webgl2", "webgl", "experimental-webgl"] as const;
    let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;

    for (const name of contextNames) {
      try {
        gl = canvas.getContext(name) as
          | WebGLRenderingContext
          | WebGL2RenderingContext
          | null;
      } catch {
        gl = null;
      }
      if (gl) break;
    }

    if (!gl) return false;

    const loseContext = gl.getExtension("WEBGL_lose_context");
    loseContext?.loseContext();
    return true;
  } catch {
    return false;
  }
}
