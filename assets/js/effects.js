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


  /** FAQ 展开/收起：任意时刻可反向，首次打开也有完整动画 */
  function initFaq() {
    var list = WS.$$('.faq details');
    if (!list.length) return;

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    var PAD = 24;   /* .ans 底部内边距；border-box 下目标高度要带上 */

    list.forEach(function (item) {
      var summary = WS.$('summary', item);
      var ans = WS.$('.ans', item);
      if (!summary || !ans) return;

      var wantOpen = item.open;
      var timer = 0;
      var onDone = null;

      function transitionOn() { ans.style.transition = ''; }
      function transitionOff() { ans.style.transition = 'none'; }

      /* 量一次「完全展开」的真实高度并缓存；必须在 details 打开、内容已渲染时调用 */
      function measureFull() {
        if (item.__faqH) return item.__faqH;
        var h0 = ans.style.height;
        var p0 = ans.style.paddingBottom;
        var t0 = ans.style.transition;
        ans.style.transition = 'none';
        ans.style.height = 'auto';
        ans.style.paddingBottom = PAD + 'px';
        var h = ans.offsetHeight;
        ans.style.transition = t0;
        ans.style.height = h0;
        ans.style.paddingBottom = p0;
        ans.offsetHeight;
        item.__faqH = h;
        return h;
      }

      function onEnd(ev) {
        if (ev.propertyName === 'height') settle();
      }

      function stop() {
        window.clearTimeout(timer);
        ans.removeEventListener('transitionend', onEnd);
        onDone = null;
      }

      function settle() {
        window.clearTimeout(timer);
        ans.removeEventListener('transitionend', onEnd);
        var fn = onDone;
        onDone = null;
        if (fn) fn();
        ans.style.height = '';
        ans.style.paddingBottom = '';
        ans.style.opacity = '';
      }

      /** 从 fromH 动画到 toH；先钉住起点再放开过渡，中途反向不会跳 */
      function run(fromH, toH, padTo, opTo, done) {
        stop();
        onDone = done;

        transitionOff();
        ans.style.height = fromH + 'px';
        ans.style.paddingBottom = (fromH > 0 ? PAD : 0) + 'px';
        ans.style.opacity = opTo === '0' ? '1' : '0';
        ans.offsetHeight;           /* 让起点生效 */
        transitionOn();

        window.requestAnimationFrame(function () {
          ans.style.height = toH + 'px';
          ans.style.paddingBottom = padTo + 'px';
          ans.style.opacity = opTo;
        });

        ans.addEventListener('transitionend', onEnd);
        timer = window.setTimeout(settle, 620);
      }

      summary.addEventListener('click', function (e) {
        e.preventDefault();
        wantOpen = !wantOpen;

        if (wantOpen) {
          if (!item.open) {
            /* 首次/关闭态打开：先让内容渲染出来，同时把高度钉在 0，避免瞬间撑开 */
            transitionOff();
            ans.style.height = '0px';
            ans.style.paddingBottom = '0px';
            ans.style.opacity = '0';
            item.open = true;
            ans.offsetHeight;
            var full = measureFull();
            run(0, full, PAD, '1', function () {
              item.__faqH = ans.offsetHeight || item.__faqH;
            });
          } else {
            /* 展开途中反向：从当前高度接着长回去 */
            var from = ans.getBoundingClientRect().height;
            run(from, measureFull(), PAD, '1', function () {
              item.__faqH = ans.offsetHeight || item.__faqH;
            });
          }
        } else {
          var back = ans.getBoundingClientRect().height;
          run(back, 0, 0, '0', function () { item.open = false; });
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
