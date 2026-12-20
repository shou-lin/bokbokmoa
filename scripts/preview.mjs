// 빌드한 복복모아를 서버 없이 열어볼 수 있도록 상대 경로를 한 파일에 담는다.
import { readFileSync, writeFileSync } from 'node:fs';
const read = (name) => readFileSync('dist/' + name, 'utf8');
const app = read('index.html')
  .replace(/href="\/(bokjji-\d+\.png)"/g, (_, name) => 'href="data:image/png;base64,' + readFileSync('dist/' + name).toString('base64') + '"')
  .replace(/<link [^>]*href="\/(?!assets)[^>]+>/g, '')
  .replace(/<link [^>]*href="\/(assets\/[^"]+.css)"[^>]*>/, (_, path) => '<style>' + read(path)
    .replace(/\/assets\/[\w-]+\.(otf|ttf)/g, (src, ext) => 'data:font/' + ext + ';base64,' + readFileSync('dist' + src).toString('base64')) + '</style>')
  .replace(/<script type="module"[^>]*src="\/(assets\/[^"]+.js)"[^>]*><\/script>/,
    (_, path) => '<script type="module">' + read(path)
      .replace(/\/assets\/[\w-]+\.png/g, src => 'data:image/png;base64,' + readFileSync('dist' + src).toString('base64'))
      .replaceAll('</script', '<\\/script') + '</script>');
writeFileSync('dist/복복모아-통합미리보기.html', app);
const preview = read('devices.html').replace('src="./index.html"', () =>
  'srcdoc="' + app.replaceAll('&','&amp;').replaceAll('"','&quot;') + '"');
writeFileSync('dist/복복모아-미리보기.html', preview);

// 기기 선택 없이 대화부터 여는 로컬 시연 파일. 실제 앱의 진입 경로는 유지한다.
const chat = app.replace('</body>', `<script>
const ready = new MutationObserver(() => {
  const trigger = document.querySelector('.bj-trigger');
  if (trigger?.closest('dialog:not([open])')) trigger.closest('dialog').showModal();
  if (trigger) {
    ready.disconnect();
    trigger.click();
    return;
  }
  const next = document.querySelector('.guide header button') || document.querySelector('.welcome .start');
  if (next) next.click();
});
ready.observe(document.getElementById('root'), {childList:true, subtree:true});
</script></body>`);
writeFileSync('dist/복찌와-대화.html', chat);

// Keep the guest demonstration independent of fonts, auth and model services.
const demo = app.replace('<html ', '<html data-demo="love" ')
  .replace(/<link [^>]*href="https?:[^>]*>/g, '')
  .replace('<head>', `<head><meta http-equiv="Content-Security-Policy" content="connect-src 'none'">`);
writeFileSync('dist/복복모아-시연.html', demo);
writeFileSync('dist/복복모아-이사시연.html', demo);
const checks = readFileSync('scripts/check-demo.js', 'utf8');
writeFileSync('dist/복복모아-시연검사.html', `<!doctype html><html lang="ko">
<meta charset="utf-8"><title>복복모아 시연 검증</title>
<style>body{background:#faf7ef;color:#174d3c;margin:24px;font:18px system-ui}
pre{font:inherit;line-height:1.8;white-space:pre-wrap}iframe{border:1px solid #dadacc}</style>
<h1>데이트와 이삿날 추천 검사</h1><pre role="status"></pre>
<iframe title="화면 크기별 시연"></iframe>
<script type="application/json" id="demo">${JSON.stringify(demo).replaceAll('<','\\u003c')}</script>
<script type="module">${checks}</script></html>`);
