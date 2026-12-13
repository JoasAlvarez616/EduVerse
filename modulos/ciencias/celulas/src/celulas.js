// modulos/ciencias/celulas/src/Celulas.js
import * as THREE from 'three';
import { ModuleBase } from '../../../../src/core/ModuleBase.js';
import { ModalManager } from '../../../../src/ui/ModalManager.js';
import { hacerOrganico, crearShapeOrganico, crearTuboCurvado } from '../../../../src/core/Organico.js';

// ═══════════════════════════════════════════════════════
// 📐 LAYOUT CENTRALIZADO — toca aquí para ajustar
// ═══════════════════════════════════════════════════════
const L = {
    celulaRadio: 3.6,                    // radio del citoplasma
    nucleo: { x: 0, y: 0.3, r: 0.85 },    // núcleo más pequeño
    envolturaR: 1.02,                    // envoltura pegada al núcleo
    rer: {
        rMin: 1.2, rMax: 1.55,
        aIni: 0.3, aFin: 1.45,           // solo lado superior derecho
        arcos: 3
    },
    // Organelos periféricos en coordenadas polares (ángulo, radio)
    perifericos: {
        mito1:      { ang: 2.35, rad: 2.15, rot: -0.4 },
        mito2:      { ang: 0.85, rad: 2.35, rot:  0.7 },
        mito3:      { ang: -1.55, rad: 2.30, rot: 1.2 },
        golgi:      { ang: 1.15, rad: 2.05, rot: -0.5 },
        lisosoma1:  { ang: 3.10, rad: 2.20, r: 0.24 },
        lisosoma2:  { ang: 0.45, rad: 2.60, r: 0.20 },
        vacuola:    { ang: -0.55, rad: 2.60, r: 0.30 },
        peroxisoma: { ang: -2.40, rad: 2.20, r: 0.20 },
        centrosoma: { ang: 1.55, rad: 2.55 }
    }
};

const polar = (ang, rad) => new THREE.Vector3(
    Math.cos(ang) * rad,
    Math.sin(ang) * rad,
    0
);
const rand = (min, max) => min + Math.random() * (max - min);

export class Celulas extends ModuleBase {
    constructor() {
        super({ nombre: 'Células' });
        this.organelosInteractivos = [];
        this._resizeHandler = null;
        this._materiales = [];
        this._geometrias = [];
    }

    // ═══════════════════════════════════════════════════
    // INIT
    // ═══════════════════════════════════════════════════
    init() {
        super.init();
        this.scene.background = new THREE.Color(0xdfe7ef);

        this._configurarCamara();
        this._configurarLuces();

        // Orden de construcción: fondo → frente
        this._crearCitoplasma();
        this._crearMembrana();
        this._crearREL();
        this._crearRibosomas();
        this._crearRER();
        this._crearEnvolturaNuclear();
        this._crearNucleo();
        this._crearGolgi();
        this._crearMitocondrias();
        this._crearLisosomas();
        this._crearVacuola();
        this._crearPeroxisoma();
        this._crearCentrosoma();

        console.log('🌱 Célula orgánica cargada');
    }

    _configurarCamara() {
        if (!this.camera) return;
        this.camera.position.set(0, 0, 8.5);
        this.camera.lookAt(0, 0, 0);
        if (this.controls) {
            this.controls.enableRotate = false;
            this.controls.enableZoom = true;
            this.controls.minDistance = 5;
            this.controls.maxDistance = 12;
            this.controls.target.set(0, 0, 0);
        }
    }

    _configurarLuces() {
        this.scene.add(new THREE.AmbientLight(0xffffff, 0.9));
        const luz1 = new THREE.DirectionalLight(0xffffff, 0.55);
        luz1.position.set(4, 6, 9);
        this.scene.add(luz1);
        const luz2 = new THREE.DirectionalLight(0xaaccff, 0.2);
        luz2.position.set(-5, -3, 4);
        this.scene.add(luz2);
    }

    // ═══════════════════════════════════════════════════
    // HELPERS
    // ═══════════════════════════════════════════════════
    _mat(color, opts = {}) {
        const m = new THREE.MeshStandardMaterial({
            color,
            roughness: opts.roughness ?? 0.6,
            metalness: opts.metalness ?? 0.0,
            transparent: opts.transparent ?? false,
            opacity: opts.opacity ?? 1,
            side: opts.side ?? THREE.FrontSide
        });
        this._materiales.push(m);
        return m;
    }

