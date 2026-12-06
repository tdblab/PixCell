// One-click video: every frame is rendered off screen at full quality and encoded with WebCodecs (MP4 / H.264,
// or WebM / VP9 when H.264 is not available). Old browsers without WebCodecs fall back to MediaRecorder (WebM).
import { Muxer as Mp4Muxer, ArrayBufferTarget as Mp4Target } from 'mp4-muxer';
import { Muxer as WebmMuxer, ArrayBufferTarget as WebmTarget } from 'webm-muxer';
import { quat } from '../render/math.js';

async function pickCodec(W, H, fps, bitrate) {
  if (typeof VideoEncoder === 'undefined') return null;
  const tries = [
    ['avc1.640034', 'mp4'], ['avc1.640033', 'mp4'], ['avc1.640028', 'mp4'], ['avc1.4d0034', 'mp4'], ['avc1.42003e', 'mp4'],
    ['vp09.00.51.08', 'webm'], ['vp09.00.41.08', 'webm'], ['vp8', 'webm'],
  ];
  for (const [codec, container] of tries) {
    for (const hardwareAcceleration of ['prefer-hardware', 'no-preference', 'prefer-software']) {
      const config = { codec, width: W, height: H, bitrate, framerate: fps, hardwareAcceleration, ...(container === 'mp4' ? { avc: { format: 'avc' } } : {}) };
      try { const r = await VideoEncoder.isConfigSupported(config); if (r.supported) return { config: r.config || config, container }; } catch { /* next */ }
    }
  }
  return null;
}

// frame(i) must return a canvas (OffscreenCanvas or HTMLCanvasElement) of size W x H holding frame i
export async function recordVideo({ W, H, fps, frames, frame, onProgress, isCancelled, quality = 'high' }) {
  W -= W % 2; H -= H % 2;   // encoders need even sizes
  const bitrate = Math.round(W * H * fps * (quality === 'high' ? 0.22 : 0.12));
  const pick = await pickCodec(W, H, fps, bitrate);
  if (!pick) return recordWithMediaRecorder({ W, H, fps, frames, frame, onProgress, isCancelled });
  const target = pick.container === 'mp4' ? new Mp4Target() : new WebmTarget();
  const muxer = pick.container === 'mp4'
    ? new Mp4Muxer({ target, video: { codec: 'avc', width: W, height: H, frameRate: fps }, fastStart: 'in-memory' })
    : new WebmMuxer({ target, video: { codec: pick.config.codec.startsWith('vp8') ? 'V_VP8' : 'V_VP9', width: W, height: H, frameRate: fps } });
  let failure = null;
  const enc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { failure = e; } });
  enc.configure(pick.config);
  const dur = Math.round(1e6 / fps);
  for (let i = 0; i < frames; i++) {
    if (isCancelled && isCancelled()) { try { enc.close(); } catch { /* closed */ } return null; }
    if (failure) throw failure;
    const cv = await frame(i);
    const vf = new VideoFrame(cv, { timestamp: i * dur, duration: dur });
    enc.encode(vf, { keyFrame: i % (fps * 2) === 0 });
    vf.close();
    while (enc.encodeQueueSize > 6) await new Promise((r) => setTimeout(r, 4));
    if (onProgress) onProgress((i + 1) / frames);
  }
  await enc.flush();
  if (failure) throw failure;
  muxer.finalize();
  const mime = pick.container === 'mp4' ? 'video/mp4' : 'video/webm';
  return { blob: new Blob([target.buffer], { type: mime }), ext: pick.container, codec: pick.config.codec };
}

async function recordWithMediaRecorder({ W, H, fps, frames, frame, onProgress, isCancelled }) {
  const out = document.createElement('canvas'); out.width = W; out.height = H;
  const ctx = out.getContext('2d');
  if (!out.captureStream || typeof MediaRecorder === 'undefined') throw new Error('This browser cannot record video. Please use a recent Chrome, Edge, Firefox or Safari.');
  const stream = out.captureStream(0), track = stream.getVideoTracks()[0];
  const mime = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m)) || '';
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: Math.round(W * H * fps * 0.2) });
  const parts = []; rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  const stopped = new Promise((r) => { rec.onstop = r; });
  rec.start();
  for (let i = 0; i < frames; i++) {
    if (isCancelled && isCancelled()) { rec.stop(); return null; }
    const t0 = performance.now();
    ctx.drawImage(await frame(i), 0, 0);
    if (track.requestFrame) track.requestFrame();
    const wait = 1000 / fps - (performance.now() - t0);
    await new Promise((r) => setTimeout(r, Math.max(0, wait)));
    if (onProgress) onProgress((i + 1) / frames);
  }
  rec.stop(); await stopped;
  const type = rec.mimeType || 'video/webm';
  return { blob: new Blob(parts, { type }), ext: type.includes('mp4') ? 'mp4' : 'webm', codec: type };
}

// Camera paths. Each returns the camera state for progress u in [0, 1], starting from the current view `base`.
export const VIDEO_PRESETS = [
  { id: 'turntable', name: 'Turntable 360°', hint: 'One full turn around the vertical axis of the screen.' },
  { id: 'tumble', name: 'Tumble 360°', hint: 'One full turn around the horizontal axis: shows top and bottom.' },
  { id: 'rock', name: 'Rock ±30°', hint: 'Swings gently left and right, then back. Good for showing depth without losing orientation.' },
  { id: 'orbit', name: 'Tilted orbit', hint: 'A full turn while tilting up and down, like a drone flying around the sample.' },
  { id: 'zoomspin', name: 'Zoom in and turn', hint: 'Moves closer while turning half way round. Ends on a close-up.' },
  { id: 'reveal', name: 'Top view to 3D', hint: 'Starts looking straight down (like the microscope), then tilts to reveal depth and turns.' },
];
export function presetCamera(id, base, u) {
  const c = base.clone();
  const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
  const spin = (ax, a) => quat.norm(quat.mul(quat.axisAngle(ax, a), base.q));
  if (id === 'turntable') c.q = spin([0, 1, 0], 2 * Math.PI * u);
  else if (id === 'tumble') c.q = spin([1, 0, 0], 2 * Math.PI * u);
  else if (id === 'rock') c.q = spin([0, 1, 0], (30 * Math.PI / 180) * Math.sin(2 * Math.PI * u));
  else if (id === 'orbit') {
    const q1 = quat.axisAngle([0, 1, 0], 2 * Math.PI * u), q2 = quat.axisAngle([1, 0, 0], 0.35 * Math.sin(2 * Math.PI * u));
    c.q = quat.norm(quat.mul(q2, quat.mul(q1, base.q)));
  } else if (id === 'zoomspin') { c.q = spin([0, 1, 0], Math.PI * ease(u)); c.dist = base.dist * (1 - 0.45 * ease(u)); }
  else if (id === 'reveal') {
    const top = [0, 0, 0, 1];
    const tilt = quat.axisAngle([1, 0, 0], -0.9 * ease(Math.min(1, u * 2)));
    const turn = quat.axisAngle([0, 1, 0], u < 0.5 ? 0 : 2 * Math.PI * ease((u - 0.5) * 2) * 0.5);
    c.q = quat.norm(quat.mul(turn, quat.mul(tilt, top)));
  }
  return c;
}
