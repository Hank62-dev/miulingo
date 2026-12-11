/**
 * Runs before React: keeps the one-time `beforeinstallprompt` event on window so the
 * "Cài MiuLingo" button can open the native install dialog from any page later.
 */
export const installCaptureScript = `(function(){window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__miuInstall=e;window.dispatchEvent(new Event('miu-install'))});window.addEventListener('appinstalled',function(){window.__miuInstall=null;window.__miuInstalled=true;window.dispatchEvent(new Event('miu-install'))})})()`;
