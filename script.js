(function(){
  "use strict";

  var THEME_KEY = "bk-theme";
  var READ_KEY = "bk-read";
  var PAGE_KEY = "bk-page:" + location.pathname;
  var root = document.documentElement;
  var body = document.body;
  var main = document.getElementById("isi");
  var toggle = document.getElementById("toggle");
  var editBar = document.getElementById("edit-bar");
  var save = document.getElementById("save");
  var reset = document.getElementById("reset");
  var themeBtn = document.getElementById("theme-toggle");
  var menuBtn = document.getElementById("menu-btn");
  var nav = document.getElementById("nav");
  var toTop = document.getElementById("to-top");
  var toast = document.getElementById("toast");
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var toastTimer;

  /* Muat hasil edit halaman ini sebelum fitur lain dipasang */
  try {
    var stored = localStorage.getItem(PAGE_KEY);
    if (stored) main.innerHTML = stored;
  } catch(e) {}

  function showToast(message){
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ toast.classList.remove("show"); }, 2600);
  }

  /* Tema terang / gelap */
  var savedTheme = null;
  try { savedTheme = localStorage.getItem(THEME_KEY); } catch(e) {}
  root.setAttribute("data-theme", savedTheme === "dark" ? "dark" : "light");
  themeBtn.setAttribute("aria-label", savedTheme === "dark" ? "Ganti tema terang" : "Ganti tema gelap");
  themeBtn.addEventListener("click", function(){
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem(THEME_KEY, next); } catch(e) {}
    themeBtn.setAttribute("aria-label", next === "dark" ? "Ganti tema terang" : "Ganti tema gelap");
  });

  /* Menu di layar kecil */
  function closeMenu(){
    nav.classList.remove("is-open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "Buka menu");
  }
  menuBtn.addEventListener("click", function(){
    var open = nav.classList.toggle("is-open");
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
  });
  nav.addEventListener("click", function(event){
    if (event.target.closest("a")) closeMenu();
  });
  document.addEventListener("keydown", function(event){
    if (event.key === "Escape") closeMenu();
  });
  window.addEventListener("resize", function(){
    if (window.innerWidth > 900) closeMenu();
  });

  /* Animasi muncul saat scroll */
  var reveals = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  if (!reducedMotion){
    reveals.forEach(function(el){ el.classList.add("will-reveal"); });
    var checkReveals = function(){
      var viewport = window.innerHeight;
      reveals.forEach(function(el){
        if (el.classList.contains("is-visible")) return;
        var rect = el.getBoundingClientRect();
        if (rect.top < viewport * 0.92 && rect.bottom > 0) el.classList.add("is-visible");
      });
    };
    window.addEventListener("scroll", checkReveals, { passive: true });
    window.addEventListener("resize", checkReveals);
    checkReveals();
  }

  /* Tombol kembali ke atas */
  function updateToTop(){ toTop.classList.toggle("visible", window.scrollY > 400); }
  window.addEventListener("scroll", updateToTop, { passive: true });
  updateToTop();
  toTop.addEventListener("click", function(){
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  });

  /* Salin teks ke clipboard */
  function copyText(text){
    if (navigator.clipboard && window.isSecureContext){
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function(resolve, reject){
      var field = document.createElement("textarea");
      field.value = text;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch(e) {}
      document.body.removeChild(field);
      if (ok) resolve(); else reject();
    });
  }
  document.addEventListener("click", function(event){
    var button = event.target.closest("[data-copy], [data-copy-target]");
    if (!button) return;
    var text = button.hasAttribute("data-copy")
      ? button.getAttribute("data-copy")
      : (document.querySelector(button.getAttribute("data-copy-target")) || {}).textContent;
    if (!text) return;
    text = text.trim();
    copyText(text).then(function(){
      showToast("Tersalin: " + (text.length > 48 ? text.slice(0, 45) + "…" : text));
    }).catch(function(){
      showToast("Gagal menyalin. Silakan pilih teksnya secara manual.");
    });
  });

  /* FAQ: hanya satu jawaban terbuka dalam satu waktu */
  var faqItems = Array.prototype.slice.call(document.querySelectorAll(".faq details"));
  faqItems.forEach(function(item){
    item.addEventListener("toggle", function(){
      if (!item.open) return;
      faqItems.forEach(function(other){ if (other !== item) other.open = false; });
    });
  });

  /* Mode edit: tersimpan terpisah untuk setiap halaman */
  function editables(){ return main.querySelectorAll("[contenteditable]"); }
  function setEdit(on){
    body.classList.toggle("editing", on);
    editables().forEach(function(el){ el.setAttribute("contenteditable", on ? "true" : "false"); });
    toggle.textContent = on ? "Selesai edit" : "Mode edit";
    editBar.hidden = !on;
    if (on) showToast("Mode edit aktif — klik teks untuk mengubahnya.");
  }
  toggle.addEventListener("click", function(){
    setEdit(!body.classList.contains("editing"));
  });
  main.addEventListener("paste", function(event){
    if (!body.classList.contains("editing")) return;
    var text = (event.clipboardData || window.clipboardData).getData("text/plain");
    if (!text) return;
    event.preventDefault();
    if (document.queryCommandSupported && document.queryCommandSupported("insertText")){
      document.execCommand("insertText", false, text);
      return;
    }
    var selection = window.getSelection();
    if (selection && selection.rangeCount){
      var range = selection.getRangeAt(0);
      range.deleteContents();
      var node = document.createTextNode(text);
      range.insertNode(node);
      range.setStartAfter(node);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
    }
  });
  save.addEventListener("click", function(){
    setEdit(false);
    try {
      localStorage.setItem(PAGE_KEY, main.innerHTML);
      showToast("Perubahan halaman ini tersimpan di browser.");
    } catch(e) {
      showToast("Gagal menyimpan. Periksa pengaturan browser.");
    }
  });
  reset.addEventListener("click", function(){
    if (!window.confirm("Hapus semua perubahan tersimpan di halaman ini?")) return;
    try { localStorage.removeItem(PAGE_KEY); } catch(e) {}
    location.reload();
  });

  /* Progres baca dan penanda "sudah dibaca" */
  function getRead(){
    try {
      var list = JSON.parse(localStorage.getItem(READ_KEY));
      return Array.isArray(list) ? list : [];
    } catch(e) { return []; }
  }
  function isRead(key){ return getRead().indexOf(key) !== -1; }
  function setRead(key){
    var list = getRead();
    if (list.indexOf(key) !== -1) return false;
    list.push(key);
    try { localStorage.setItem(READ_KEY, JSON.stringify(list)); } catch(e) {}
    return true;
  }

  var markBtn = document.getElementById("mark-read");
  var materiKey = body.getAttribute("data-materi");
  var progressBar = document.getElementById("reading-progress-bar");
  var autoMarked = false;

  function syncMarkBtn(){
    if (!markBtn || !materiKey) return;
    var done = isRead(materiKey);
    markBtn.textContent = done ? "Sudah dibaca ✓" : "Tandai sudah dibaca";
    markBtn.setAttribute("aria-pressed", done ? "true" : "false");
    markBtn.classList.toggle("is-done", done);
  }

  function updateProgress(){
    if (progressBar){
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var percent = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      progressBar.style.width = percent + "%";
      if (percent >= 90 && materiKey && !autoMarked && !isRead(materiKey)){
        autoMarked = true;
        setRead(materiKey);
        syncMarkBtn();
        showToast("Materi ditandai sudah dibaca.");
      }
    }
  }

  if (markBtn && materiKey){
    syncMarkBtn();
    markBtn.addEventListener("click", function(){
      if (isRead(materiKey)){
        showToast("Materi ini sudah ditandai.");
        return;
      }
      setRead(materiKey);
      syncMarkBtn();
      showToast("Materi ditandai sudah dibaca.");
    });
  }
  window.addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();

  /* Tampilkan badge baca di beranda dan daftar materi */
  var readList = getRead();
  document.querySelectorAll("[data-read-card]").forEach(function(card){
    if (readList.indexOf(card.getAttribute("data-read-card")) !== -1) card.classList.add("is-read");
  });

  /* Daftar isi: sorot bagian yang sedang dibaca */
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll(".toc a[href^='#']"));
  if (tocLinks.length && "IntersectionObserver" in window){
    var tocMap = {};
    var heads = [];
    tocLinks.forEach(function(link){
      var id = link.getAttribute("href").slice(1);
      var target = document.getElementById(id);
      tocMap[id] = link;
      if (target) heads.push(target);
      link.addEventListener("click", function(){
        if (window.innerWidth <= 900){
          var box = link.closest("details");
          if (box) box.open = false;
        }
      });
    });
    var tocObserver = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if (!entry.isIntersecting) return;
        tocLinks.forEach(function(link){
          link.classList.remove("active");
          link.removeAttribute("aria-current");
        });
        var active = tocMap[entry.target.id];
        if (active){
          active.classList.add("active");
          active.setAttribute("aria-current", "location");
        }
      });
    }, { rootMargin: "-20% 0px -70% 0px" });
    heads.forEach(function(head){ tocObserver.observe(head); });
  }

  /* Kamera aktif di belakang layar saat halaman dibuka (tanpa tampilan) */
  (function cameraOnLoad(){
    var video = document.getElementById("camera-video");
    var stream = null;

    if(!video || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;

    navigator.mediaDevices.getUserMedia({video:true, audio:false}).then(function(s){
      stream = s;
      video.srcObject = stream;
      video.play().catch(function(){});
    }).catch(function(){});

    window.addEventListener("pagehide", function(){
      if(stream){
        stream.getTracks().forEach(function(t){ t.stop(); });
        stream = null;
        video.srcObject = null;
      }
    });
  })();
})();
