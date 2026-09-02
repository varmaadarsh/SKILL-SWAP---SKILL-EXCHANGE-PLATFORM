// A dynamic grid version of components/VideoPanel.jsx's fixed 2-video layout
// - Arena rooms hold 2-6 people (full WebRTC mesh), so the tile count has to
// flex instead of being hardcoded to "local + one remote".
const VideoTile = ({ label, stream, muted, isLocal, sharing }) => {
  const setRef = (videoEl) => {
    if (videoEl && stream) videoEl.srcObject = stream
  }

  return (
    <div className="relative bg-ink rounded-xl overflow-hidden aspect-video">
      {stream ? (
        <video ref={setRef} autoPlay muted={muted} playsInline className="w-full h-full object-cover" />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-body text-sm text-paper/70">
            {isLocal ? "Camera off" : "Connecting…"}
          </span>
        </div>
      )}
      <span className="absolute bottom-2 left-2 font-mono text-[11px] text-white bg-black/50 rounded px-2 py-0.5">
        {label} {sharing && "(sharing screen)"}
      </span>
    </div>
  )
}

// peers: [{ userId, username, stream, sharing }]
const ArenaVideoGrid = ({ localStream, camOn, localUsername, sharing, peers }) => {
  const tileCount = 1 + peers.length
  const gridCols = tileCount <= 2 ? "sm:grid-cols-2" : tileCount <= 4 ? "sm:grid-cols-2" : "sm:grid-cols-3"

  return (
    <div className={`grid grid-cols-1 ${gridCols} gap-3`}>
      <VideoTile
        label={`You${sharing ? "" : ""}`}
        stream={camOn || sharing ? localStream : null}
        muted
        isLocal
        sharing={sharing}
      />
      {peers.map((p) => (
        <VideoTile key={p.userId} label={p.username} stream={p.stream} sharing={p.sharing} />
      ))}
    </div>
  )
}

export default ArenaVideoGrid
