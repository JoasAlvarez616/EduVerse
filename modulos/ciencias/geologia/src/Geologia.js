import * as THREE from 'three';
import { ModuleBase } from '../../../../src/core/ModuleBase.js';
import { ModalManager } from '../../../../src/ui/ModalManager.js';
import {
    crearIluminacionGeologica,
    crearEntornoGeologico,
    crearTexturasCapaGeologica,
    crearTexturaGlow
} from './entorno.js';
import { CAPAS_TIERRA } from './datos.js';

export class Geologia extends ModuleBase {
    constructor() {
        super({ nombre: 'Geología' });
        this.grupoTierra = null;
        this.esferaNucleoInterno = null;
        this.grupoCampoMagnetico = null;
        this.mallasCampoMagnetico = [];
        this.curvasMagneticas = [];
        this.particulasMagneticas = [];
        this.campoMagneticoAlpha = 0;
        this.mantoMateriales = [];
        this.nucleoExtMateriales = [];
        this.texMantoAnim = null;
        this.texNucleoExtAnim = null;
        this.capasMeshes = [];
        this.clickables = [];
        this.capasSeparadas = false;
        this.rotacionActiva = true;
        this.tiempo = 0;
        this._actualizarEntorno = null;
        this._texturas = [];
        this.onSeleccionarCapa = null;
    }

    init() {
        super.init();
        this.scene.background = new THREE.Color(0x02040a);

        if (this.camera) {
            this.camera.position.set(-18.5, 11.0, -22.5);
            this.controls?.target.set(0, 0, 0);
            this.controls?.update();
        }

        const luces = crearIluminacionGeologica(this.scene);
        luces.forEach(luz => this.agregarLuz(luz));

        const { grupo, actualizar } = crearEntornoGeologico(this.scene);
        this.agregarEntorno(grupo);
        this._actualizarEntorno = actualizar;

        this._construirTierraCortada();
    }

