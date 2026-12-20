
// ======================================
// MIRADA TÁCTIL
// ======================================

AFRAME.registerComponent('touch-look', {

    init: function () {

        this.canvas = null;
        this.pointerActivo = null;

        this.ultimaX = 0;
        this.ultimaY = 0;

        this.sensibilidad = 0.003;
        this.limiteVertical =
            THREE.MathUtils.degToRad(75);

        this.onPointerDown =
            this.onPointerDown.bind(this);

        this.onPointerMove =
            this.onPointerMove.bind(this);

        this.onPointerUp =
            this.onPointerUp.bind(this);

        this.onRenderStart = () => {

            this.canvas = this.el.sceneEl.canvas;

            if (!this.canvas) return;

            this.canvas.style.touchAction = 'none';

            this.canvas.addEventListener(
                'pointerdown',
                this.onPointerDown
            );

            this.canvas.addEventListener(
                'pointermove',
                this.onPointerMove,
                { passive: false }
            );

            this.canvas.addEventListener(
                'pointerup',
                this.onPointerUp
            );

            this.canvas.addEventListener(
                'pointercancel',
                this.onPointerUp
            );
        };

        this.el.sceneEl.addEventListener(
            'renderstart',
            this.onRenderStart
        );
    },

    onPointerDown: function (e) {

        if (e.pointerType !== 'touch') return;

        this.pointerActivo = e.pointerId;

        this.ultimaX = e.clientX;
        this.ultimaY = e.clientY;

        if (this.canvas.setPointerCapture) {
            this.canvas.setPointerCapture(e.pointerId);
        }

        e.preventDefault();
    },

    onPointerMove: function (e) {

        if (e.pointerId !== this.pointerActivo) return;

        e.preventDefault();

        const dx = e.clientX - this.ultimaX;
        const dy = e.clientY - this.ultimaY;

        this.ultimaX = e.clientX;
        this.ultimaY = e.clientY;

        const look =
            this.el.components['look-controls'];

        if (
            !look ||
            !look.yawObject ||
            !look.pitchObject
        ) return;

        look.yawObject.rotation.y -=
            dx * this.sensibilidad;

        look.pitchObject.rotation.x -=
            dy * this.sensibilidad;

        look.pitchObject.rotation.x =
            THREE.MathUtils.clamp(
                look.pitchObject.rotation.x,
                -this.limiteVertical,
                this.limiteVertical
            );
    },

    onPointerUp: function (e) {

        if (e.pointerId === this.pointerActivo) {
            this.pointerActivo = null;
        }
    },

    remove: function () {

        this.el.sceneEl.removeEventListener(
            'renderstart',
            this.onRenderStart
        );

        if (!this.canvas) return;

        this.canvas.removeEventListener(
            'pointerdown',
            this.onPointerDown
        );

        this.canvas.removeEventListener(
            'pointermove',
            this.onPointerMove
        );

        this.canvas.removeEventListener(
            'pointerup',
            this.onPointerUp
        );

        this.canvas.removeEventListener(
            'pointercancel',
            this.onPointerUp
        );
    }
});


// ======================================
// MOVIMIENTO DEL JUGADOR
// ======================================

