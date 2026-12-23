// A channel never receives its own messages. Send and listen on the same
// object so the current tab's redirect cannot race a reload on logout.
const channel = typeof BroadcastChannel === "undefined"
  ? null : new BroadcastChannel("anicare-session");

if (channel) channel.onmessage = () => window.location.reload();

export function changeSession(destination: string) {
  channel?.postMessage("changed");
  window.location.replace(destination);
}
