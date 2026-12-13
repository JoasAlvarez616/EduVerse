import * as THREE from 'three';
import { ModuleBase } from '../../../../src/core/ModuleBase.js';
import { ModalManager } from '../../../../src/ui/ModalManager.js';
import { crearIluminacionCuantica, crearEntornoCuantico, crearTexturaGlow } from './entorno.js';
import { INFO_PARTICULAS, MODELOS_ATOMICOS } from './datos.js';

export class Atomo extends ModuleBase {
    constructor() {
        super({ nombre: 'Historia del Átomo' });
        this.modeloActual = MODELOS_ATOMICOS[0]; // Inicia en Dalton (1803)
        this.clickables = [];
        this.objetosModelo = [];
        this.nucleones = [];
        this.electronesOrbitando = [];
        this.electronesIncrustados = [];
        this.esferaDalton = null;
        this.nubeProbabilidad = null;

        this.timeScale = 1;
        this.tiempo = 0;
        this._actualizarOndas = null;
        this._recursos = null;
    }

    init() {
        super.init();
        this.scene.background = new THREE.Color(0x040914);

        if (this.camera) {
            this.camera.position.set(14, 9, 25);
            this.controls?.target.set(0, 0, 0);
            this.controls?.update();
        }

        const luces = crearIluminacionCuantica(this.scene);
        luces.forEach(luz => this.agregarLuz(luz));

        const { grupoEntorno, actualizarOndas } = crearEntornoCuantico(this.scene);
        this.agregarEntorno(grupoEntorno);
        this._actualizarOndas = actualizarOndas;

        this._inicializarRecursos();
        this.cargarModelo(this.modeloActual.id);
    }

    _inicializarRecursos() {
        const p = INFO_PARTICULAS.proton;
        const n = INFO_PARTICULAS.neutron;
        const e = INFO_PARTICULAS.electron;

        this._recursos = {
            geoNucleon: new THREE.SphereGeometry(p.tamano, 28, 28),
            matProton: new THREE.MeshStandardMaterial({
                color: p.color,
                emissive: p.emisivo,
                emissiveIntensity: 0.45,
                roughness: 0.3,
                metalness: 0.15
            }),
            matNeutron: new THREE.MeshStandardMaterial({
                color: n.color,
                emissive: n.emisivo,
                emissiveIntensity: 0.45,
                roughness: 0.35,
                metalness: 0.15
            }),
            geoElectron: new THREE.SphereGeometry(e.tamano, 24, 24),
            matElectron: new THREE.MeshStandardMaterial({
                color: e.color,
                emissive: e.emisivo,
                emissiveIntensity: 0.9,
                roughness: 0.2,
                metalness: 0.1
            }),
            texGlow: crearTexturaGlow()
        };
    }

    cargarModelo(idModelo) {
        const modelo = MODELOS_ATOMICOS.find(m => m.id === idModelo);
        if (!modelo) return;

        this.modeloActual = modelo;
        this._limpiarModeloActual();

        switch (modelo.id) {
            case 'dalton':
                this._construirDalton(modelo);
                break;
            case 'thomson':
                this._construirThomson(modelo);
                break;
            case 'rutherford':
                this._construirRutherford();
                break;
            case 'bohr':
                this._construirBohr();
                break;
            case 'schrodinger':
                this._construirSchrodinger(modelo);
                break;
        }
    }

    _registrarObjetoModelo(obj, esClickable = false) {
        this.agregarEntorno(obj);
        this.objetosModelo.push(obj);
        if (esClickable) {
            this.clickables.push(obj);
        }
    }

