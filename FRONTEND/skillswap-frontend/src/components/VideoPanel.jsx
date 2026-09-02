const VideoPanel = ({
  localVideoRef,
  remoteVideoRef,
  micOn,
  camOn,
  sharing,
  peerConnected,
  peerUsername,
  peerSharing,
  onToggleMic,
  onToggleCam,
  onToggleScreenShare,
}) => {
  return (
    <div>
      <div className="grid sm:grid-cols-2 gap-3 mb-3">
        <div className="relative bg-ink rounded-xl overflow-hidden aspect-video">
          <video ref={localVideoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
          <span className="absolute bottom-2 left-2 font-mono text-[11px] text-white bg-black/50 rounded px-2 py-0.5">
            You {sharing && "(sharing screen)"}
          </span>
          {!camOn && !sharing && (
            <div className="absolute inset-0 flex items-center justify-center bg-ink">
              <span className="font-body text-sm text-paper/70">Camera off</span>
            </div>
          )}
        </div>
        <div className="relative bg-ink rounded-xl overflow-hidden aspect-video">
          <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
          <span className="absolute bottom-2 left-2 font-mono text-[11px] text-white bg-black/50 rounded px-2 py-0.5">
            {peerUsername || "Waiting for the other participant…"} {peerSharing && "(sharing screen)"}
          </span>
          {!peerConnected && (
            <div className="absolute inset-0 flex items-center justify-center bg-ink">
              <span className="font-body text-sm text-paper/70">Waiting to connect…</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex gap-3">
        <button
          onClick={onToggleMic}
          className={`font-body text-sm px-4 py-2 rounded-lg border transition-colors ${
            micOn ? "border-paper-dim text-ink hover:bg-paper" : "border-coral bg-coral/10 text-coral-dim"
          }`}
        >
          {micOn ? "🎙 Mute" : "🔇 Unmute"}
        </button>
        <button
          onClick={onToggleCam}
          className={`font-body text-sm px-4 py-2 rounded-lg border transition-colors ${
            camOn ? "border-paper-dim text-ink hover:bg-paper" : "border-coral bg-coral/10 text-coral-dim"
          }`}
        >
          {camOn ? "📹 Stop Video" : "📷 Start Video"}
        </button>
        <button
          onClick={onToggleScreenShare}
          className={`font-body text-sm px-4 py-2 rounded-lg border transition-colors ${
            sharing ? "border-coral bg-coral/10 text-coral-dim" : "border-paper-dim text-ink hover:bg-paper"
          }`}
        >
          {sharing ? "🛑 Stop Sharing" : "🖥️ Share Screen"}
        </button>
      </div>
    </div>
  )
}

export default VideoPanel