AFRAME.registerComponent('mobile-walk', {

    schema: {
        speed: { default: 7 }
    },

    init: function () {

        this.movimientos = {
            forward: false,
            backward: false,
            left: false,
            right: false
        };

        this.camera = document.querySelector(
            '#jugador a-camera'
        );

        this.teclado = new Set();

        this.botones = [];

        // Teclado
        this.onKeyDown = (e) => {

            const permitidas = [
                'ArrowUp',
                'ArrowDown',
                'ArrowLeft',
                'ArrowRight',
                'KeyW',
                'KeyS',
                'KeyA',
                'KeyD'
            ];

            if (!permitidas.includes(e.code)) return;

            e.preventDefault();
            e.stopPropagation();

            this.teclado.add(e.code);
        };

        this.onKeyUp = (e) => {
            this.teclado.delete(e.code);
        };

        this.onBlur = () => {
            this.teclado.clear();
        };

        window.addEventListener(
            'keydown',
            this.onKeyDown,
            { passive: false }
        );

        window.addEventListener(
            'keyup',
            this.onKeyUp
        );

        window.addEventListener(
            'blur',
            this.onBlur
        );

        // Botones táctiles
        document.querySelectorAll('[data-move]')
            .forEach(boton => {

                const direccion = boton.dataset.move;

                const presionar = (e) => {

                    e.preventDefault();

                    if (boton.setPointerCapture) {
                        boton.setPointerCapture(e.pointerId);
                    }

                    this.movimientos[direccion] = true;
                };

                const detener = (e) => {

                    if (e) e.preventDefault();

                    this.movimientos[direccion] = false;
                };

                boton.addEventListener(
                    'pointerdown',
                    presionar
                );

                boton.addEventListener(
                    'pointerup',
                    detener
                );

                boton.addEventListener(
                    'pointercancel',
                    detener
                );

                boton.addEventListener(
                    'lostpointercapture',
                    detener
                );

                this.botones.push({
                    boton,
                    presionar,
                    detener
                });
            });
    },

    tick: function (time, delta) {

        if (!this.camera) return;

        const tiempo = Math.min(delta / 1000, 0.05);

        const look =
            this.camera.components['look-controls'];

        const yaw =
            this.el.object3D.rotation.y +
            (look && look.yawObject
                ? look.yawObject.rotation.y
                : 0);

        const adelanteX = -Math.sin(yaw);
        const adelanteZ = -Math.cos(yaw);

        const derechaX = Math.cos(yaw);
        const derechaZ = -Math.sin(yaw);

        let avanzar = 0;
        let lateral = 0;

        // Teclado
        if (
            this.teclado.has('ArrowUp') ||
            this.teclado.has('KeyW')
        ) avanzar++;

        if (
            this.teclado.has('ArrowDown') ||
            this.teclado.has('KeyS')
        ) avanzar--;

        if (
            this.teclado.has('ArrowRight') ||
            this.teclado.has('KeyD')
        ) lateral++;

        if (
            this.teclado.has('ArrowLeft') ||
            this.teclado.has('KeyA')
        ) lateral--;

        // Botones táctiles
        if (this.movimientos.forward) avanzar++;
        if (this.movimientos.backward) avanzar--;
        if (this.movimientos.right) lateral++;
        if (this.movimientos.left) lateral--;

        // Normalizar movimiento diagonal
        const magnitud = Math.hypot(avanzar, lateral);

        if (magnitud > 1) {
            avanzar /= magnitud;
            lateral /= magnitud;
        }

        const velocidad = this.data.speed * tiempo;
        const posicion = this.el.object3D.position;

        let nuevaX = posicion.x + (
            adelanteX * avanzar +
            derechaX * lateral
        ) * velocidad;

        let nuevaZ = posicion.z + (
            adelanteZ * avanzar +
            derechaZ * lateral
        ) * velocidad;

        const LIMITE_X = 11.5;
        const LIMITE_Z = 17;

        nuevaX = THREE.MathUtils.clamp(
            nuevaX,
            -LIMITE_X,
            LIMITE_X
        );

        nuevaZ = THREE.MathUtils.clamp(
            nuevaZ,
            -LIMITE_Z,
            LIMITE_Z
        );

        posicion.x = nuevaX;
        posicion.z = nuevaZ;
    },

    remove: function () {

        window.removeEventListener(
            'keydown',
            this.onKeyDown
        );

        window.removeEventListener(
            'keyup',
            this.onKeyUp
        );

        window.removeEventListener(
            'blur',
            this.onBlur
        );

        this.botones.forEach(({ boton, presionar, detener }) => {

            boton.removeEventListener(
                'pointerdown',
                presionar
            );

            boton.removeEventListener(
                'pointerup',
                detener
            );

            boton.removeEventListener(
                'pointercancel',
                detener
            );

            boton.removeEventListener(
                'lostpointercapture',
                detener
            );
        });

        this.botones = [];
        this.teclado.clear();
    }
});


// ======================================
// VIDEOS DE LAS OBRAS
// ======================================

