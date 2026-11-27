export function formatVoiceDuration(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds||0))
  const m = Math.floor(s/60)
  const r = s%60
  return m+':'+String(r).padStart(2,'0')
}