    _geo(g) {
        this._geometrias.push(g);
        return g;
    }

    _registrar(grupo, id, nombre, emoji, descripcion, datoCurioso) {
        const data = { id, nombre, emoji, descripcion, datoCurioso };
        grupo.userData = data;
        grupo.traverse(c => {
            if (c.isMesh) {
                c.userData = data;
                this.organelosInteractivos.push(c);
            }
        });
        this.scene.add(grupo);
        return grupo;
    }

    // ═══════════════════════════════════════════════════
    // CITOPLASMA — borde irregular + bisel
    // ═══════════════════════════════════════════════════
    _crearCitoplasma() {
        const shape = crearShapeOrganico(L.celulaRadio, {
            picos: 5, amplitud: 0.04, numPts: 180, semilla: 0.8
        });
        const geo = this._geo(new THREE.ExtrudeGeometry(shape, {
            depth: 0.3,
            bevelEnabled: true,
            bevelThickness: 0.15,
            bevelSize: 0.18,
            bevelSegments: 6,
            curveSegments: 64
        }));
        const mat = this._mat(0xcde0f5, {
            roughness: 0.35, transparent: true, opacity: 0.5
        });
        const c = new THREE.Mesh(geo, mat);
        c.position.z = -0.7;
        this.scene.add(c);
    }

