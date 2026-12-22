// Fontsource는 한글을 여러 파일로 나눈다. 느린 파일이 뒤늦게
// 도착하면서 줄바꿈이 바뀌지 않게 현재 방문에는 대체 글꼴을 유지한다.
module.exports = function fontDisplay(css) {
  return css.replace(/@font-face\s*\{[^}]*\}/g, (face) =>
    /font-family:\s*["']?IBM Plex Sans KR["']?\s*;/.test(face)
      ? face.replace(/font-display:\s*swap\b/g, "font-display: optional")
      : face,
  );
};
