document.addEventListener("DOMContentLoaded", () => {
  const header = document.querySelector(".header");
  const nav = document.querySelector(".nav");
  const menuToggle = document.getElementById("menuToggle");

  /* 1. ПЛАВНАЯ НАВИГАЦИЯ */
  function getHeaderHeight() { return header ? header.offsetHeight : 0; }
  function scrollToSection(target) {
    if (!target) return;
    const targetPosition = target.getBoundingClientRect().top + window.scrollY - getHeaderHeight() - 10;
    window.scrollTo({ top: Math.max(0, targetPosition), behavior: "smooth" });
  }
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const href = link.getAttribute("href");
      if (!href || href === "#") return;
      const target = document.getElementById(href.slice(1));
      if (!target) return;
      event.preventDefault();
      scrollToSection(target);
    });
  });

  /* 2. МОБИЛЬНОЕ МЕНЮ */
  if (menuToggle && nav) {
    menuToggle.addEventListener("click", () => {
      nav.classList.toggle("open");
      menuToggle.classList.toggle("active");
      menuToggle.setAttribute("aria-expanded", nav.classList.contains("open"));
    });
    document.querySelectorAll(".nav a").forEach(link => {
      link.addEventListener("click", () => {
        nav.classList.remove("open");
        menuToggle.classList.remove("active");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* 3. ПОДСВЕТКА АКТИВНОГО РАЗДЕЛА */
  const navLinks = nav ? [...nav.querySelectorAll('a[href^="#"]')] : [];
  const observedSections = navLinks.map(link => document.getElementById(link.getAttribute("href").slice(1))).filter(Boolean);
  if ("IntersectionObserver" in window && observedSections.length) {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (visible.length) {
        const id = visible[0].target.id;
        navLinks.forEach(link => link.classList.toggle("active", link.getAttribute("href") === `#${id}`));
      }
    }, { rootMargin: `-${getHeaderHeight() + 10}px 0px -55% 0px`, threshold: [0, 0.15, 0.3, 0.5, 0.7] });
    observedSections.forEach(section => observer.observe(section));
  }

  /* 4. ПОЯВЛЕНИЕ ПРИ СКРОЛЛЕ */
  const revealElements = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add("visible"); obs.unobserve(entry.target); }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });
    revealElements.forEach(element => revealObserver.observe(element));
  } else {
    revealElements.forEach(element => element.classList.add("visible"));
  }

  /* 5. МОДАЛЬНОЕ ОКНО */
  const modal = document.getElementById("photoModal");
  const modalImage = document.getElementById("modalImage");
  const closeButton = document.getElementById("photoModalClose");
  const overlay = modal ? modal.querySelector(".photo-modal__overlay") : null;
  const photoItems = document.querySelectorAll(".timeline-item[data-photo]");
  let previousOverflow = "";

  function openPhoto(path) {
    if (!modal || !modalImage) return;
    modalImage.src = path; modal.classList.add("active"); modal.setAttribute("aria-hidden", "false");
    previousOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";
  }
  function closePhoto() {
    if (!modal || !modalImage || !modal.classList.contains("active")) return;
    modal.classList.remove("active"); modal.setAttribute("aria-hidden", "true"); document.body.style.overflow = previousOverflow;
    setTimeout(() => { if (!modal.classList.contains("active")) modalImage.src = ""; }, 350);
  }
  photoItems.forEach(item => {
    item.addEventListener("click", () => openPhoto(item.dataset.photo));
    item.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openPhoto(item.dataset.photo); } });
  });
  if (closeButton) closeButton.addEventListener("click", closePhoto);
  if (overlay) overlay.addEventListener("click", closePhoto);
  document.addEventListener("keydown", event => { if (event.key === "Escape") closePhoto(); });

  /* 6. ИНТЕРАКТИВ: СЛАЙДЕР ДО/ПОСЛЕ (WIREFRAME -> FINAL) */
  const slider = document.getElementById("comparisonSlider");
  const wireframeLayer = document.getElementById("wireframeLayer");
  const sliderHandle = document.getElementById("sliderHandle");

  if (slider && wireframeLayer && sliderHandle) {
    let isDragging = false;
    let currentPercentage = 50;

    const updateSlider = (clientX) => {
      const rect = slider.getBoundingClientRect();
      let percentage = ((clientX - rect.left) / rect.width) * 100;
      percentage = Math.max(2, Math.min(98, percentage));
      currentPercentage = percentage;
      
      wireframeLayer.style.width = `${percentage}%`;
      sliderHandle.style.left = `${percentage}%`;
    };

    // События мыши
    slider.addEventListener("mousedown", (e) => { 
      isDragging = true; 
      updateSlider(e.clientX); 
      e.preventDefault();
    });
    
    window.addEventListener("mousemove", (e) => { 
      if (isDragging) {
        e.preventDefault();
        updateSlider(e.clientX); 
      }
    });
    
    window.addEventListener("mouseup", () => { isDragging = false; });

    // События тачскрина (мобильные устройства)
    slider.addEventListener("touchstart", (e) => { 
      isDragging = true; 
      updateSlider(e.touches[0].clientX); 
    }, { passive: true });
    
    window.addEventListener("touchmove", (e) => { 
      if (isDragging) {
        updateSlider(e.touches[0].clientX);
        e.preventDefault();
      }
    }, { passive: false });
    
    window.addEventListener("touchend", () => { isDragging = false; });

    // Инициализация позиции ползунка
    wireframeLayer.style.width = "50%";
    sliderHandle.style.left = "50%";
  }

  /* 7. 3D-ВРАЩЕНИЕ ПЛАСТИКОВОГО ДЕРЖАТЕЛЯ */
  const badgeCard = document.getElementById("badgeCard");
  if (badgeCard) {
    let rotateX = 4, rotateY = -12, targetX = 4, targetY = -12;
    let isDragging = false, isIdle = true, idleTimer = null;
    let lastPointerX = 0, lastPointerY = 0, velocityX = 0, velocityY = 0, rafId = null;

    function applyTransform() { badgeCard.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`; }
    function startIdle() {
      if (isIdle) return; isIdle = true; badgeCard.classList.add("is-idle"); badgeCard.style.transform = "";
    }
    function stopIdle() {
      if (!isIdle) return; isIdle = false; badgeCard.classList.remove("is-idle");
      const computed = window.getComputedStyle(badgeCard);
      const matrix = computed.transform;
      if (matrix && matrix !== "none") {
        const values = matrix.match(/matrix3d\((.+)\)/) || matrix.match(/matrix\((.+)\)/);
        if (values) {
          const parts = values[1].split(",").map(parseFloat);
          if (parts.length === 6) rotateY = Math.atan2(parts[2], parts[0]) * 180 / Math.PI;
          else if (parts.length === 16) rotateY = Math.atan2(parts[2], parts[0]) * 180 / Math.PI;
        }
      }
      targetX = rotateX; targetY = rotateY; applyTransform();
    }
    function scheduleIdle() {
      clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (!isDragging) startIdle(); }, 2500);
    }

    badgeCard.classList.add("is-idle");

    badgeCard.addEventListener("pointerdown", (event) => {
      isDragging = true; stopIdle(); clearTimeout(idleTimer);
      lastPointerX = event.clientX; lastPointerY = event.clientY; velocityX = 0; velocityY = 0;
      badgeCard.setPointerCapture(event.pointerId); badgeCard.style.transition = "none";
    });

    badgeCard.addEventListener("pointermove", (event) => {
      if (!isDragging) return;
      const dx = event.clientX - lastPointerX; const dy = event.clientY - lastPointerY;
      velocityY = dx * 0.6; velocityX = -dy * 0.4;
      targetY += velocityY; targetX += velocityX;
      targetX = Math.max(-60, Math.min(60, targetX));
      rotateX = targetX; rotateY = targetY; applyTransform();
      lastPointerX = event.clientX; lastPointerY = event.clientY;
    });

    function endDrag() {
      if (!isDragging) return; isDragging = false; badgeCard.style.transition = "transform 0.15s ease-out";
      function inertia() {
        if (isDragging) return;
        if (Math.abs(velocityX) < 0.05 && Math.abs(velocityY) < 0.05) { scheduleIdle(); return; }
        velocityX *= 0.92; velocityY *= 0.92; targetX += velocityX; targetY += velocityY;
        targetX = Math.max(-60, Math.min(60, targetX)); rotateX = targetX; rotateY = targetY; applyTransform();
        rafId = requestAnimationFrame(inertia);
      }
      cancelAnimationFrame(rafId); inertia();
    }

    badgeCard.addEventListener("pointerup", endDrag);
    badgeCard.addEventListener("pointercancel", endDrag);
    badgeCard.addEventListener("lostpointercapture", endDrag);

    badgeCard.addEventListener("dblclick", () => {
      cancelAnimationFrame(rafId); isDragging = false; targetX = 4; targetY = -12; rotateX = targetX; rotateY = targetY;
      badgeCard.style.transition = "transform 0.8s cubic-bezier(0.16, 1, 0.3, 1)"; applyTransform();
      setTimeout(() => { badgeCard.style.transition = ""; startIdle(); }, 800);
    });

    badgeCard.addEventListener("pointerenter", () => { if (!isDragging) stopIdle(); });
    badgeCard.addEventListener("pointerleave", () => { if (!isDragging) scheduleIdle(); });
  }
});