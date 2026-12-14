export function drawAcousticFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  analyser: AnalyserNode | null,
  freqBuffer: Uint8Array<ArrayBuffer>,
  waveBuffer: Uint8Array<ArrayBuffer>,
  isDark = true
) {
  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.08)';
  ctx.lineWidth = 1;
  for (let y = 24; y < height; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  if (analyser) {
    analyser.getByteFrequencyData(freqBuffer);
    analyser.getByteTimeDomainData(waveBuffer);
  } else {
    freqBuffer.fill(0);
    waveBuffer.fill(128);
  }

  const bins = 48;
  const barW = width / bins;
  const bassFill = isDark ? 'rgba(245, 158, 11, 0.78)' : 'rgba(217, 119, 6, 0.84)';
  const midFill = isDark ? 'rgba(6, 182, 212, 0.72)' : 'rgba(8, 145, 178, 0.78)';
  for (let i = 0; i < bins; i++) {
    const val = freqBuffer[i] / 255;
    const barH = Math.max(2, val * (height * 0.72));
    ctx.fillStyle = i < 16 ? bassFill : midFill;
    ctx.fillRect(i * barW + 1.5, height - barH, Math.max(2, barW - 3), barH);
  }

  ctx.beginPath();
  ctx.strokeStyle = isDark ? '#F3F4F6' : '#1E293B';
  ctx.lineWidth = 1.5;
  const slice = width / waveBuffer.length;
  for (let i = 0; i < waveBuffer.length; i++) {
    const y = (waveBuffer[i] / 128.0) * height * 0.34 + height * 0.08;
    const x = i * slice;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}