    _limpiarModeloActual() {
        this.objetosModelo.forEach(obj => {
            this.scene.remove(obj);
            const idx = this.entorno.indexOf(obj);
            if (idx !== -1) this.entorno.splice(idx, 1);

            obj.traverse?.(child => {
                if (child.geometry && !this._esGeometriaCompartida(child.geometry)) {
                    child.geometry.dispose();
                }
                if (child.material && !this._esMaterialCompartido(child.material)) {
                    child.material.dispose();
                }
            });
        });

        this.objetosModelo = [];
        this.clickables = [];
        this.nucleones = [];
        this.electronesOrbitando = [];
        this.electronesIncrustados = [];
        this.esferaDalton = null;
        this.nubeProbabilidad = null;
    }

    _esGeometriaCompartida(geo) {
        return geo === this._recursos?.geoNucleon || geo === this._recursos?.geoElectron;
    }

    _esMaterialCompartido(mat) {
        return (
            mat === this._recursos?.matProton ||
            mat === this._recursos?.matNeutron ||
            mat === this._recursos?.matElectron
        );
    }

    // ─── 1. DALTON (1803): Esfera maciza neutra e indivisible ───
    _construirDalton(modelo) {
        const geo = new THREE.SphereGeometry(modelo.detalleModal.tamano, 48, 48);
        const mat = new THREE.MeshStandardMaterial({
            color: 0xd97706,
            emissive: 0x451a03,
            emissiveIntensity: 0.3,
            roughness: 0.45,
            metalness: 0.3
        });

        const esfera = new THREE.Mesh(geo, mat);
        esfera.userData = { ...modelo.detalleModal };

        const mallaSutil = new THREE.Mesh(
            new THREE.IcosahedronGeometry(modelo.detalleModal.tamano * 1.005, 2),
            new THREE.MeshBasicMaterial({
                color: 0xfcd34d,
                wireframe: true,
                transparent: true,
                opacity: 0.1
            })
        );
        esfera.add(mallaSutil);

        this.esferaDalton = esfera;
        this._registrarObjetoModelo(esfera, true);
    }

    // ─── 2. THOMSON (1904): Esfera positiva + anillos concéntricos de electrones ───
    _construirThomson(modelo) {
        const radioEsfera = modelo.detalleModal.tamano;

        const geoPositiva = new THREE.SphereGeometry(radioEsfera, 48, 48);
        const matPositiva = new THREE.MeshStandardMaterial({
            color: 0xf43f5e,
            emissive: 0x881337,
            emissiveIntensity: 0.35,
            roughness: 0.25,
            transparent: true,
            opacity: 0.26,
            depthWrite: false
        });

        const esferaPositiva = new THREE.Mesh(geoPositiva, matPositiva);
        esferaPositiva.renderOrder = 2;
        esferaPositiva.userData = { ...modelo.detalleModal };
        this._registrarObjetoModelo(esferaPositiva, true);

        // Configuración de equilibrio de 8 electrones según Thomson (1904):
        // anillo interno de 2 electrones y anillo externo de 6 electrones
        const anillosEquilibrio = [
            { radio: 1.5, cantidad: 2, velocidad: 0.018 },
            { radio: 3.3, cantidad: 6, velocidad: 0.014 }
        ];
        const eulerThomson = new THREE.Euler(0.45, 0.2, -0.15, 'XYZ');
        const eInfo = INFO_PARTICULAS.electron;

        anillosEquilibrio.forEach((anillo, aIdx) => {
            this._crearAnilloOrbital(anillo.radio, eulerThomson, 0.18, 0xfda4af);
            for (let i = 0; i < anillo.cantidad; i++) {
                const electron = this._crearMeshElectron(
                    `${eInfo.nombre} (Dentro del pastel)`,
                    'En el modelo de Thomson, los electrones negativos giran en anillos ordenados dentro de la esfera positiva, como pasas dentro de un postre.',
                    eInfo.datoCurioso
                );
                electron.userData.radio = anillo.radio;
                electron.userData.velocidad = anillo.velocidad;
                electron.userData.angulo = (i / anillo.cantidad) * Math.PI * 2 + aIdx * 0.5;
                electron.userData.euler = eulerThomson;

                this._actualizarPosicionElectron(electron);
                this._registrarObjetoModelo(electron, true);
                this.electronesOrbitando.push(electron);
            }
        });
    }

