let isScrollTicking = false;

// Function to ensure active nav link matches current URL section
function setActiveNavByUrl() {
    const path = window.location.pathname.toLowerCase();
    const isHomePage = path === '/' || path === '/index.html' || path.endsWith('/_public_html/') || path.endsWith('/_public_html/index.html');
    
    if (!isHomePage) {
        let keyword = '';
        if (path.includes('/services')) {
            keyword = '/services';
        } else if (path.includes('/about')) {
            keyword = '/about';
        } else if (path.includes('/blogs')) {
            keyword = '/blogs';
        }

        if (keyword) {
            document.querySelectorAll('.nav-link').forEach(a => {
                const href = (a.getAttribute('href') || '').toLowerCase();
                if (href.includes(keyword)) {
                    a.classList.add('active');
                } else {
                    a.classList.remove('active');
                }
            });
        }
    }
}

function handleScrollUpdates() {
    const scrollY = window.scrollY;
    const isScrollPast20 = scrollY > 20;
    const isScrollPast400 = scrollY > 400;

    // --- READ PHASE ---
    // Read all section bounding boxes before making any DOM mutations
    const activeStates = [];
    const sectionIds = ['home', 'about', 'services', 'features', 'how-it-works', 'venue-services', 'service-areas', 'gallery', 'testimonials', 'faq', 'blog', 'contact'];
    sectionIds.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            const r = el.getBoundingClientRect();
            const isActive = r.top <= 80 && r.bottom > 80;
            activeStates.push({ id, isActive });
        }
    });

    // --- WRITE PHASE ---
    // 1. Update Navbar shadow
    const nb = document.getElementById('navbar');
    if (nb) {
        nb.classList.toggle('shadow-md', isScrollPast20);
        nb.style.boxShadow = isScrollPast20 ? '0 4px 20px rgba(0,0,0,0.08)' : 'none';
    }

    // 2. Update Scroll To Top button
    const scrollBtn = document.getElementById('scrollTop');
    if (scrollBtn) {
        scrollBtn.classList.toggle('visible', isScrollPast400);
    }

    // 3. Update active nav links
    const path = window.location.pathname.toLowerCase();
    const isHomePage = path === '/' || path === '/index.html' || path.endsWith('/_public_html/') || path.endsWith('/_public_html/index.html');
    if (isHomePage) {
        activeStates.forEach(({ id, isActive }) => {
            document.querySelectorAll(`.nav-link[href="#${id}"], .nav-link[href$="#${id}"]`).forEach(a => {
                a.classList.toggle('active', isActive);
            });
        });
    } else {
        setActiveNavByUrl();
    }

    isScrollTicking = false;
}

function requestScrollUpdate() {
    if (!isScrollTicking) {
        requestAnimationFrame(handleScrollUpdates);
        isScrollTicking = true;
    }
}

// Throttle scroll listener via requestAnimationFrame
window.addEventListener('scroll', requestScrollUpdate, { passive: true });

// Run initial check on DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
    setActiveNavByUrl();
    handleScrollUpdates();
});

// Mobile menu
window.menuOpen = false;
function toggleMenu() {
    window.menuOpen = !window.menuOpen;
    const m = document.getElementById('mobileMenu');
    if (m) {
        m.style.display = window.menuOpen ? 'flex' : 'none';
        m.style.flexDirection = 'column';
    }
    const icon = document.querySelector('#hamburgerBtn i');
    if (icon) {
        icon.classList.toggle('fa-bars', !window.menuOpen);
        icon.classList.toggle('fa-xmark', window.menuOpen);
    }
}
function closeMenu() {
    window.menuOpen = false;
    const m = document.getElementById('mobileMenu');
    if (m) m.style.display = 'none';
    const icon = document.querySelector('#hamburgerBtn i');
    if (icon) {
        icon.classList.add('fa-bars');
        icon.classList.remove('fa-xmark');
    }
}

// Scroll reveal
const revealObs = new IntersectionObserver((entries) => {
    entries.forEach((e, i) => {
        if (e.isIntersecting) {
            setTimeout(() => e.target.classList.add('visible'), i * 90);
            revealObs.unobserve(e.target);
        }
    });
}, { threshold: 0.1 });
document.querySelectorAll('.reveal, .reveal-left').forEach(el => revealObs.observe(el));

// Stagger children inside each section
document.querySelectorAll('.services-grid .service-card, .testimonials-grid .testimonial-card, .blog-grid .blog-card').forEach((el, i) => {
    el.style.transitionDelay = `${i * 80}ms`;
});

// Counter animation
function animateCounter(el, target, duration = 1800) {
    let start = 0;
    const step = target / (duration / 16);
    const timer = setInterval(() => {
        start += step;
        if (start >= target) { start = target; clearInterval(timer); }
        el.textContent = Math.floor(start).toLocaleString('ar') + (el.dataset.suffix || '');
    }, 16);
}
const counterObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
        if (e.isIntersecting) {
            animateCounter(e.target, parseInt(e.target.dataset.target));
            counterObs.unobserve(e.target);
        }
    });
}, { threshold: 0.5 });
document.querySelectorAll('[data-target]').forEach(el => counterObs.observe(el));

// Form submit
function handleSubmit() {
    const fName = document.getElementById('fName');
    const fPhone = document.getElementById('fPhone');
    if (!fName || !fPhone) return;

    const name = fName.value.trim();
    const phone = fPhone.value.trim();
    if (!name || !phone) {
        alert('يرجى إدخال الاسم ورقم الهاتف على الأقل.');
        return;
    }
    const alert_ = document.getElementById('successAlert');
    if (alert_) alert_.classList.remove('hidden');
    ['fName', 'fPhone', 'fService', 'fMsg'].forEach(id => {
        const input = document.getElementById(id);
        if (input) input.value = '';
    });
    if (alert_) setTimeout(() => alert_.classList.add('hidden'), 6000);
}
// faq
function toggleFaq(element) {
    if (element && element.parentElement) {
        element.parentElement.classList.toggle('active');
    }
}
//sidebar scroll
function toggleMobile() {
    const m = document.getElementById('mobileMenu');
    if (m) m.classList.toggle('open');
}
function closeMobile() {
    const m = document.getElementById('mobileMenu');
    if (m) m.classList.remove('open');
}

// scroll to top button
const scrollBtn = document.getElementById('scrollTop');
if (scrollBtn) {
    scrollBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

const observer = new IntersectionObserver(
    entries => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); }),
    { threshold: 0.1 }
);
document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));