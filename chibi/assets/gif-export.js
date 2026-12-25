export function gifSettings(scene, {size, shape, fps, duration, orbit}) {
  if (!scene.action) throw new Error('先选一个带动作的角色。');
  size = Number(size); fps = Number(fps);
  if (![256, 512, 768].includes(size) || ![10, 20, 25].includes(fps)) throw new Error('请选择支持的 GIF 尺寸和帧率。');
  const aspect = {square: 1, portrait: .75, wide: 4 / 3}[shape];
  if (!aspect) throw new Error('请选择 GIF 形状。');
  const seconds = duration === 'loop' ? scene.action.getClip().duration / (scene.speed || 1) : Number(duration);
  if (!Number.isFinite(seconds) || seconds < .1 || seconds > 20)
    throw new Error('时长最多 20 秒。这个动作的一个完整周期太长了。');
  const width = Math.round(size * Math.min(1, aspect)), height = Math.round(size / Math.max(1, aspect));
  const frames = Math.max(2, Math.round(seconds * fps));
  return {width, height, frames, seconds, orbit: Boolean(orbit), transparent: scene.stage.background === 'transparent'};
}

export async function createGif(scene, settings, {signal, progress = () => {}} = {}) {
  const options = gifSettings(scene, settings);
  signal?.throwIfAborted();
  const worker = new Worker(new URL('./gif-worker.js', import.meta.url), {type: 'module'});
  let rejectPending = null, capture = null;
  const abortError = () => new DOMException('导出已取消。', 'AbortError');
  const abort = () => rejectPending?.(abortError());
  signal?.addEventListener('abort', abort, {once: true});
  const request = (message, transfer = []) => new Promise((resolve, reject) => {
    let timeout;
    const finish = (error, value) => {
      clearTimeout(timeout); rejectPending = null;
      worker.onmessage = worker.onerror = worker.onmessageerror = null;
      if (error) reject(error); else resolve(value);
    };
    rejectPending = error => finish(error);
    timeout = setTimeout(() => finish(new Error('GIF 编码超时。试试更小的尺寸或更短的时长。')), 30000);
    worker.onmessage = ({data}) => finish(data.type === 'error' ? new Error(data.message) : null, data);
    worker.onerror = event => { event.preventDefault(); finish(new Error('GIF 编码器运行不了。刷新页面再试。')); };
    worker.onmessageerror = () => finish(new Error('浏览器读不了编码后的帧。'));
    if (signal?.aborted) { finish(abortError()); return; }
    try { worker.postMessage(message, transfer); } catch (error) { finish(error); }
  });
  try {
    await request({type: 'start', ...options});
    capture = scene.beginCapture(options.width, options.height, options.orbit);
    for (let frame = 0; frame < options.frames; frame++) {
      signal?.throwIfAborted();
      const rgba = capture.render(frame * options.seconds / options.frames, frame / options.frames);
      // GIF delays use hundredths of a second; distribute rounding so the total
      // duration stays correct at 25 fps and for non-integer animation cycles.
      const delay = (Math.round((frame + 1) * options.seconds * 100 / options.frames) - Math.round(frame * options.seconds * 100 / options.frames)) * 10;
      await request({type: 'frame', rgba: rgba.buffer, delay}, [rgba.buffer]);
      progress((frame + 1) / options.frames, frame + 1, options.frames);
    }
    const result = await request({type: 'finish'});
    return {blob: new Blob([result.bytes], {type: 'image/gif'}), ...options};
  } finally {
    worker.terminate();
    signal?.removeEventListener('abort', abort);
    capture?.restore();
  }
}