    _construirTierraCortada() {
        this.grupoTierra = new THREE.Group();
        this.grupoTierra.rotation.y = Math.PI * 0.25;

        const loader = new THREE.TextureLoader();
        const texTierra = loader.load('../../../assets/texturas/tierra.jpg');
        texTierra.colorSpace = THREE.SRGBColorSpace;

        const texCorteza = crearTexturasCapaGeologica('corteza');
        const texManto = crearTexturasCapaGeologica('manto');
        const texNucleoExt = crearTexturasCapaGeologica('nucleo-externo');
        const texNucleoInt = crearTexturasCapaGeologica('nucleo-interno');
        const texGlow = crearTexturaGlow();

        [texManto.map, texManto.emissiveMap, texManto.bumpMap].forEach(t => t.repeat.set(2.0, 2.0));
        [texNucleoExt.map, texNucleoExt.emissiveMap, texNucleoExt.bumpMap].forEach(t => t.repeat.set(2.4, 2.4));

        this.texMantoAnim = texManto;
        this.texNucleoExtAnim = texNucleoExt;

        this._texturas.push(
            texTierra,
            texCorteza.map,
            texCorteza.emissiveMap,
            texCorteza.bumpMap,
            texManto.map,
            texManto.emissiveMap,
            texManto.bumpMap,
            texNucleoExt.map,
            texNucleoExt.emissiveMap,
            texNucleoExt.bumpMap,
            texNucleoInt.map,
            texNucleoInt.emissiveMap,
            texNucleoInt.bumpMap,
            texGlow
        );

        const escalonCorte = {
            corteza: 0.0,
            manto: 0.035,
            'nucleo-externo': 0.07
        };

        CAPAS_TIERRA.forEach(capa => {
            const grupoCapa = new THREE.Group();
            grupoCapa.userData = { ...capa };

            if (capa.id === 'nucleo-interno') {
                // ─── NÚCLEO INTERNO: Esfera metálica sólida radiante ───
                const geo = new THREE.SphereGeometry(capa.radioExterior, 48, 48);
                const mat = new THREE.MeshStandardMaterial({
                    map: texNucleoInt.map,
                    emissiveMap: texNucleoInt.emissiveMap,
                    bumpMap: texNucleoInt.bumpMap,
                    bumpScale: 0.08,
                    emissive: new THREE.Color(0xfffbeb),
                    emissiveIntensity: 1.25,
                    roughness: 0.18,
                    metalness: 0.72
                });
                const esfera = new THREE.Mesh(geo, mat);
                esfera.userData = { ...capa };
                grupoCapa.add(esfera);
                this.clickables.push(esfera);
                this.esferaNucleoInterno = esfera;

                const haloNucleo = new THREE.Sprite(
                    new THREE.SpriteMaterial({
                        map: texGlow,
                        color: 0xfef08a,
                        transparent: true,
                        opacity: 0.92,
                        blending: THREE.AdditiveBlending,
                        depthWrite: false
                    })
                );
                haloNucleo.scale.set(5.0, 5.0, 1);
                grupoCapa.add(haloNucleo);
            } else {
                const offsetAng = escalonCorte[capa.id] || 0;
                const phiStart = offsetAng;
                const phiLength = Math.PI * 1.5 - offsetAng * 2;
                const phiEnd = phiStart + phiLength;

                // 1. Material exterior
                let matExterior;
                if (capa.id === 'corteza') {
                    matExterior = new THREE.MeshStandardMaterial({
                        map: texTierra,
                        bumpMap: texTierra,
                        bumpScale: 0.07,
                        roughness: 0.52,
                        metalness: 0.06
                    });
                } else if (capa.id === 'manto') {
                    matExterior = new THREE.MeshStandardMaterial({
                        map: texManto.map,
                        emissiveMap: texManto.emissiveMap,
                        bumpMap: texManto.bumpMap,
                        bumpScale: 0.18,
                        emissive: new THREE.Color(0xffb703),
                        emissiveIntensity: 1.15,
                        roughness: 0.5,
                        metalness: 0.08
                    });
                    this.mantoMateriales.push(matExterior);
                } else {
                    matExterior = new THREE.MeshStandardMaterial({
                        map: texNucleoExt.map,
                        emissiveMap: texNucleoExt.emissiveMap,
                        bumpMap: texNucleoExt.bumpMap,
                        bumpScale: 0.12,
                        emissive: new THREE.Color(0xfde047),
                        emissiveIntensity: 1.05,
                        roughness: 0.16,
                        metalness: 0.78
                    });
                    this.nucleoExtMateriales.push(matExterior);
                }

                // 2. Material interior / paredes del corte transversal
                let matInterior;
                if (capa.id === 'corteza') {
                    matInterior = new THREE.MeshStandardMaterial({
                        map: texCorteza.map,
                        bumpMap: texCorteza.bumpMap,
                        bumpScale: 0.18,
                        roughness: 0.78,
                        metalness: 0.05
                    });
                } else if (capa.id === 'manto') {
                    matInterior = new THREE.MeshStandardMaterial({
                        map: texManto.map,
                        emissiveMap: texManto.emissiveMap,
                        bumpMap: texManto.bumpMap,
                        bumpScale: 0.22,
                        emissive: new THREE.Color(0xffb703),
                        emissiveIntensity: 1.15,
                        roughness: 0.48,
                        vertexColors: true
                    });
                    this.mantoMateriales.push(matInterior);
                } else {
                    matInterior = new THREE.MeshStandardMaterial({
                        map: texNucleoExt.map,
                        emissiveMap: texNucleoExt.emissiveMap,
                        bumpMap: texNucleoExt.bumpMap,
                        bumpScale: 0.12,
                        emissive: new THREE.Color(0xfde047),
                        emissiveIntensity: 1.02,
                        roughness: 0.16,
                        metalness: 0.78
                    });
                    this.nucleoExtMateriales.push(matInterior);
                }

                // Cascarón esférico exterior
                const geoExterior = new THREE.SphereGeometry(
                    capa.radioExterior,
                    56,
                    40,
                    phiStart,
                    phiLength
                );
                const meshExterior = new THREE.Mesh(geoExterior, matExterior);
                meshExterior.userData = { ...capa };
                grupoCapa.add(meshExterior);
                this.clickables.push(meshExterior);

                // Halo atmosférico azul celeste alrededor de la Corteza
                if (capa.id === 'corteza') {
                    const geoAtm = new THREE.SphereGeometry(
                        capa.radioExterior + 0.34,
                        48,
                        36,
                        phiStart,
                        phiLength
                    );
                    const matAtm = new THREE.MeshBasicMaterial({
                        color: 0x38bdf8,
                        transparent: true,
                        opacity: 0.16,
                        side: THREE.BackSide,
                        blending: THREE.AdditiveBlending,
                        depthWrite: false
                    });
                    grupoCapa.add(new THREE.Mesh(geoAtm, matAtm));
                }

                // Pared esférica cóncava interior
                const matConcavo = matInterior.clone();
                matConcavo.side = THREE.BackSide;
                matConcavo.vertexColors = false;
                if (capa.id === 'manto') this.mantoMateriales.push(matConcavo);
                if (capa.id === 'nucleo-externo') this.nucleoExtMateriales.push(matConcavo);

                const geoInterior = new THREE.SphereGeometry(
                    capa.radioInterior,
                    48,
                    36,
                    phiStart,
                    phiLength
                );
                const meshInterior = new THREE.Mesh(geoInterior, matConcavo);
                meshInterior.userData = { ...capa };
                grupoCapa.add(meshInterior);
                this.clickables.push(meshInterior);

                // Paredes transversales del corte
                const matParedes = matInterior.clone();
                matParedes.side = THREE.DoubleSide;
                if (capa.id === 'manto') this.mantoMateriales.push(matParedes);
                if (capa.id === 'nucleo-externo') this.nucleoExtMateriales.push(matParedes);

                const crearParedCorte = (anguloY) => {
                    const geoPared = new THREE.RingGeometry(
                        capa.radioInterior,
                        capa.radioExterior,
                        56,
                        10,
                        Math.PI / 2,
                        Math.PI
                    );

                    if (capa.id === 'manto') {
                        this._aplicarGradienteTermicoManto(geoPared, capa.radioInterior, capa.radioExterior);
                    }

                    const pared = new THREE.Mesh(geoPared, matParedes);
                    pared.rotation.y = anguloY;
                    pared.userData = { ...capa };
                    grupoCapa.add(pared);
                    this.clickables.push(pared);
                };

                crearParedCorte(phiStart);
                crearParedCorte(phiEnd);

                // Bisel cálido del corte
                this._agregarBiselCorte(grupoCapa, capa.radioInterior, capa.radioExterior, phiStart);
                this._agregarBiselCorte(grupoCapa, capa.radioInterior, capa.radioExterior, phiEnd);

                // ─── DETALLES CIENTÍFICOS PROPIOS DE CADA CAPA ───
                if (capa.id === 'corteza') {
                    this._agregarFracturasTectonicas(grupoCapa, capa.radioInterior, capa.radioExterior, phiStart);
                    this._agregarFracturasTectonicas(grupoCapa, capa.radioInterior, capa.radioExterior, phiEnd);
                } else if (capa.id === 'nucleo-externo') {
                    this._construirCampoMagnetico(grupoCapa, capa.radioExterior, texGlow);
                }
            }

            this.grupoTierra.add(grupoCapa);
            this.capasMeshes.push({
                datos: capa,
                grupo: grupoCapa,
                objetivoOffset: 0,
                offsetActual: 0
            });
        });

        this.agregarEntorno(this.grupoTierra);
    }

