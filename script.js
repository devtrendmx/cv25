// Devtrendmx — interacciones ligeras y sin dependencias externas
document.addEventListener('DOMContentLoaded', function () {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Reveal al hacer scroll ---------- */
    const revealElements = document.querySelectorAll('[data-reveal]');

    if (reduceMotion || !('IntersectionObserver' in window)) {
        revealElements.forEach(function (el) { el.classList.add('is-visible'); });
    } else {
        const revealObserver = new IntersectionObserver(function (entries, observer) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

        revealElements.forEach(function (el) { revealObserver.observe(el); });
    }

    /* ---------- Contadores ---------- */
    function animateCounter(el) {
        const target = Number(el.dataset.count) || 0;
        if (reduceMotion) {
            el.textContent = String(target);
            return;
        }

        const duration = 1400;
        const startTime = performance.now();

        function step(now) {
            const progress = Math.min((now - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            el.textContent = String(Math.round(target * eased));
            if (progress < 1) requestAnimationFrame(step);
        }

        requestAnimationFrame(step);
    }

    const counters = document.querySelectorAll('.stat-number');
    if ('IntersectionObserver' in window) {
        const counterObserver = new IntersectionObserver(function (entries, observer) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    animateCounter(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.5 });

        counters.forEach(function (el) { counterObserver.observe(el); });
    } else {
        counters.forEach(animateCounter);
    }

    /* ---------- Menú móvil ---------- */
    const menuToggle = document.getElementById('menu-toggle');
    const mobileMenu = document.getElementById('mobile-menu');

    function setMenu(open) {
        if (!menuToggle || !mobileMenu) return;
        mobileMenu.classList.toggle('hidden', !open);
        menuToggle.setAttribute('aria-expanded', String(open));
        menuToggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
        menuToggle.innerHTML = '<i class="fa-solid fa-' + (open ? 'xmark' : 'bars') + ' text-lg" aria-hidden="true"></i>';
    }

    if (menuToggle && mobileMenu) {
        menuToggle.addEventListener('click', function () {
            setMenu(mobileMenu.classList.contains('hidden'));
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') setMenu(false);
        });

        document.addEventListener('click', function (e) {
            if (!mobileMenu.contains(e.target) && !menuToggle.contains(e.target)) setMenu(false);
        });
    }

    /* ---------- Scroll suave (delegado, incluye los enlaces del menú móvil) ---------- */
    document.addEventListener('click', function (e) {
        const link = e.target.closest('a[href^="#"]');
        if (!link) return;

        const hash = link.getAttribute('href');
        if (!hash || hash === '#') return;

        let target;
        try {
            target = document.querySelector(hash);
        } catch (error) {
            return;
        }
        if (!target) return;

        // Si el destino es un grupo filtrable, mostramos todo primero
        if (target.matches && target.matches('[data-filter-item]')) applyFilter('todos');

        e.preventDefault();
        const top = target.getBoundingClientRect().top + window.pageYOffset - 90;
        window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
        setMenu(false);
        if (history.replaceState) history.replaceState(null, '', hash);
    });

    /* ---------- Navbar y enlace activo ---------- */
    const nav = document.querySelector('.site-nav');
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.site-nav a[href^="#"]');

    function updateNav() {
        if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 20);

        let current = 'inicio';
        sections.forEach(function (section) {
            if (section.offsetTop <= window.scrollY + 140) current = section.id;
        });

        navLinks.forEach(function (link) {
            const active = link.getAttribute('href') === '#' + current;
            link.classList.toggle('is-active', active);
            if (active) link.setAttribute('aria-current', 'true');
            else link.removeAttribute('aria-current');
        });
    }

    updateNav();
    window.addEventListener('scroll', updateNav, { passive: true });

    /* ---------- Formulario: prepara un correo sin servidor ---------- */
    const form = document.getElementById('contact-form');
    const status = document.getElementById('form-status');

    function showStatus(message, ok) {
        if (!status) return;
        status.textContent = message;
        status.className = 'text-sm rounded-xl px-4 py-3 ' +
            (ok ? 'bg-accent-soft text-accent-dark' : 'bg-red-50 text-red-700');
        status.classList.remove('hidden');
    }

    if (form) {
        form.addEventListener('submit', function (e) {
            e.preventDefault();

            const data = new FormData(form);
            const nombre = String(data.get('nombre') || '').trim();
            const email = String(data.get('email') || '').trim();
            const empresa = String(data.get('empresa') || '').trim();
            const mensaje = String(data.get('mensaje') || '').trim();

            if (!nombre || !email || !mensaje) {
                showStatus('Por favor, completa nombre, correo y mensaje.', false);
                return;
            }

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                showStatus('Ingresa un correo electrónico válido.', false);
                return;
            }

            const asunto = 'Consulta web' + (empresa ? ' - ' + empresa : '') + ' - ' + nombre;
            const cuerpo = 'Nombre: ' + nombre + '\nCorreo: ' + email +
                (empresa ? '\nEmpresa: ' + empresa : '') + '\n\nMensaje:\n' + mensaje;
            const mailto = 'mailto:devtrendmx@gmail.com?subject=' +
                encodeURIComponent(asunto) + '&body=' + encodeURIComponent(cuerpo);

            showStatus('Abriendo tu correo… si no se abre, escríbeme a devtrendmx@gmail.com.', true);
            window.location.href = mailto;
        });

        form.querySelectorAll('input, textarea').forEach(function (field) {
            field.addEventListener('input', function () {
                if (status) status.classList.add('hidden');
            });
        });
    }

    /* ---------- Filtro del catálogo (solo en soluciones.html) ---------- */
    const filterButtons = document.querySelectorAll('[data-filter]');
    const filterGroups = document.querySelectorAll('[data-filter-item]');

    function applyFilter(filter) {
        filterButtons.forEach(function (btn) {
            const active = btn.dataset.filter === filter;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-pressed', String(active));
        });

        filterGroups.forEach(function (group) {
            const show = filter === 'todos' || group.dataset.filterItem === filter;
            group.classList.toggle('hidden', !show);
        });
    }

    if (filterButtons.length && filterGroups.length) {
        filterButtons.forEach(function (btn) {
            btn.addEventListener('click', function () { applyFilter(btn.dataset.filter); });
        });
    }

    /* ---------- Año del footer ---------- */
    const year = document.getElementById('year');
    if (year) year.textContent = String(new Date().getFullYear());
});
