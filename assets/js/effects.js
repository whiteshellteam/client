/* ==========================================================================
   WhiteShell · effects
   滚动相关动效：分区入场（.rv）与首屏方块视差。
   开启「减少动态效果」时全部跳过。
   ========================================================================== */
(function (WS) {
  'use strict';

  /** 分区滚动入场 */
  function initReveal() {
    var items = WS.$$('.rv');
    if (!items.length) return;

    if (!('IntersectionObserver' in window)) {
      items.forEach(function (item) { item.classList.add('in'); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -8% 0px' });

    items.forEach(function (item) { observer.observe(item); });
  }

  /** 首屏方块轻微视差 */
  function initParallax() {
    if (WS.reducedMotion()) return;

    var host = document.getElementById('heroVisual');
    var layer = host ? WS.$('.mc-showcase', host) : null;
    if (!layer) return;

    var ticking = false;

    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var offset = Math.min(window.scrollY, window.innerHeight * 1.05) * 0.05;
        layer.style.transform = 'translate3d(0,' + offset.toFixed(2) + 'px,0)';
        ticking = false;
      });
    }, { passive: true });
  }


  /** FAQ 展开/收起：可随时反向；时长随距离自适应，避免短距离时看着像闪 */
  function initFaq() {
    var list = WS.$$('.faq details');
    if (!list.length) return;

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    var PAD = 24;   /* .ans 底部内边距；border-box 下算目标高度要带上 */

    list.forEach(function (item) {
      var summary = WS.$('summary', item);
      var ans = WS.$('.ans', item);
      if (!summary || !ans) return;

      var wantOpen = item.open;
      var timer = 0;
      var onDone = null;
      var lastClick = 0;

      /* 量一次「完全展开」的真实高度并缓存（需在 details 打开、内容已渲染时调用） */
      function measureFull() {
        if (item.__faqH) return item.__faqH;
        var h0 = ans.style.height;
        var p0 = ans.style.paddingBottom;
        var t0 = ans.style.transition;
        var d0 = ans.style.transitionDuration;
        ans.style.transition = 'none';
        ans.style.height = 'auto';
        ans.style.paddingBottom = PAD + 'px';
        var h = ans.offsetHeight;
        ans.style.transition = t0;
        ans.style.transitionDuration = d0;
        ans.style.height = h0;
        ans.style.paddingBottom = p0;
        ans.offsetHeight;
        item.__faqH = h;
        return h;
      }

      function onEnd(ev) {
        if (ev.propertyName === 'height') settle();
      }

      function settle() {
        window.clearTimeout(timer);
        ans.removeEventListener('transitionend', onEnd);
        var fn = onDone;
        onDone = null;
        if (fn) fn();
        ans.style.height = '';
        ans.style.paddingBottom = '';
        ans.style.transitionDuration = '';
        ans.style.willChange = '';
      }

      /* 时长随位移变化：短位移用短时长，长位移最长 0.42s，不会出现"一帧闪过" */
      function run(fromH, toH, padTo, done) {
        window.clearTimeout(timer);
        ans.removeEventListener('transitionend', onEnd);
        onDone = done;

        var dist = Math.abs(toH - fromH);
        var dur = Math.min(0.42, Math.max(0.2, dist / 520));

        ans.style.transition = 'none';
        ans.style.height = fromH + 'px';
        ans.style.paddingBottom = (fromH > 0 ? PAD : 0) + 'px';
        ans.style.willChange = 'height';
        ans.offsetHeight;              /* 钉住起点 */
        ans.style.transition = '';
        ans.style.transitionDuration = dur.toFixed(2) + 's, ' + dur.toFixed(2) + 's';

        window.requestAnimationFrame(function () {
          ans.style.height = toH + 'px';
          ans.style.paddingBottom = padTo + 'px';
        });

        ans.addEventListener('transitionend', onEnd);
        timer = window.setTimeout(settle, dur * 1000 + 180);
      }

      summary.addEventListener('click', function (e) {
        e.preventDefault();

        /* 100ms 内的连点直接忽略，避免快速双击造成"闪一下" */
        var now = Date.now();
        if (now - lastClick < 100) return;
        lastClick = now;

        wantOpen = !wantOpen;

        if (wantOpen) {
          if (!item.open) {
            ans.style.transition = 'none';
            ans.style.height = '0px';
            ans.style.paddingBottom = '0px';
            item.open = true;              /* 先渲染内容，但高度仍为 0 */
            ans.offsetHeight;
            var full = measureFull();
            run(0, full, PAD, function () {
              item.__faqH = ans.offsetHeight || item.__faqH;
            });
          } else {
            var from = ans.getBoundingClientRect().height;
            run(from, measureFull(), PAD, function () {
              item.__faqH = ans.offsetHeight || item.__faqH;
            });
          }
        } else {
          var back = ans.getBoundingClientRect().height;
          run(back, 0, 0, function () { item.open = false; });
        }
      });
    });

    window.addEventListener('resize', function () {
      list.forEach(function (d) { d.__faqH = 0; });
    }, { passive: true });
  }

  WS.effects = {
    init: function () {
      initReveal();
      initParallax();
      initFaq();
    }
  };
})(window.WS);
