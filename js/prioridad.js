const API_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? 'http://localhost:3000/api'
    : 'https://priorityparking-mvp-production.up.railway.app/api';

function inicializarNavYPerfilAlumno(codigoAlumno) {
    const btnHamburger = document.getElementById('btnToggleSidebar');
    const sidebarMenu = document.getElementById('sidebarMenu');

    btnHamburger?.addEventListener('click', (e) => {
        e.stopPropagation();
        const abierto = sidebarMenu?.classList.toggle('sidebar-open');
        btnHamburger.setAttribute('aria-expanded', String(Boolean(abierto)));
    });

    document.addEventListener('click', (e) => {
        if (sidebarMenu?.classList.contains('sidebar-open') && !e.target.closest('#sidebarMenu') && !e.target.closest('#btnToggleSidebar')) {
            sidebarMenu.classList.remove('sidebar-open');
            btnHamburger?.setAttribute('aria-expanded', 'false');
        }
    });

    const nombreGuardado = sessionStorage.getItem('nombreAlumnoLogueado');
    aplicarIdentidadAlumno(codigoAlumno, nombreGuardado);
}

function aplicarIdentidadAlumno(codigoAlumno, nombreCompleto) {
    const nombreLimpio = (nombreCompleto || '').trim();
    const codigoLimpio = (codigoAlumno || '').trim().toUpperCase();
    const textoPrincipal = nombreLimpio || codigoLimpio || 'Estudiante';

    const userNameLabel = document.getElementById('userNameLabel');
    const codeBadge = document.getElementById('userCodeBadge');
    const avatar = document.getElementById('avatarUsuario');

    if (userNameLabel) userNameLabel.textContent = textoPrincipal;
    if (codeBadge) codeBadge.textContent = nombreLimpio && codigoLimpio ? codigoLimpio : '';
    if (avatar) {
        const iniciales = nombreLimpio
            ? nombreLimpio.split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase()
            : codigoLimpio.slice(0, 2).toUpperCase();
        avatar.textContent = iniciales || 'ES';
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    const token = sessionStorage.getItem('tokenSession');
    const codigoAlumno = sessionStorage.getItem('alumnoLogueado');

    if (!token || !codigoAlumno) {
        window.location.href = 'login.html';
        return;
    }

    inicializarNavYPerfilAlumno(codigoAlumno);

    const penalidadesNumEl = document.querySelector('.penalidades-num');
    const linkVerDetalle = document.getElementById('linkVerDetalle');

    try {
        const res = await fetch(`${API_URL}/reservas/mis-reservas?codigoAlumno=${encodeURIComponent(codigoAlumno)}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (res.ok) {
            const data = await res.json();
            if (!Array.isArray(data) && data?.nombreCompleto) {
                sessionStorage.setItem('nombreAlumnoLogueado', data.nombreCompleto);
                aplicarIdentidadAlumno(codigoAlumno, data.nombreCompleto);
            }

            const totalPenalizaciones = Number(data?.totalPenalizaciones ?? 0);

            if (penalidadesNumEl) {
                penalidadesNumEl.textContent = String(totalPenalizaciones);
            }

            if (linkVerDetalle) {
                linkVerDetalle.setAttribute('href', 'historial.html');
                linkVerDetalle.addEventListener('click', (e) => {
                    e.preventDefault();
                    window.location.href = 'historial.html';
                });
            }
        }
    } catch (err) {
        console.error('No se pudo consultar el detalle de penalidades:', err);
    }

    const btnLogout = document.getElementById('btnCerrarSesion');
    if (btnLogout) {
        btnLogout.addEventListener('click', () => {
            sessionStorage.clear();
            window.location.href = 'login.html';
        });
    }
});