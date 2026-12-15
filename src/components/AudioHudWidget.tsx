import { useEffect, useState } from 'react';
import { Volume2, VolumeX, CloudRain, Music, ChevronUp, ChevronDown } from 'lucide-react';
import { noirAudio, type NoirAudioState } from '../utils/noirAudioEngine';

export function AudioHudWidget() {
  const [audioState, setAudioState] = useState<NoirAudioState>(() =>
    noirAudio.getState()
  );
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    return noirAudio.subscribe(setAudioState);
  }, []);

  const volumePercent = Math.round(audioState.volume * 100);

  return (
    <aside
      aria-label="Atmospheric audio controls"
      className="fixed bottom-4 right-4 z-40 w-[264px] sm:w-[288px] bg-[#0B0D12]/95 backdrop-blur-md border border-[#242C3B] shadow-2xl"
    >
      {/* Expanded Mix Controls */}
      {expanded && (
        <div className="p-3.5 border-b border-[#1A202B] space-y-2.5 text-xs">
          <div className="flex items-center justify-between text-[#9DA9BA]">
            <span>Audio Track</span>
            <span className="font-mono text-[#D4943A]">
              {audioState.customTrackAvailable
                ? 'noir-theme.mp3'
                : 'Synthesized Noir Pad'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => noirAudio.toggleRain()}
              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                audioState.rainEnabled
                  ? 'bg-[#161D2A] border-[#6E8CA8]/60 text-white'
                  : 'bg-[#090B10] border-[#1E2532] text-[#7D8B9F]'
              }`}
            >
              <CloudRain className="w-3.5 h-3.5" />
              <span>Rain {audioState.rainEnabled ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              onClick={() => noirAudio.toggleMusic()}
              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                audioState.musicEnabled
                  ? 'bg-[#1E1417] border-[#A82026]/70 text-white'
                  : 'bg-[#090B10] border-[#1E2532] text-[#7D8B9F]'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              <span>Score {audioState.musicEnabled ? 'On' : 'Off'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Compact Always-Available Bar */}
      <div className="px-3 py-2 flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => void noirAudio.toggleMute()}
          className={`p-2 border transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4943A] ${
            audioState.isMuted
              ? 'bg-[#11151E] border-[#262E3D] text-[#8A98AC] hover:text-white'
              : 'bg-[#A82026] border-[#A82026] text-white hover:bg-[#BF262D]'
          }`}
          aria-label={audioState.isMuted ? 'Unmute noir audio' : 'Mute noir audio'}
          title={audioState.isMuted ? 'Unmute Audio' : 'Mute Audio'}
        >
          {audioState.isMuted ? (
            <VolumeX className="w-4 h-4" />
          ) : (
            <Volume2 className="w-4 h-4" />
          )}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span className="text-[#C8D0DC] font-medium truncate">
              {audioState.isMuted ? 'Audio Muted' : 'Noir Ambience'}
            </span>
            <span className="font-mono tabular-nums text-[#8A98AC]">
              {audioState.isMuted ? '0%' : `${volumePercent}%`}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={audioState.isMuted ? 0 : volumePercent}
            onChange={(e) => noirAudio.setVolume(Number(e.target.value) / 100)}
            aria-label="Master audio volume"
            className="w-full h-1.5 bg-[#1C222E] accent-[#D4943A] cursor-pointer block"
          />
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="p-1.5 text-[#8A98AC] hover:text-white transition-colors cursor-pointer shrink-0"
          aria-label={expanded ? 'Collapse audio mixer' : 'Expand audio mixer'}
          title="Audio Mixer Options"
        >
          {expanded ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronUp className="w-4 h-4" />
          )}
        </button>
      </div>
    </aside>
  );
}