AFRAME.registerComponent('artwork-video', {

    schema: {
        distancia: { default: 5.5 },
        salida: { default: '' },
        video: { default: '' },
        poster: { default: '' },
        pantalla: { default: '' }
    },

    init: function () {

        this.jugador =
            document.querySelector('#jugador');

        this.video =
            document.querySelector(this.data.video);

        this.poster =
            document.querySelector(this.data.poster);

        this.pantalla =
            document.querySelector(this.data.pantalla);

        this.dentro = false;
        this.reproduciendo = false;
        this.solicitudPendiente = false;

        if (!this.video) {
            console.warn(
                '[Galería] No se encontró el video:',
                this.data.video
            );
            return;
        }

        this.video.playsInline = true;
        this.video.loop = false;

        // El HTML ya declara muted.
        // Se conserva para permitir reproducción automática.

        // Detener este video y restaurar su portada.
        this.detener = () => {

            this.video.pause();

            try {
                this.video.currentTime = 0;
            } catch (error) {
                // El video puede no estar preparado todavía.
            }

            this.reproduciendo = false;
            this.solicitudPendiente = false;

            if (window.videoActivoGaleria === this) {
                window.videoActivoGaleria = null;
            }

            if (window.videoSolicitudGaleria === this) {
                window.videoSolicitudGaleria = null;
            }

            if (this.pantalla) {
                this.pantalla.setAttribute('visible', false);
            }

            if (this.poster) {
                this.poster.setAttribute('visible', true);
            }
        };

        // El video terminó: no reiniciarlo automáticamente.
        this.onEnded = () => {

            this.video.pause();

            this.video.currentTime = 0;

            this.reproduciendo = false;
            this.solicitudPendiente = false;

            if (window.videoActivoGaleria === this) {
                window.videoActivoGaleria = null;
            }

            if (this.pantalla) {
                this.pantalla.setAttribute('visible', false);
            }

            if (this.poster) {
                this.poster.setAttribute('visible', true);
            }
        };

        this.video.addEventListener(
            'ended',
            this.onEnded
        );
    },

    tick: function () {

        if (!this.video || !this.jugador) return;

        // Posiciones globales
        const obra = this.el.object3D.getWorldPosition(
            new THREE.Vector3()
        );

        const jugador = this.jugador.object3D.getWorldPosition(
            new THREE.Vector3()
        );

        const distancia = Math.hypot(
            obra.x - jugador.x,
            obra.z - jugador.z
        );

        const estaDentro =
            distancia <= this.data.distancia;

        // Entrar en la zona por primera vez.
        if (estaDentro && !this.dentro) {

            this.dentro = true;
            this.solicitudPendiente = true;

            // Esta es la última obra a la que se acercó el jugador.
            window.videoSolicitudGaleria = this;
        }

        // Salir de la zona.
        if (!estaDentro && this.dentro) {

            this.dentro = false;

            if (window.videoSolicitudGaleria === this) {
                window.videoSolicitudGaleria = null;
            }

            // IMPORTANTE:
            // Alejarse NO detiene un video que ya está reproduciéndose.
            // Solo cancela una solicitud que todavía no había comenzado.
            if (this.solicitudPendiente) {
                this.solicitudPendiente = false;
            }
        }

        // No hay nada que iniciar.
        if (!this.solicitudPendiente) return;

        // Otra obra recibió una solicitud más reciente.
        if (window.videoSolicitudGaleria !== this) return;

        // Esperar a que el video esté preparado.
        if (this.video.readyState < 2) return;

        // Consumir la solicitud para evitar dobles inicios.
        this.solicitudPendiente = false;

        // Detener la obra anterior.
        const anterior = window.videoActivoGaleria;

        if (anterior && anterior !== this) {
            anterior.detener();
        }

        // Activar esta obra.
        window.videoActivoGaleria = this;
        window.videoSolicitudGaleria = null;

        this.video.currentTime = 0;

        if (this.poster) {
            this.poster.setAttribute('visible', false);
        }

        if (this.pantalla) {
            this.pantalla.setAttribute('visible', true);
        }

        this.video.play().then(() => {

            // Si otra obra tomó el control durante la carga,
            // no permitir que este video continúe.
            if (window.videoActivoGaleria !== this) {
                this.video.pause();
                return;
            }

            this.reproduciendo = true;

        }).catch((error) => {

            if (window.videoActivoGaleria === this) {
                window.videoActivoGaleria = null;
            }

            this.reproduciendo = false;

            if (this.pantalla) {
                this.pantalla.setAttribute('visible', false);
            }

            if (this.poster) {
                this.poster.setAttribute('visible', true);
            }

            console.warn(
                '[Galería] Error de reproducción:',
                this.video.id,
                error
            );
        });
    },

    remove: function () {

        this.video?.removeEventListener(
            'ended',
            this.onEnded
        );

        if (window.videoActivoGaleria === this) {
            this.detener();
        }

        if (window.videoSolicitudGaleria === this) {
            window.videoSolicitudGaleria = null;
        }
    }

});
