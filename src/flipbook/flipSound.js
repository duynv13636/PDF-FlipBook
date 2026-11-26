// Âm thanh lật trang tổng hợp bằng Web Audio (không cần file mp3)
let ctx = null

export function playFlipSound() {
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()

    const duration = 0.35
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

    const noise = ctx.createBufferSource()
    noise.buffer = buffer

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 0.8
    const t = ctx.currentTime
    filter.frequency.setValueAtTime(3000, t)
    filter.frequency.exponentialRampToValueAtTime(700, t + duration)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.35, t + 0.05)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)

    noise.connect(filter).connect(gain).connect(ctx.destination)
    noise.start(t)
    noise.stop(t + duration)
  } catch {
    // trình duyệt không hỗ trợ Web Audio -> bỏ qua
  }
}
