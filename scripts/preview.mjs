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

// A fixed date and guest-only state make the assessment reproducible without a server.
writeFileSync('dist/복복모아-이사시연.html', app.replace('<html ', '<html data-demo="move" '));