    // ─── 3. RUTHERFORD (1911): Núcleo positivo denso (sin neutrones) + órbitas inclinadas ───
    _construirRutherford() {
        // En 1911 solo se conocía la carga positiva del núcleo (protones); el neutrón se descubrió en 1932
        this._construirNucleo(6, 0);

        const inclinaciones = [
            [0.95, 0.2, 0.35],
            [-0.95, 0.4, -0.35],
            [0.3, 0.8, 1.05],
            [-0.35, -0.7, -1.05],
            [1.2, -0.5, 0.15],
            [-1.15, 0.5, -0.2]
        ];

        const eInfo = INFO_PARTICULAS.electron;
        inclinaciones.forEach((inc, idx) => {
            const euler = new THREE.Euler(inc[0], inc[1], inc[2], 'XYZ');
            const radio = 9.5;
            this._crearAnilloOrbital(radio, euler, 0.25);

            const electron = this._crearMeshElectron(
                eInfo.nombre,
                eInfo.descripcion,
                eInfo.datoCurioso
            );
            electron.userData.radio = radio;
            electron.userData.velocidad = 0.024;
            electron.userData.angulo = (idx / inclinaciones.length) * Math.PI * 2;
            electron.userData.euler = euler;

            this._actualizarPosicionElectron(electron);
            this._registrarObjetoModelo(electron, true);
            this.electronesOrbitando.push(electron);
        });
    }

    // ─── 4. BOHR (1913): Sodio (Z=11) con capas cuantizadas K(2), L(8), M(1) ───
    _construirBohr() {
        // 11 protones en el núcleo (sin neutrones aún en 1913)
        this._construirNucleo(11, 0);

        const eulerCapas = new THREE.Euler(0.45, 0.1, -0.15, 'XYZ');
        const capas = [
            { nivel: 'Capa 1 (caben hasta 2)', radio: 5.0, electrones: 2, velocidad: 0.026, color: 0x2dd4bf },
            { nivel: 'Capa 2 (caben hasta 8)', radio: 8.2, electrones: 8, velocidad: 0.017, color: 0x38bdf8 },
            { nivel: 'Capa 3 (electrón viajero)', radio: 11.4, electrones: 1, velocidad: 0.012, color: 0xa78bfa }
        ];

        const eInfo = INFO_PARTICULAS.electron;
        capas.forEach((capa, cIdx) => {
            this._crearAnilloOrbital(capa.radio, eulerCapas, 0.42, capa.color);

            for (let i = 0; i < capa.electrones; i++) {
                const electron = this._crearMeshElectron(
                    `${eInfo.nombre} · ${capa.nivel}`,
                    `Este electrón viaja por la ${capa.nivel}. Mientras siga en su pista no pierde energía ni cae al centro.`,
                    eInfo.datoCurioso
                );
                electron.userData.radio = capa.radio;
                electron.userData.velocidad = capa.velocidad;
                electron.userData.angulo = (i / capa.electrones) * Math.PI * 2 + cIdx * 0.7;
                electron.userData.euler = eulerCapas;

                this._actualizarPosicionElectron(electron);
                this._registrarObjetoModelo(electron, true);
                this.electronesOrbitando.push(electron);
            }
        });
    }

