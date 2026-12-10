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


  /** FAQ 展开：高度 + 透明度平滑过渡（不是瞬间弹开） */
  function initFaq() {
    var list = WS.$$('.faq details');
    if (!list.length) return;

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;   /* 系统开启「减少动态效果」时保持原生行为 */

    list.forEach(function (item) {
      var summary = WS.$('summary', item);
      var ans = WS.$('.ans', item);
      if (!summary || !ans) return;

      var busy = false;

      /* 把当前高度动画到目标高度，结束后清掉内联样式 */
      function tween(to, done) {
        var fired = false;
        function finish() {
          if (fired) return;
          fired = true;
          ans.removeEventListener('transitionend', onEnd);
          window.clearTimeout(timer);
          ans.style.height = '';
          ans.style.opacity = '';
          busy = false;
          done();
        }
        function onEnd(ev) {
          if (ev.propertyName === 'height') finish();
        }
        requestAnimationFrame(function () {
          ans.style.height = to + 'px';
        });
        ans.addEventListener('transitionend', onEnd);
        var timer = window.setTimeout(finish, 520);
      }

      summary.addEventListener('click', function (e) {
        e.preventDefault();
        if (busy) return;
        busy = true;

        if (item.open) {
          /* 收起：固定当前高度 → 动画到 0 → 再移除 open */
          ans.style.height = ans.offsetHeight + 'px';
          ans.style.opacity = '1';
          ans.offsetHeight;                     /* 强制回流，让起始高度生效 */
          tween(0, function () { item.open = false; });
        } else {
          /* 展开：先压到 0，再量真实高度，避免一帧闪现 */
          ans.style.height = '0px';
          ans.style.opacity = '0';
          item.open = true;
          var target = ans.scrollHeight;
          ans.style.height = '0px';
          ans.style.opacity = '0';
          ans.offsetHeight;
          requestAnimationFrame(function () {
            ans.style.opacity = '1';
            tween(target, function () {});
          });
        }
      });
    });
  }

  WS.effects = {
    init: function () {
      initReveal();
      initParallax();
      initFaq();
    }
  };
})(window.WS);
