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


  /** FAQ 展开/收起：高度 + 底部内边距 + 透明度同步过渡 */
  function initFaq() {
    var list = WS.$$('.faq details');
    if (!list.length) return;

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    var PAD = 24;   /* .ans 的底部内边距，收起时必须一起归零，否则会残留 24px 造成收尾跳动 */

    list.forEach(function (item) {
      var summary = WS.$('summary', item);
      var ans = WS.$('.ans', item);
      if (!summary || !ans) return;

      var busy = false;

      /* 高度、内边距、透明度三者在同一帧一起改，避免文字先消失再淡入 */
      function tween(to, padTo, opTo, done) {
        var fired = false;
        function finish() {
          if (fired) return;
          fired = true;
          ans.removeEventListener('transitionend', onEnd);
          window.clearTimeout(timer);
          done();
          ans.style.height = '';
          ans.style.paddingBottom = '';
          ans.style.opacity = '';
          busy = false;
        }
        function onEnd(ev) {
          if (ev.propertyName === 'height') finish();
        }
        requestAnimationFrame(function () {
          ans.style.height = to + 'px';
          ans.style.paddingBottom = padTo + 'px';
          ans.style.opacity = opTo;
        });
        ans.addEventListener('transitionend', onEnd);
        var timer = window.setTimeout(finish, 520);
      }

      summary.addEventListener('click', function (e) {
        e.preventDefault();
        if (busy) return;
        busy = true;

        if (item.open) {
          /* 收起：固定当前高度 → 与内边距、透明度同步归零 */
          ans.style.height = ans.offsetHeight + 'px';
          ans.style.paddingBottom = PAD + 'px';
          ans.style.opacity = '1';
          ans.offsetHeight;
          tween(0, 0, '0', function () { item.open = false; });
        } else {
          /* 展开：先压到 0 并量出真实高度，再在同一帧把三者一起放到目标值 */
          ans.style.height = '0px';
          ans.style.paddingBottom = '0px';
          ans.style.opacity = '0';
          item.open = true;
          /* box-sizing 是 border-box：height 含内边距，所以目标高度要加上底部留白，
             否则动画结束时高度会突然多出 24px，分割线就会"晚一步"往下跳 */
          var target = ans.scrollHeight + PAD;
          ans.offsetHeight;
          tween(target, PAD, '1', function () {});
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
