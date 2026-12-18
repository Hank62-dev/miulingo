/**
 * The front camera at its widest. Sensors are 4:3 and lie on their side, and the browser turns the picture
 * upright by itself; asking for a portrait shape makes some phones cut the middle out and enlarge it.
 */
export const SELF_VIEW = { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 }, resizeMode: { ideal: "none" } } as MediaTrackConstraints;

/** Some phones open the camera already zoomed in. */
export function zoomOut(track: MediaStreamTrack) {
  const zoom = (track.getCapabilities?.() as { zoom?: { min: number } } | undefined)?.zoom;
  if (zoom) void track.applyConstraints({ advanced: [{ zoom: zoom.min } as MediaTrackConstraintSet] }).catch(() => {});
}
