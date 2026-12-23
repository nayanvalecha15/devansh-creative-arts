document.querySelectorAll('[data-yt]').forEach(function (b) {
  b.addEventListener('click', function () {
    var box = document.createElement('div');
    box.className = 'video';
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + b.getAttribute('data-yt') + '?autoplay=1&rel=0&cc_load_policy=1';
    f.title = b.getAttribute('aria-label') || 'Video';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    box.appendChild(f);
    b.replaceWith(box);
  });
});
