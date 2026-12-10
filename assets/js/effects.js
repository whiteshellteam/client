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


  /** FAQ 展开/收起：可从任意中间状态反向，随时点随时响应 */
  function initFaq() {
    var list = WS.$$('.faq details');
    if (!list.length) return;

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    var PAD = 24;   /* .ans 的底部内边距；border-box 下算目标高度时要带上 */

    list.forEach(function (item) {
      var summary = WS.$('summary', item);
      var ans = WS.$('.ans', item);
      if (!summary || !ans) return;

      var wantOpen = item.open;    /* 目标状态，点击即翻转，不等动画结束 */
      var timer = 0;
      var onDone = null;

      /* 真实展开高度：临时切到 auto 量一次并缓存，窗口尺寸变化时作废 */
      function fullHeight() {
        if (item.__faqH) return item.__faqH;
        var prev = ans.style.cssText;
        ans.style.transition = 'none';
        ans.style.height = 'auto';
        ans.style.paddingBottom = PAD + 'px';
        var h = ans.offsetHeight;
        ans.style.cssText = prev;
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
      }

      function settle() {
        stop();
        if (onDone) {
          var fn = onDone;
          onDone = null;
          fn();
        }
        ans.style.height = '';
        ans.style.paddingBottom = '';
        ans.style.opacity = '';
      }

      /** 从"当前实际高度"出发动画到目标，所以中途反向也是连着的 */
      function animate(toH, padTo, opTo, done) {
        stop();
        onDone = done;

        var from = ans.getBoundingClientRect().height;
        ans.style.transition = 'none';
        ans.style.height = from + 'px';
        ans.offsetHeight;            /* 固定起点 */
        ans.style.transition = '';

        window.requestAnimationFrame(function () {
          ans.style.height = toH + 'px';
          ans.style.paddingBottom = padTo + 'px';
          ans.style.opacity = opTo;
        });

        ans.addEventListener('transitionend', onEnd);
        timer = window.setTimeout(settle, 560);
      }

      summary.addEventListener('click', function (e) {
        e.preventDefault();

        wantOpen = !wantOpen;

        if (wantOpen) {
          item.open = true;
          animate(fullHeight(), PAD, '1', function () {
            item.__faqH = ans.offsetHeight || item.__faqH;
          });
        } else {
          animate(0, 0, '0', function () {
            item.open = false;
          });
        }
      });
    });

    /* 窗口尺寸变化后高度缓存作废 */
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