    // ─── 5. SCHRÖDINGER (1926): Neón (1s² 2s² 2p⁶) con plano nodal y lóbulos 2p reales ───
    _construirSchrodinger(modelo) {
        this._construirNucleo(10, 10);

        const totalPuntos = 3200;
        const posiciones = new Float32Array(totalPuntos * 3);
        const colores = new Float32Array(totalPuntos * 3);

        const color1s = new THREE.Color(0x2dd4bf);
        const color2p = new THREE.Color(0xa78bfa);

        let i = 0;
        while (i < totalPuntos) {
            const idx = i * 3;
            const esOrbital1s = i < 1100;

            if (esOrbital1s) {
                // Densidad esférica simétrica (orbitales 1s/2s)
                const r = Math.pow(Math.random(), 1.65) * 4.8;
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);

                posiciones[idx] = r * Math.sin(phi) * Math.cos(theta);
                posiciones[idx + 1] = r * Math.sin(phi) * Math.sin(theta);
                posiciones[idx + 2] = r * Math.cos(phi);

                colores[idx] = color1s.r;
                colores[idx + 1] = color1s.g;
                colores[idx + 2] = color1s.b;
                i++;
            } else {
                // Muestreo de densidad angular cos²(α) para orbitales 2px, 2py, 2pz
                // con plano nodal en el origen (r -> 0)
                const eje = i % 3;
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);

                const dir = [
                    Math.sin(phi) * Math.cos(theta),
                    Math.sin(phi) * Math.sin(theta),
                    Math.cos(phi)
                ];

                const cosAlpha = dir[eje];
                if (Math.random() > cosAlpha * cosAlpha) continue;

                // Distribución radial r⁴·e^(-r/a) con mínimo en r=0 y máximo en el lóbulo
                const r = 1.4 + (Math.random() + Math.random() + Math.random()) * 2.8;

                posiciones[idx] = dir[0] * r;
                posiciones[idx + 1] = dir[1] * r;
                posiciones[idx + 2] = dir[2] * r;

                colores[idx] = color2p.r;
                colores[idx + 1] = color2p.g;
                colores[idx + 2] = color2p.b;
                i++;
            }
        }

        const geoNube = new THREE.BufferGeometry();
        geoNube.setAttribute('position', new THREE.BufferAttribute(posiciones, 3));
        geoNube.setAttribute('color', new THREE.BufferAttribute(colores, 3));

        const matNube = new THREE.PointsMaterial({
            size: 0.24,
            map: this._recursos.texGlow,
            vertexColors: true,
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        this.nubeProbabilidad = new THREE.Points(geoNube, matNube);
        this._registrarObjetoModelo(this.nubeProbabilidad, false);
    }

    // ─── Utilidades de construcción subatómica ───
    _construirNucleo(numProtones, numNeutrones) {
        const total = numProtones + numNeutrones;
        const tipos = [];
        let p = numProtones;
        let n = numNeutrones;

        while (p > 0 || n > 0) {
            if (p > 0) { tipos.push('proton'); p--; }
            if (n > 0) { tipos.push('neutron'); n--; }
        }

        const anguloDorado = Math.PI * (3 - Math.sqrt(5));
        tipos.forEach((tipo, i) => {
            const info = INFO_PARTICULAS[tipo];
            const mat = tipo === 'proton' ? this._recursos.matProton : this._recursos.matNeutron;
            const mesh = new THREE.Mesh(this._recursos.geoNucleon, mat);

            const y = 1 - (i / Math.max(1, total - 1)) * 2;
            const radioPlano = Math.sqrt(Math.max(0, 1 - y * y));
            const theta = anguloDorado * i;
            const radioCluster = 0.82 * Math.cbrt(total);

            const posBase = new THREE.Vector3(
                Math.cos(theta) * radioPlano * radioCluster,
                y * radioCluster,
                Math.sin(theta) * radioPlano * radioCluster
            );

            mesh.position.copy(posBase);
            mesh.userData = {
                tamano: info.tamano,
                nombre: info.nombre,
                descripcion: info.descripcion,
                datoCurioso: info.datoCurioso,
                posBase,
                fase: i * 1.15
            };

            this._registrarObjetoModelo(mesh, true);
            this.nucleones.push(mesh);
        });
    }

    _crearMeshElectron(nombre, descripcion, datoCurioso) {
        const eInfo = INFO_PARTICULAS.electron;
        const mesh = new THREE.Mesh(this._recursos.geoElectron, this._recursos.matElectron);

        const glow = new THREE.Sprite(
            new THREE.SpriteMaterial({
                map: this._recursos.texGlow,
                color: 0x2dd4bf,
                transparent: true,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            })
        );
        glow.scale.set(2.2, 2.2, 1);
        mesh.add(glow);

        mesh.userData = {
            tamano: eInfo.tamano,
            nombre,
            descripcion,
            datoCurioso
        };

        return mesh;
    }

    _crearAnilloOrbital(radio, euler, opacidad = 0.3, color = 0x2dd4bf) {
        const puntos = [];
        const segmentos = 72;
        for (let i = 0; i <= segmentos; i++) {
            const a = (i / segmentos) * Math.PI * 2;
            const pt = new THREE.Vector3(Math.cos(a) * radio, 0, Math.sin(a) * radio);
            pt.applyEuler(euler);
            puntos.push(pt);
        }

        const anillo = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(puntos),
            new THREE.LineBasicMaterial({
                color,
                transparent: true,
                opacity: opacidad,
                depthWrite: false
            })
        );
        this._registrarObjetoModelo(anillo, false);
    }

    _actualizarPosicionElectron(electron) {
        const d = electron.userData;
        const pos = new THREE.Vector3(
            Math.cos(d.angulo) * d.radio,
            0,
            Math.sin(d.angulo) * d.radio
        );
        pos.applyEuler(d.euler);
        electron.position.copy(pos);
    }

    update() {
        this.tiempo += 0.04 * this.timeScale;

        if (this._actualizarOndas) {
            this._actualizarOndas(this.tiempo * 0.45);
        }

        if (this.esferaDalton && !this.esferaDalton.userData._pausado) {
            this.esferaDalton.rotation.y += 0.008 * this.timeScale;
            this.esferaDalton.rotation.x += 0.003 * this.timeScale;
        }

        this.electronesIncrustados.forEach(e => {
            if (e.userData._pausado) return;
            const { posBase, fase } = e.userData;
            e.position.x = posBase.x + Math.sin(this.tiempo + fase) * 0.14;
            e.position.y = posBase.y + Math.cos(this.tiempo * 1.1 + fase) * 0.14;
            e.position.z = posBase.z + Math.sin(this.tiempo * 0.9 + fase) * 0.14;
        });

        this.nucleones.forEach(n => {
            if (n.userData._pausado) return;
            const { posBase, fase } = n.userData;
            n.position.x = posBase.x + Math.sin(this.tiempo + fase) * 0.04;
            n.position.y = posBase.y + Math.cos(this.tiempo * 1.1 + fase) * 0.04;
            n.position.z = posBase.z + Math.sin(this.tiempo * 0.9 + fase) * 0.04;
        });

        this.electronesOrbitando.forEach(e => {
            if (e.userData._pausado) return;
            e.userData.angulo += e.userData.velocidad * this.timeScale;
            this._actualizarPosicionElectron(e);
        });

        if (this.nubeProbabilidad) {
            this.nubeProbabilidad.rotation.y += 0.004 * this.timeScale;
            this.nubeProbabilidad.rotation.z += 0.0015 * this.timeScale;
        }
    }

    getClickableObjects() {
        return this.clickables;
    }

    onObjectClick(objeto) {
        const data = objeto.userData;
        if (data?.nombre) {
            ModalManager.mostrar({
                titulo: data.nombre,
                descripcion: data.descripcion,
                datoCurioso: data.datoCurioso || ''
            });
        }
    }

    destroy() {
        this._limpiarModeloActual();
        if (this.scene) this.scene.fog = null;

        if (this._recursos) {
            this._recursos.geoNucleon.dispose();
            this._recursos.matProton.dispose();
            this._recursos.matNeutron.dispose();
            this._recursos.geoElectron.dispose();
            this._recursos.matElectron.dispose();
            this._recursos.texGlow.dispose();
            this._recursos = null;
        }
        super.destroy();
    }
}