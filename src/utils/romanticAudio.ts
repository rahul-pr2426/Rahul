/**
 * Natural Audio Controller
 * ------------------------
 * Plays only authentic user-selected or placed audio tracks (`/music/our-song.mp3`
 * or uploaded `.mp3`/`.wav`/`.m4a` files). Removed artificial oscillator synthesis
 * so the experience stays serene and genuine unless a real song is loaded.
 */

class RomanticAudioEngine {
  private isPlaying = false;
  private volume = 0.55;
  private audioElement: HTMLAudioElement | null = null;
  private customUrl = '';
  private hasTrack = false;

  public setCustomTrack(url?: string) {
    if (!url) {
      this.hasTrack = false;
      this.customUrl = '';
      if (this.audioElement) {
        this.audioElement.pause();
        this.audioElement = null;
      }
      this.isPlaying = false;
      return;
    }
    if (url === this.customUrl && this.audioElement) return;
    this.customUrl = url;
    if (this.audioElement) {
      this.audioElement.pause();
    }
    const el = new Audio(url);
    el.loop = true;
    el.volume = this.volume;
    el.onerror = () => {
      this.hasTrack = false;
      this.isPlaying = false;
    };
    this.audioElement = el;
    this.hasTrack = true;
    if (this.isPlaying) {
      void el.play().catch(() => {
        this.isPlaying = false;
      });
    }
  }

  public hasLoadedTrack(): boolean {
    return this.hasTrack && !!this.audioElement;
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.audioElement) {
      this.audioElement.volume = this.volume;
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public getPlaying(): boolean {
    return this.isPlaying;
  }

  public async play(): Promise<boolean> {
    if (!this.audioElement || !this.hasTrack) {
      this.isPlaying = false;
      return false;
    }
    try {
      await this.audioElement.play();
      this.isPlaying = true;
      return true;
    } catch {
      this.isPlaying = false;
      return false;
    }
  }

  public pause(): void {
    this.isPlaying = false;
    if (this.audioElement) {
      this.audioElement.pause();
    }
  }

  public async toggle(): Promise<boolean> {
    if (!this.hasLoadedTrack()) return false;
    if (this.isPlaying) {
      this.pause();
      return false;
    }
    return this.play();
  }

  public playSparkleChime() {
    // Intentionally silent when no real track is attached—no artificial oscillator beeps.
  }

  public playHeartPulse() {
    // Intentionally silent when no real track is attached—no artificial oscillator beeps.
  }
}

export const romanticAudio = new RomanticAudioEngine();
