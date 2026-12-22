// GA4를 쓰지 않는 사이트에서 동의 후 불러온다. 개인정보는 보내지 않는다.
(() => {
  const origin = new URL(document.currentScript.src).origin;
  const link = new URL(location.href).searchParams.get("utm_content");
  if (link && /^[0-9a-f-]{36}$/i.test(link)) sessionStorage.setItem("marketing-link", link);
  const saved = sessionStorage.getItem("marketing-link");
  window.marketingEvent = (kind, event = crypto.randomUUID()) => {
    if (!saved) return;
    navigator.sendBeacon(origin + "/api/events", JSON.stringify({ link: saved, kind, event }));
  };
  if (link && saved === link) window.marketingEvent("visit");
})();
