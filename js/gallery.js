
document.addEventListener('DOMContentLoaded', () => {

    const escena = document.querySelector('a-scene');
    const jugador = document.querySelector('#jugador');
    const cuadro = document.querySelector('#cuadro-horizontal');
    const camara = document.querySelector('#jugador a-camera');

    const reproductor = document.getElementById(
        'reproductor-horizontal'
    );

    if (!escena || !jugador || !cuadro || !camara || !reproductor) {
        console.warn(
            '[Galería] No se encontraron todos los elementos del reproductor horizontal.'
        );
        return;
    }

    const ANCHO = 555;
    const ALTO = 312;

    const DISTANCIA_ENTRADA = 5.5;
    const DISTANCIA_SALIDA = 10;

    let activo = false;
    let reproductorVisible = false;

    // Resolver un sistema de ecuaciones de 8 incógnitas.
    function resolverSistema(matriz, resultados) {

        const n = resultados.length;

        for (let i = 0; i < n; i++) {

            let mayor = i;

            for (let j = i + 1; j < n; j++) {
                if (
                    Math.abs(matriz[j][i]) >
                    Math.abs(matriz[mayor][i])
                ) {
                    mayor = j;
                }
            }

            [matriz[i], matriz[mayor]] =
                [matriz[mayor], matriz[i]];

            [resultados[i], resultados[mayor]] =
                [resultados[mayor], resultados[i]];

            const divisor = matriz[i][i];

            if (Math.abs(divisor) < 0.0000001) {
                return null;
            }

            for (let k = i; k < n; k++) {
                matriz[i][k] /= divisor;
            }

            resultados[i] /= divisor;

            for (let j = 0; j < n; j++) {

                if (j === i) continue;

                const factor = matriz[j][i];

                for (let k = i; k < n; k++) {
                    matriz[j][k] -=
                        factor * matriz[i][k];
                }

                resultados[j] -=
                    factor * resultados[i];
            }
        }

        return resultados;
    }

    // Calcula la transformación de perspectiva.
    function calcularPerspectiva(puntos) {

        const origen = [
            [0, 0],
            [ANCHO, 0],
            [ANCHO, ALTO],
            [0, ALTO]
        ];

        const matriz = [];
        const valores = [];

        for (let i = 0; i < 4; i++) {

            const x = origen[i][0];
            const y = origen[i][1];

            const X = puntos[i].x;
            const Y = puntos[i].y;

            matriz.push([
                x, y, 1, 0, 0, 0,
                -X * x, -X * y
            ]);

            valores.push(X);

            matriz.push([
                0, 0, 0, x, y, 1,
                -Y * x, -Y * y
            ]);

            valores.push(Y);
        }

        return resolverSistema(matriz, valores);
    }

    function ocultarReproductor() {

        reproductor.style.display = 'none';
        reproductorVisible = false;
    }

    function actualizarReproductor() {

        if (
            !escena.hasLoaded ||
            !jugador.object3D ||
            !cuadro.object3D ||
            !camara.components.camera
        ) return;

        // Actualizar matrices globales.
        jugador.object3D.updateMatrixWorld(true);
        cuadro.object3D.updateMatrixWorld(true);

        // Distancia en coordenadas globales.
        const persona = jugador.object3D.getWorldPosition(
            new THREE.Vector3()
        );

        const obra = cuadro.object3D.getWorldPosition(
            new THREE.Vector3()
        );

        const distancia = Math.hypot(
            obra.x - persona.x,
            obra.z - persona.z
        );

        // Salir del radio exterior.
        if (distancia > DISTANCIA_SALIDA) {
            ocultarReproductor();
            return;
        }

        // Si está oculto, debe acercarse al radio interior.
        if (
            !reproductorVisible &&
            distancia >= DISTANCIA_ENTRADA
        ) {
            return;
        }

        const camara3D =
            camara.components.camera.camera;

        camara.object3D.updateMatrixWorld(true);
        cuadro.object3D.updateMatrixWorld(true);
        camara3D.updateMatrixWorld(true);

        // Esquinas del lienzo horizontal.
        const esquinas = [
            [-2.775, 1.56, 0.095],
            [ 2.775, 1.56, 0.095],
            [ 2.775,-1.56, 0.095],
            [-2.775,-1.56, 0.095]
        ];

        const puntos = [];

        for (const esquina of esquinas) {

            const punto = new THREE.Vector3(
                esquina[0],
                esquina[1],
                esquina[2]
            );

            cuadro.object3D.localToWorld(punto);

            punto.project(camara3D);

            // El punto está fuera del rango de profundidad.
            if (punto.z < -1 || punto.z > 1) {
                ocultarReproductor();
                return;
            }

            puntos.push({
                x: (punto.x + 1) *
                    window.innerWidth / 2,

                y: (1 - punto.y) *
                    window.innerHeight / 2
            });
        }

        const perspectiva =
            calcularPerspectiva(puntos);

        if (!perspectiva) {
            ocultarReproductor();
            return;
        }

        const [
            a, d, g,
            b, e, h,
            c, f
        ] = perspectiva;

        reproductor.style.width = ANCHO + 'px';
        reproductor.style.height = ALTO + 'px';

        reproductor.style.transform =
            `matrix3d(
                ${a},${b},0,${c},
                ${d},${e},0,${f},
                0,0,1,0,
                ${g},${h},0,1
            )`;

        reproductor.style.display = 'block';
        reproductorVisible = true;
    }

    escena.addEventListener('loaded', () => {

        activo = true;

        function animar() {

            if (!activo) return;

            actualizarReproductor();

            requestAnimationFrame(animar);
        }

        animar();
    });

    window.addEventListener('resize', () => {

        if (activo) {
            ocultarReproductor();
        }
    });

});
