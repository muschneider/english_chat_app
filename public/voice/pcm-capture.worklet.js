// Push to talk (src/lib/voice/recorder.ts): runs on the audio thread and hands
// the page the microphone's raw samples in ~40 ms blocks, each with its
// loudness for the level meter. "flush" sends what's left of the current block.
class PcmCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    // `sampleRate` is a global of the audio thread.
    this.block = new Float32Array(Math.round(sampleRate * 0.04));
    this.filled = 0;
    this.port.onmessage = (event) => {
      if (event.data === "flush") this.send(true);
    };
  }

  send(last = false) {
    const samples = this.block.slice(0, this.filled);
    let sum = 0;
    for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
    const level = samples.length > 0 ? Math.sqrt(sum / samples.length) : 0;
    this.port.postMessage({ samples, level, last }, [samples.buffer]);
    this.filled = 0;
  }

  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (channel) {
      let offset = 0;
      while (offset < channel.length) {
        const n = Math.min(channel.length - offset, this.block.length - this.filled);
        this.block.set(channel.subarray(offset, offset + n), this.filled);
        this.filled += n;
        offset += n;
        if (this.filled === this.block.length) this.send();
      }
    }
    return true;
  }
}

registerProcessor("pcm-capture", PcmCapture);
