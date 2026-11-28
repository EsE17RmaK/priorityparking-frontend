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

    let todasLasReservas = [];
    let vistaActual = 'PROXIMAS';

    const container = document.getElementById('listaReservasContainer');
    const tabProximas = document.getElementById('tabProximas');
    const tabAnteriores = document.getElementById('tabAnteriores');

    try {
        const res = await fetch(`${API_URL}/reservas/mis-reservas?codigoAlumno=${encodeURIComponent(codigoAlumno)}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!res.ok) {
            container.innerHTML = '<p style="text-align:center;color:#64748b;padding:2rem;">No se pudieron cargar las reservas.</p>';
            return;
        }

        const data = await res.json();
        if (!Array.isArray(data) && data?.nombreCompleto) {
            sessionStorage.setItem('nombreAlumnoLogueado', data.nombreCompleto);
            aplicarIdentidadAlumno(codigoAlumno, data.nombreCompleto);
        }

        todasLasReservas = Array.isArray(data)
            ? data
            : (Array.isArray(data?.reservas) ? data.reservas : []);

        renderizar();
    } catch (e) {
        container.innerHTML = '<p style="text-align:center;color:#dc2626;padding:2rem;">Error al comunicarse con el servidor.</p>';
    }

    tabProximas?.addEventListener('click', () => {
        tabProximas.classList.add('active');
        tabAnteriores?.classList.remove('active');
        vistaActual = 'PROXIMAS';
        renderizar();
    });

    tabAnteriores?.addEventListener('click', () => {
        tabAnteriores.classList.add('active');
        tabProximas?.classList.remove('active');
        vistaActual = 'ANTERIORES';
        renderizar();
    });

    function renderizar() {
        const hoyLima = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });

        const filtradas = todasLasReservas.filter(r => {
            const fRes = String(r.fecha_reserva || '').split('T')[0];
            return vistaActual === 'PROXIMAS' ? fRes >= hoyLima : fRes < hoyLima;
        });

        if (filtradas.length === 0) {
            container.innerHTML = `<p style="text-align:center;color:#64748b;padding:2rem;">No tienes reservas ${vistaActual.toLowerCase()}.</p>`;
            return;
        }

        container.innerHTML = filtradas.map((r) => {
            const fecha = String(r.fecha_reserva || '').split('T')[0];
            const hora = String(r.hora_llegada_programada || '').substring(0, 5);
            const estado = r.estado_reserva || 'PENDIENTE';
            const tieneQr = Boolean(r.qr_code) && ['PENDIENTE', 'EN_CURSO', 'COMPLETADA'].includes(estado);

            let badgeClass = 'badge-pendiente';
            if (estado === 'COMPLETADA' || estado === 'EN_CURSO' || estado === 'FINALIZADA') {
                badgeClass = 'badge-confirmada';
            } else if (estado === 'EXPIRADA' || estado === 'CANCELADA') {
                badgeClass = 'badge-expirada';
            }

            return `
                <div class="reserva-item">
                    <div>
                        <strong>${fecha} · ${hora} · Aforo General</strong><br>
                        <span class="badge-estado ${badgeClass}">${estado}</span>
                    </div>
                    <div class="reserva-acciones">
                        ${tieneQr ? `<button type="button" class="btn-qr" onclick="verQrReserva(${r.id_reserva})">Ver QR</button>` : ''}
                        ${estado === 'PENDIENTE' ? `<button type="button" class="btn-cancel" onclick="cancelarReserva('${fecha}')">Cancelar</button>` : ''}
                    </div>
                </div>
            `;
        }).join('');
    }

    window.verQrReserva = (idReserva) => {
        const reserva = todasLasReservas.find(item => Number(item.id_reserva) === Number(idReserva));
        if (!reserva || !reserva.qr_code) {
            alert('Esta reserva ya no tiene un código QR activo.');
            return;
        }

        const fecha = String(reserva.fecha_reserva || '').split('T')[0];
        const hora = String(reserva.hora_llegada_programada || '').substring(0, 5);

        document.getElementById('imgQrReserva').src = reserva.qr_code;
        document.getElementById('lblQrFecha').textContent = fecha;
        document.getElementById('lblQrHora').textContent = hora;
        document.getElementById('lblQrEstado').textContent = reserva.estado_reserva || 'PENDIENTE';
        document.getElementById('modalQrMisReservas').style.display = 'flex';
    };

    document.getElementById('btnCerrarModalQr')?.addEventListener('click', () => {
        document.getElementById('modalQrMisReservas').style.display = 'none';
    });

    window.cancelarReserva = async (fecha) => {
        if (!confirm(`¿Deseas cancelar la reserva del ${fecha}?`)) return;

        try {
            const res = await fetch(`${API_URL}/reservas/cancelar`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    codigo_alumno: codigoAlumno,
                    fecha_reserva: fecha
                })
            });

            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                alert(data.mensaje || 'Reserva cancelada con éxito.');
                location.reload();
            } else {
                alert(data.error || 'No se pudo cancelar la reserva.');
            }
        } catch (error) {
            alert('Error de comunicación con el servidor.');
        }
    };

    const btnLogout = document.getElementById('btnCerrarSesion');
    if (btnLogout) {
        btnLogout.addEventListener('click', () => {
            sessionStorage.clear();
            window.location.href = 'login.html';
        });
    }
});