    // Gradiente térmico real del Manto: blanco-dorado en la base -> coral cálido bajo la corteza
    _aplicarGradienteTermicoManto(geometria, radioInt, radioExt) {
        const pos = geometria.attributes.position;
        const colores = new Float32Array(pos.count * 3);
        const colorCaliente = new THREE.Color(0xffffff);
        const colorFrio = new THREE.Color(0xd95338);
        const tempColor = new THREE.Color();

        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            const r = Math.sqrt(x * x + y * y);
            const t = Math.max(0, Math.min(1, (r - radioInt) / (radioExt - radioInt)));

            tempColor.copy(colorCaliente).lerp(colorFrio, Math.pow(t, 0.85));
            colores[i * 3] = tempColor.r;
            colores[i * 3 + 1] = tempColor.g;
            colores[i * 3 + 2] = tempColor.b;
        }

        geometria.setAttribute('color', new THREE.BufferAttribute(colores, 3));
    }

    // Fracturas de placas tectónicas en los cortes de la Corteza
    _agregarFracturasTectonicas(grupo, radioInt, radioExt, anguloY) {
        const angulosFalla = [0.55, 1.25, 1.95, 2.55];
        const matFalla = new THREE.LineBasicMaterial({
            color: 0xfb923c,
            transparent: true,
            opacity: 0.85
        });

        angulosFalla.forEach((theta, idx) => {
            const rMedio = (radioInt + radioExt) * 0.5;
            const desv = idx % 2 === 0 ? 0.035 : -0.035;
            const pts = [
                new THREE.Vector3(-radioInt * Math.sin(theta), radioInt * Math.cos(theta), 0.015),
                new THREE.Vector3(-rMedio * Math.sin(theta + desv), rMedio * Math.cos(theta + desv), 0.015),
                new THREE.Vector3(-radioExt * Math.sin(theta - desv * 0.5), radioExt * Math.cos(theta - desv * 0.5), 0.015)
            ];
            const linea = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), matFalla);
            linea.rotation.y = anguloY;
            grupo.add(linea);
        });
    }

    // Campo magnético dipolar (r = Rmax * sin²θ) generado por el Núcleo Externo líquido.
    // Solo se muestra al separar las capas.
    _construirCampoMagnetico(grupo, radioExt, texGlow) {
        this.grupoCampoMagnetico = new THREE.Group();
        this.grupoCampoMagnetico.rotation.z = 0.2;
        this.grupoCampoMagnetico.visible = false;

        const cantidadArcos = 8;
        const rMax = radioExt * 1.72;

        for (let i = 0; i < cantidadArcos; i++) {
            const rotY = (i / cantidadArcos) * Math.PI * 2;
            const puntos = [];
            const pasos = 48;

            for (let p = 0; p <= pasos; p++) {
                const t = p / pasos;
                const theta = 0.24 + t * (Math.PI - 0.48);
                const r = Math.max(radioExt * 0.94, rMax * Math.pow(Math.sin(theta), 2));
                const pt = new THREE.Vector3(
                    -r * Math.sin(theta),
                    r * Math.cos(theta),
                    0
                );
                pt.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
                puntos.push(pt);
            }

            const curva = new THREE.CatmullRomCurve3(puntos);
            this.curvasMagneticas.push(curva);

            const geoTubo = new THREE.TubeGeometry(curva, 48, 0.055, 6, false);
            const matTubo = new THREE.MeshBasicMaterial({
                color: 0x22d3ee,
                transparent: true,
                opacity: 0,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });

            const mallaTubo = new THREE.Mesh(geoTubo, matTubo);
            this.grupoCampoMagnetico.add(mallaTubo);
            this.mallasCampoMagnetico.push(mallaTubo);

            for (let k = 0; k < 3; k++) {
                const sprite = new THREE.Sprite(
                    new THREE.SpriteMaterial({
                        map: texGlow,
                        color: 0xa5f3fc,
                        transparent: true,
                        opacity: 0,
                        blending: THREE.AdditiveBlending,
                        depthWrite: false
                    })
                );
                sprite.scale.set(0.62, 0.62, 1);
                this.grupoCampoMagnetico.add(sprite);
                this.particulasMagneticas.push({
                    sprite,
                    curva,
                    progreso: (k / 3 + i * 0.125) % 1,
                    velocidad: 0.005
                });
            }
        }

        grupo.add(this.grupoCampoMagnetico);
    }

    _agregarBiselCorte(grupo, radioInt, radioExt, anguloY) {
        const puntos = [];
        const pasos = 40;

        for (let i = 0; i <= pasos; i++) {
            const theta = (i / pasos) * Math.PI;
            puntos.push(new THREE.Vector3(-radioExt * Math.sin(theta), radioExt * Math.cos(theta), 0));
        }
        for (let i = pasos; i >= 0; i--) {
            const theta = (i / pasos) * Math.PI;
            puntos.push(new THREE.Vector3(-radioInt * Math.sin(theta), radioInt * Math.cos(theta), 0));
        }
        puntos.push(puntos[0].clone());

        const geo = new THREE.BufferGeometry().setFromPoints(puntos);
        const mat = new THREE.LineBasicMaterial({
            color: 0xfef3c7,
            transparent: true,
            opacity: 0.25
        });
        const bisel = new THREE.Line(geo, mat);
        bisel.rotation.y = anguloY;
        grupo.add(bisel);
    }

    alternarSeparacionCapas() {
        this.capasSeparadas = !this.capasSeparadas;
        this.capasMeshes.forEach(item => {
            item.objetivoOffset = this.capasSeparadas ? item.datos.desplazamientoSeparado : 0;
        });
        return this.capasSeparadas;
    }

    alternarRotacion() {
        this.rotacionActiva = !this.rotacionActiva;
        return this.rotacionActiva;
    }

    update() {
        this.tiempo += 0.03;

        if (this._actualizarEntorno) {
            this._actualizarEntorno();
        }

        if (this.grupoTierra && this.rotacionActiva) {
            this.grupoTierra.rotation.y += 0.002;
        }

        // 1. Convección lenta de lava en el Manto
        if (this.texMantoAnim) {
            this.texMantoAnim.map.offset.y -= 0.0014;
            this.texMantoAnim.map.offset.x += 0.0005;
            this.texMantoAnim.emissiveMap.offset.copy(this.texMantoAnim.map.offset);
            this.texMantoAnim.bumpMap.offset.copy(this.texMantoAnim.map.offset);
        }

        const pulsoMagma = 1.08 + Math.sin(this.tiempo) * 0.16;
        this.mantoMateriales.forEach(mat => {
            mat.emissiveIntensity = pulsoMagma;
        });

        // 2. Remolino fluido rápido en el Núcleo Externo líquido
        if (this.texNucleoExtAnim) {
            this.texNucleoExtAnim.map.offset.x += 0.006;
            this.texNucleoExtAnim.map.offset.y -= 0.0028;
            this.texNucleoExtAnim.emissiveMap.offset.copy(this.texNucleoExtAnim.map.offset);
            this.texNucleoExtAnim.bumpMap.offset.copy(this.texNucleoExtAnim.map.offset);
        }

        const pulsoLiquido = 0.98 + Math.sin(this.tiempo * 1.6) * 0.14;
        this.nucleoExtMateriales.forEach(mat => {
            mat.emissiveIntensity = pulsoLiquido;
        });

        // 3. Campo magnético dipolar: visible SOLO cuando las capas están separadas
        const objetivoCampo = this.capasSeparadas ? 1 : 0;
        this.campoMagneticoAlpha += (objetivoCampo - this.campoMagneticoAlpha) * 0.08;

        if (this.grupoCampoMagnetico) {
            this.grupoCampoMagnetico.visible = this.campoMagneticoAlpha > 0.015;
            if (this.grupoCampoMagnetico.visible) {
                this.grupoCampoMagnetico.rotation.y += 0.0045;

                this.mallasCampoMagnetico.forEach((malla, idx) => {
                    malla.material.opacity = this.campoMagneticoAlpha * (0.58 + Math.sin(this.tiempo * 1.6 + idx) * 0.14);
                });

                this.particulasMagneticas.forEach(p => {
                    p.progreso = (p.progreso + p.velocidad) % 1;
                    const pos = p.curva.getPointAt(p.progreso);
                    p.sprite.position.copy(pos);
                    p.sprite.material.opacity = this.campoMagneticoAlpha * Math.sin(p.progreso * Math.PI);
                });
            }
        }

        // 4. Rotación sólida independiente del Núcleo Interno
        if (this.esferaNucleoInterno) {
            this.esferaNucleoInterno.rotation.y += 0.012;
            this.esferaNucleoInterno.material.emissiveIntensity = 1.18 + Math.sin(this.tiempo * 2) * 0.14;
        }

        // 5. Desplazamiento telescópico de capas
        const dirX = -0.7071;
        const dirZ = -0.7071;

        this.capasMeshes.forEach(item => {
            item.offsetActual += (item.objetivoOffset - item.offsetActual) * 0.09;
            item.grupo.position.set(
                dirX * item.offsetActual,
                0,
                dirZ * item.offsetActual
            );
        });
    }

    getClickableObjects() {
        return this.clickables;
    }

    onObjectClick(objeto) {
        const data = objeto?.userData;
        if (!data?.nombre) return;

        if (typeof this.onSeleccionarCapa === 'function') {
            this.onSeleccionarCapa(data);
        } else {
            ModalManager.mostrar({
                titulo: data.nombre,
                descripcion: data.descripcion,
                datoCurioso: data.datoCurioso || ''
            });
        }
    }

    destroy() {
        if (this.scene) this.scene.fog = null;
        this._texturas.forEach(tex => tex.dispose());
        this._texturas = [];
        this.mantoMateriales = [];
        this.nucleoExtMateriales = [];
        this.mallasCampoMagnetico = [];
        this.curvasMagneticas = [];
        this.particulasMagneticas = [];
        this.capasMeshes = [];
        this.clickables = [];
        super.destroy();
    }
}