    // ═══════════════════════════════════════════════════
    // MEMBRANA — doble línea + proteínas
    // ═══════════════════════════════════════════════════
    _crearMembrana() {
        const perfil = (radio) => {
            const pts = [];
            const n = 180;
            for (let i = 0; i <= n; i++) {
                const a = (i / n) * Math.PI * 2;
                const ond = 1
                    + Math.sin(a * 5 + 0.8) * 0.04
                    + Math.cos(a * 3 + 1.5) * 0.025;
                pts.push(new THREE.Vector3(
                    Math.cos(a) * radio * ond,
                    Math.sin(a) * radio * ond,
                    0.18
                ));
            }
            return pts;
        };

        // Exterior
        const geoE = this._geo(new THREE.BufferGeometry().setFromPoints(perfil(L.celulaRadio)));
        this.scene.add(new THREE.Line(geoE, new THREE.LineBasicMaterial({
            color: 0x4f6fa8, linewidth: 2
        })));

        // Interior
        const geoI = this._geo(new THREE.BufferGeometry().setFromPoints(perfil(L.celulaRadio * 0.93)));
        this.scene.add(new THREE.Line(geoI, new THREE.LineBasicMaterial({
            color: 0x8fb7ff, linewidth: 1.2
        })));

        // Proteínas transmembrana
        const matP = this._mat(0x6a9ac0, { roughness: 0.6 });
        for (let i = 0; i < 14; i++) {
            const a = (i / 14) * Math.PI * 2 + Math.random() * 0.3;
            const ond = 1 + Math.sin(a * 5 + 0.8) * 0.04;
            const r = L.celulaRadio * 0.965 * ond;
            const geo = this._geo(new THREE.SphereGeometry(0.05 + Math.random() * 0.02, 12, 12));
            hacerOrganico(geo, 0.01, 8, i * 1.3);
            const p = new THREE.Mesh(geo, matP);
            p.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.18);
            this.scene.add(p);
        }
    }

    // ═══════════════════════════════════════════════════
    // ENVOLTURA NUCLEAR — solo anillo + poros
    // ═══════════════════════════════════════════════════
    _crearEnvolturaNuclear() {
        const g = new THREE.Group();
        const r = L.envolturaR;

        const shape = crearShapeOrganico(r, {
            picos: 6, amplitud: 0.03, numPts: 140, semilla: 2.4
        });

        const pts = shape.getPoints(140);
        const geo = this._geo(new THREE.BufferGeometry().setFromPoints(pts));
        g.add(new THREE.Line(geo, new THREE.LineBasicMaterial({
            color: 0xb84a88, transparent: true, opacity: 0.75
        })));

        // Poros
        const matP = this._mat(0xd0c0d8, { transparent: true, opacity: 0.55, side: THREE.DoubleSide });
        for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2 + 0.15;
            const ond = 1 + Math.sin(a * 6 + 2.4) * 0.03;
            const rp = r * ond * 1.02;
            const gp = this._geo(new THREE.RingGeometry(0.025, 0.05, 8));
            const p = new THREE.Mesh(gp, matP);
            p.position.set(Math.cos(a) * rp, Math.sin(a) * rp, 0.008);
            g.add(p);
        }

        g.position.set(L.nucleo.x, L.nucleo.y, 0.22);
        this._registrar(g, 'envoltura', 'Envoltura Nuclear', '🟣',
            'Doble membrana con poros que rodea el núcleo. Regula el paso de moléculas.',
            'Los poros permiten el paso selectivo de ARN y proteínas.');
    }

    // ═══════════════════════════════════════════════════
    // NÚCLEO — esfera orgánica + cromatina
    // ═══════════════════════════════════════════════════
    _crearNucleo() {
        const g = new THREE.Group();
        const r = L.nucleo.r;

        // Halo suave
        const geoH = this._geo(new THREE.CircleGeometry(r * 1.15, 56));
        const matH = this._mat(0xc080a0, { transparent: true, opacity: 0.2, side: THREE.DoubleSide });
        const halo = new THREE.Mesh(geoH, matH);
        halo.position.z = -0.01;
        g.add(halo);

        // Cuerpo
        const geoN = this._geo(new THREE.SphereGeometry(r, 64, 64));
        hacerOrganico(geoN, 0.12, 2.2, 3.1);
        const matN = this._mat(0xe6a8c9, { roughness: 0.7 });
        const nucleo = new THREE.Mesh(geoN, matN);
        nucleo.scale.z = 0.42;
        g.add(nucleo);

        // Cromatina interna (tubos curvos DENTRO del núcleo)
        const matC = this._mat(0xb07090, { roughness: 0.7, transparent: true, opacity: 0.6 });
        for (let i = 0; i < 8; i++) {
            const pts = [];
            for (let j = 0; j < 4; j++) {
                // Máximo 0.6 * r para no salirse del núcleo
                pts.push(new THREE.Vector3(
                    rand(-r * 0.6, r * 0.6),
                    rand(-r * 0.6, r * 0.6),
                    rand(-0.15, 0.15)
                ));
            }
            const tGeo = this._geo(crearTuboCurvado(pts, 0.015, 18));
            g.add(new THREE.Mesh(tGeo, matC));
        }

        // Nucléolo (dentro del núcleo, no al borde)
        const rNu = 0.24;
        const geoNu = this._geo(new THREE.SphereGeometry(rNu, 48, 48));
        hacerOrganico(geoNu, 0.1, 3.5, 7.2);
        const matNu = this._mat(0xba5a8a, { roughness: 0.6 });
        const nu = new THREE.Mesh(geoNu, matNu);
        nu.scale.z = 0.55;
        nu.position.set(0.15, -0.1, 0.3);
        g.add(nu);

        g.position.set(L.nucleo.x, L.nucleo.y, 0.2);
        this._registrar(g, 'nucleo', 'Núcleo', '🧬',
            'Centro de control celular. Contiene el ADN organizado en cromatina.',
            'El ADN de una célula humana mide ~2 metros si se estira.');
    }

    // ═══════════════════════════════════════════════════
    // RER — solo 3 arcos en el lado superior derecho
    // ═══════════════════════════════════════════════════
    _crearRER() {
        const g = new THREE.Group();
        const { rMin, rMax, aIni, aFin, arcos } = L.rer;

        for (let i = 0; i < arcos; i++) {
            const t = i / (arcos - 1);
            const radioBase = rMin + t * (rMax - rMin);
            const numPts = 36;

            const shape = new THREE.Shape();

            // Borde externo
            for (let j = 0; j <= numPts; j++) {
                const p = j / numPts;
                const a = aIni + p * (aFin - aIni);
                const ond = 1 + Math.sin(a * 5 + i * 0.8) * 0.04;
                const x = L.nucleo.x + Math.cos(a) * radioBase * ond;
                const y = L.nucleo.y + Math.sin(a) * radioBase * ond;
                if (j === 0) shape.moveTo(x, y);
                else shape.lineTo(x, y);
            }
            // Borde interno
            const rInt = radioBase - 0.11;
            for (let j = numPts; j >= 0; j--) {
                const p = j / numPts;
                const a = aIni + p * (aFin - aIni);
                const ond = 1 + Math.sin(a * 5 + i * 0.8) * 0.04;
                shape.lineTo(
                    L.nucleo.x + Math.cos(a) * rInt * ond,
                    L.nucleo.y + Math.sin(a) * rInt * ond
                );
            }
            shape.closePath();

            const geo = this._geo(new THREE.ShapeGeometry(shape));
            const mat = this._mat(0xb8e65a, {
                transparent: true, opacity: 0.55 - i * 0.08, side: THREE.DoubleSide
            });
            g.add(new THREE.Mesh(geo, mat));

            // Borde
            const pts = shape.getPoints(50);
            const geoB = this._geo(new THREE.BufferGeometry().setFromPoints(pts));
            g.add(new THREE.Line(geoB, new THREE.LineBasicMaterial({
                color: 0x8cc740, transparent: true, opacity: 0.5
            })));

            // Ribosomas
            const rPos = [];
            for (let k = 0; k < 18; k++) {
                const p = k / 18;
                const a = aIni + p * (aFin - aIni);
                const rr = radioBase * 1.04;
                rPos.push(
                    L.nucleo.x + Math.cos(a) * rr + (Math.random() - 0.5) * 0.03,
                    L.nucleo.y + Math.sin(a) * rr + (Math.random() - 0.5) * 0.03,
                    0
                );
            }
            const rGeo = this._geo(new THREE.BufferGeometry());
            rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
            g.add(new THREE.Points(rGeo, new THREE.PointsMaterial({
                color: 0x8f59d1, size: 0.04, transparent: true, opacity: 0.7
            })));
        }

        g.position.z = 0.14;
        this._registrar(g, 'rer', 'Retículo Endoplasmático Rugoso', '🌿',
            'Sacos aplanados con ribosomas. Fabrica y modifica proteínas.',
            'Más del 50% de las membranas celulares.');
    }

    // ═══════════════════════════════════════════════════
    // REL — puntos dispersos en anillo medio
    // ═══════════════════════════════════════════════════
    _crearREL() {
        const g = new THREE.Group();
        const posiciones = [];

        for (let i = 0; i < 400; i++) {
            const a = Math.random() * Math.PI * 2;
            const r = 1.6 + Math.random() * 1.2;  // entre 1.6 y 2.8
            const x = Math.cos(a) * r;
            const y = Math.sin(a) * r;
            // Excluir zona del núcleo
            const dx = x - L.nucleo.x;
            const dy = y - L.nucleo.y;
            if (Math.sqrt(dx * dx + dy * dy) > L.envolturaR * 1.1) {
                posiciones.push(x, y, 0);
            }
        }

        const geo = this._geo(new THREE.BufferGeometry());
        geo.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
        g.add(new THREE.Points(geo, new THREE.PointsMaterial({
            color: 0xb8e65a, size: 0.04, transparent: true, opacity: 0.35
        })));

        g.position.z = 0.1;
        this._registrar(g, 'rel', 'Retículo Endoplasmático Liso', '🌱',
            'Red tubular sin ribosomas. Sintetiza lípidos.',
            'Abundante en células hepáticas.');
    }

    // ═══════════════════════════════════════════════════
    // GOLGI — cisternas curvas, ubicado en el sector superior derecho
    // ═══════════════════════════════════════════════════
    _crearGolgi() {
        const cfg = L.perifericos.golgi;
        const g = new THREE.Group();
        const matG = this._mat(0xaa6da8, { roughness: 0.5, metalness: 0.05 });

        for (let i = 0; i < 6; i++) {
            const curvatura = 0.2 - i * 0.02;
            const ancho = 0.65 - i * 0.04;
            const perfil = [];
            const seg = 20;
            for (let j = 0; j <= seg; j++) {
                const t = j / seg;
                const x = (t - 0.5) * ancho * 2;
                const y = Math.cos(t * Math.PI) * curvatura - curvatura;
                perfil.push(new THREE.Vector2(Math.abs(x), y));
            }
            const geo = this._geo(new THREE.LatheGeometry(perfil, 28));
            hacerOrganico(geo, 0.02, 4.5, i * 2.3);
            const c = new THREE.Mesh(geo, matG);
            c.scale.set(1, 1, 0.35);
            c.position.set(0, (i - 2.5) * 0.1, i * 0.02);
            c.rotation.y = i * 0.08;
            g.add(c);
        }

        // Vesículas alrededor
        const matV = this._mat(0xc485c2, { roughness: 0.4 });
        const posiciones = [
            [-0.55, 0.3], [0.6, 0.25], [-0.5, -0.3],
            [0.55, -0.25], [0, 0.4], [0, -0.35]
        ];
        posiciones.forEach(([x, y], i) => {
            const r = 0.07 + Math.random() * 0.02;
            const geo = this._geo(new THREE.SphereGeometry(r, 16, 16));
            hacerOrganico(geo, 0.015, 6, i * 3.7);
            const v = new THREE.Mesh(geo, matV);
            v.position.set(x, y, 0.05);
            g.add(v);
        });

        const pos = polar(cfg.ang, cfg.rad);
        g.position.set(pos.x, pos.y, 0.18);
        g.rotation.z = cfg.rot;
        this._registrar(g, 'golgi', 'Aparato de Golgi', '📦',
            'Cisternas curvas que modifican y empaquetan proteínas.',
            'Tiene cara cis (entrada) y cara trans (salida).');
    }

    // ═══════════════════════════════════════════════════
    // MITOCONDRIAS — 3 cápsulas en sectores separados
    // ═══════════════════════════════════════════════════
    _crearMitocondrias() {
        const configs = [
            { key: 'mito1', id: 'mito1' },
            { key: 'mito2', id: 'mito2' },
            { key: 'mito3', id: 'mito3' }
        ];

        configs.forEach(({ key, id }, idx) => {
            const cfg = L.perifericos[key];
            const g = new THREE.Group();

            const geo = this._geo(new THREE.CapsuleGeometry(0.26, 0.55, 20, 40));
            hacerOrganico(geo, 0.05, 3.0, idx * 4.1);
            const mat = this._mat(0xf5c062, { roughness: 0.55, metalness: 0.05 });
            const cuerpo = new THREE.Mesh(geo, mat);
            cuerpo.scale.z = 0.55;
            g.add(cuerpo);

            // Crestas internas
            const matC = this._mat(0xd09040, { roughness: 0.7, transparent: true, opacity: 0.8 });
            for (let i = 0; i < 4; i++) {
                const t = (i / 3) - 0.5;
                const pts = [
                    new THREE.Vector3(-0.1, t * 0.4, 0.05),
                    new THREE.Vector3(0, t * 0.4 + 0.04, 0.11),
                    new THREE.Vector3(0.1, t * 0.4, 0.05)
                ];
                const tGeo = this._geo(crearTuboCurvado(pts, 0.022, 12));
                g.add(new THREE.Mesh(tGeo, matC));
            }

            const pos = polar(cfg.ang, cfg.rad);
            g.position.set(pos.x, pos.y, 0.18);
            g.rotation.z = cfg.rot;
            this._registrar(g, id, 'Mitocondria', '⚡',
                'Central energética con crestas internas. Produce ATP.',
                'Tiene su propio ADN, heredado solo de la madre.');
        });
    }

    // ═══════════════════════════════════════════════════
    // LISOSOMAS — 2 esferas irregulares
    // ═══════════════════════════════════════════════════
    _crearLisosomas() {
        ['lisosoma1', 'lisosoma2'].forEach((key, idx) => {
            const cfg = L.perifericos[key];
            const g = new THREE.Group();

            const geo = this._geo(new THREE.SphereGeometry(cfg.r, 40, 40));
            hacerOrganico(geo, 0.035, 4.0, idx * 5.3);
            const mat = this._mat(0xffb347, { roughness: 0.6 });
            g.add(new THREE.Mesh(geo, mat));

            // Gránulos internos
            const matG = this._mat(0xa05030, { roughness: 0.5 });
            for (let i = 0; i < 10; i++) {
                const a = Math.random() * Math.PI * 2;
                const rr = Math.random() * cfg.r * 0.55;
                const geoG = this._geo(new THREE.SphereGeometry(0.01, 8, 8));
                const gran = new THREE.Mesh(geoG, matG);
                gran.position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0.04);
                g.add(gran);
            }

            const pos = polar(cfg.ang, cfg.rad);
            g.position.set(pos.x, pos.y, 0.2);
            this._registrar(g, key, 'Lisosoma', '🟠',
                'Vesícula digestiva con enzimas hidrolíticas.',
                'Su pH interno es ~5.0, más ácido que el citoplasma.');
        });
    }

    // ═══════════════════════════════════════════════════
    // VACUOLA
    // ═══════════════════════════════════════════════════
    _crearVacuola() {
        const cfg = L.perifericos.vacuola;
        const g = new THREE.Group();

        const geo = this._geo(new THREE.SphereGeometry(cfg.r, 40, 40));
        hacerOrganico(geo, 0.03, 3.8, 6.4);
        const mat = this._mat(0xa0c0d0, {
            roughness: 0.2, transparent: true, opacity: 0.75
        });
        g.add(new THREE.Mesh(geo, mat));

        const pos = polar(cfg.ang, cfg.rad);
        g.position.set(pos.x, pos.y, 0.18);
        this._registrar(g, 'vacuola', 'Vacuola', '💧',
            'Compartimento de almacenamiento de agua, iones y desechos.',
            'En células vegetales puede ocupar el 90% del volumen.');
    }

    // ═══════════════════════════════════════════════════
    // PEROXISOMA
    // ═══════════════════════════════════════════════════
    _crearPeroxisoma() {
        const cfg = L.perifericos.peroxisoma;
        const g = new THREE.Group();

        const geo = this._geo(new THREE.SphereGeometry(cfg.r, 32, 32));
        hacerOrganico(geo, 0.025, 5.0, 9.1);
        const mat = this._mat(0xffb347, { roughness: 0.6 });
        g.add(new THREE.Mesh(geo, mat));

        const pos = polar(cfg.ang, cfg.rad);
        g.position.set(pos.x, pos.y, 0.2);
        this._registrar(g, 'peroxisoma', 'Peroxisoma', '🧪',
            'Organelo oxidativo que degrada ácidos grasos.',
            'Se multiplica por fisión binaria como las bacterias.');
    }

    // ═══════════════════════════════════════════════════
    // CENTROSOMA — 2 cilindros perpendiculares
    // ═══════════════════════════════════════════════════
    _crearCentrosoma() {
        const cfg = L.perifericos.centrosoma;
        const g = new THREE.Group();
        const mat = this._mat(0xd94b6a, { roughness: 0.5 });

        const geo1 = this._geo(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 16));
        hacerOrganico(geo1, 0.008, 6, 1.1);
        const c1 = new THREE.Mesh(geo1, mat);
        g.add(c1);

        const geo2 = this._geo(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 16));
        hacerOrganico(geo2, 0.008, 6, 2.2);
        const c2 = new THREE.Mesh(geo2, mat);
        c2.rotation.z = Math.PI / 2;
        c2.position.x = 0.05;
        g.add(c2);

        const pos = polar(cfg.ang, cfg.rad);
        g.position.set(pos.x, pos.y, 0.2);
        this._registrar(g, 'centrosoma', 'Centrosoma', '🎪',
            'Centro organizador de microtúbulos. Dos centriolos perpendiculares.',
            'Se duplica durante la división celular.');
    }

    // ═══════════════════════════════════════════════════
    // RIBOSOMAS — puntos en anillo medio
    // ═══════════════════════════════════════════════════
    _crearRibosomas() {
        const posiciones = [];
        for (let i = 0; i < 450; i++) {
            const a = Math.random() * Math.PI * 2;
            const r = 1.3 + Math.random() * 2.0;
            const x = Math.cos(a) * r;
            const y = Math.sin(a) * r;
            const dx = x - L.nucleo.x;
            const dy = y - L.nucleo.y;
            if (Math.sqrt(dx * dx + dy * dy) > L.envolturaR * 1.05) {
                posiciones.push(x, y, 0.1 + Math.random() * 0.1);
            }
        }
        const geo = this._geo(new THREE.BufferGeometry());
        geo.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
        const mat = new THREE.PointsMaterial({
            color: 0x8f59d1, size: 0.03, transparent: true, opacity: 0.45,
            sizeAttenuation: true
        });
        this.scene.add(new THREE.Points(geo, mat));
    }

    // ═══════════════════════════════════════════════════
    // INTERACCIÓN
    // ═══════════════════════════════════════════════════
    getClickableObjects() {
        return this.organelosInteractivos;
    }

    onObjectClick(objeto) {
        const data = objeto.userData;
        if (data?.nombre) {
            ModalManager.mostrar({
                titulo: `${data.emoji || ''} ${data.nombre}`.trim(),
                descripcion: data.descripcion,
                datoCurioso: data.datoCurioso
            });
        }
    }

    update() {
        const t = performance.now() * 0.001;
        this.organelosInteractivos.forEach(o => {
            if (o.userData.id?.startsWith('mito')) {
                o.rotation.z += Math.sin(t * 0.8) * 0.0005;
            }
        });
    }

    destroy() {
        if (this._resizeHandler) {
            window.removeEventListener('resize', this._resizeHandler);
            this._resizeHandler = null;
        }
        this._geometrias.forEach(g => g.dispose?.());
        this._materiales.forEach(m => m.dispose?.());
        this._geometrias = [];
        this._materiales = [];
        this.organelosInteractivos = [];
        super.destroy();
    }
}