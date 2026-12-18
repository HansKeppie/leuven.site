// Some browsers wait for the output device in the AudioContext constructor.
// For navigation gestures, let the device connect before scheduling sources.
// Keep immediate notes synchronous on the normal constructor path.
type RoutedContext = AudioContext & { setSinkId(id: string): Promise<void> };

export function prepareOutput() {
  if (!('setSinkId' in AudioContext.prototype && 'sinkId' in AudioContext.prototype)) return;
  const options = { sampleRate: 48000, sinkId: { type: 'none' } };
  let context: RoutedContext;
  try {
    context = new AudioContext(options) as RoutedContext;
  } catch {
    return;
  }
  let cancelled = false;
  function cancel() {
    if (cancelled) return;
    cancelled = true;
    void context.close().catch(() => {});
  }
  async function connect() {
    try {
      // The empty string follows the user's default output. No device
      // enumeration, microphone access or remote audio is needed.
      await context.setSinkId('');
      if (!cancelled) return context;
    } catch {
      cancel();
    }
  }
  return { cancel, ready: connect() };
}
