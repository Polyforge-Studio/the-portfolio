import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { noirAudio, type NoirAudioState } from '../utils/noirAudioEngine';

export function AudioHudWidget() {
  const [audioState, setAudioState] = useState<NoirAudioState>(() =>
    noirAudio.getState()
  );

  useEffect(() => {
    return noirAudio.subscribe(setAudioState);
  }, []);

  const isActivelyPlaying = audioState.isPlaying && !audioState.isMuted;
  const volumePercent = Math.round(audioState.volume * 100);

  return (
    <div
      data-audio-hud="true"
      className="fixed bottom-5 right-5 z-[60] group inline-flex items-center bg-[#0e121a]/92 backdrop-blur-md border border-[rgba(165,195,225,0.22)] hover:border-[#5c8ab8] focus-within:border-[#5c8ab8] shadow-2xl transition-colors"
    >
      <button
        type="button"
        onClick={() => noirAudio.toggleFromUserGesture()}
        aria-label={isActivelyPlaying ? 'Mute audio' : 'Unmute audio'}
        aria-pressed={isActivelyPlaying}
        title={isActivelyPlaying ? 'Mute audio' : 'Unmute audio'}
        className={`w-11 h-11 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c8ab8] ${
          isActivelyPlaying
            ? 'text-[#f4f7fb] hover:text-[#b8292f]'
            : 'text-[#8fa3b8] hover:text-[#f4f7fb]'
        }`}
      >
        {isActivelyPlaying ? (
          <Volume2 className="w-5 h-5" />
        ) : (
          <VolumeX className="w-5 h-5" />
        )}
      </button>

      <div className="flex items-center overflow-hidden w-24 pr-3 sm:w-0 sm:pr-0 sm:opacity-0 sm:group-hover:w-28 sm:group-hover:pr-3 sm:group-hover:opacity-100 sm:group-focus-within:w-28 sm:group-focus-within:pr-3 sm:group-focus-within:opacity-100 transition-all duration-200 ease-out">
        <input
          type="range"
          min={0}
          max={100}
          value={isActivelyPlaying ? volumePercent : 0}
          onChange={(e) => noirAudio.setVolume(Number(e.target.value) / 100)}
          aria-label="Volume"
          className="w-full h-1.5 bg-[#07090d] accent-[#5c8ab8] cursor-pointer block"
        />
      </div>
    </div>
  );
}
