// CALORE: l'aria calda dietro i motori, che fa tremare ciò che si vede attraverso.
// Finito il disegno si copia il pezzo di immagine attorno allo scarico e lo si ridisegna spostando un poco i punti.
import * as THREE from 'three';

const LARGO = 5.2, LUNGO = 10, DA = 1.5;  // del pennacchio, in unità del mondo; DA: dove comincia, dietro il centro della navicella
const PEZZO = { l: 0.62, a: 0.5 };        // quanta immagine si copia: il resto non serve

export function creaCalore(renderer) {
  const scena = new THREE.Scene(), gruppo = new THREE.Group(), misura = new THREE.Vector2(), origine = new THREE.Vector2(), centro = new THREE.Vector3();
  const mat = new THREE.ShaderMaterial({
    uniforms: { foto: { value: null }, misura: { value: misura }, origine: { value: origine }, tempo: { value: 0 }, forza: { value: 0 }, schermo: { value: new THREE.Vector2(1, 1) }, motori: { value: new THREE.Vector2(1, 1) } },
    vertexShader: `uniform vec2 schermo; varying vec2 vPosto; varying float vPunti; varying vec3 vDove;
      void main() { vPosto = vec2(position.x, position.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vPunti = projectionMatrix[1][1] * schermo.y * 0.5 / gl_Position.w;
        vDove = vec3((gl_Position.xy / gl_Position.w * 0.5 + 0.5) * schermo, 1.0) * gl_Position.w; }`,  // quanti punti dello schermo è lunga un'unità del mondo
    fragmentShader: `uniform sampler2D foto; uniform vec2 misura, origine, motori; uniform float tempo, forza; varying vec2 vPosto; varying float vPunti; varying vec3 vDove;
      void main() {
        float d = vPosto.y / ${LUNGO.toFixed(1)}, x = vPosto.x, largo = 0.4 + d * 1.1;
        float sx = (x + 0.88) / largo, dx = (x - 0.88) / largo;
        float m = min(1.0, motori.x * exp(-sx * sx) + motori.y * exp(-dx * dx));
        m *= smoothstep(0.0, 0.1, d) * (1.0 - d) * (1.0 - smoothstep(${(LARGO / 2 - 0.7).toFixed(2)}, ${(LARGO / 2).toFixed(2)}, abs(x)));
        float z = vPosto.y - tempo * 15.0;  // le onde corrono via all'indietro
        float a = sin(z * 2.4 + sin(x * 4.3 + tempo * 7.0) * 1.3) + 0.6 * sin(z * 5.2 - x * 5.1 + tempo * 5.0);
        float b = sin(z * 2.3 + x * 6.1 + 1.7) + 0.6 * sin(z * 5.3 + x * 9.7 - tempo * 6.0);
        // il punto dello schermo si calcola: sulla scheda di Ale gl_FragCoord arriva sbagliato e l'effetto spariva
        vec2 q = (vDove.xy / vDove.z - origine + vec2(a, b * 0.6) * m * forza * vPunti) / misura;
        if (m < 0.01 || q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) discard;
        gl_FragColor = vec4(texture2D(foto, q).rgb * (1.0 + 0.035 * a * m), 1.0);
      }`,
    depthWrite: false,
  });
  const velo = new THREE.Mesh(new THREE.PlaneGeometry(LARGO, LUNGO).rotateX(-Math.PI / 2).translate(0, 0, LUNGO / 2), mat);
  velo.frustumCulled = false;
  gruppo.add(velo); scena.add(gruppo);
  let foto = null, w = 0, h = 0;
  return {
    velo,
    misura(largo, alto) {
      w = largo; h = alto; foto?.dispose();
      misura.set(Math.ceil(w * PEZZO.l), Math.ceil(h * PEZZO.a));
      foto = new THREE.FramebufferTexture(misura.x, misura.y);
      foto.minFilter = foto.magFilter = THREE.LinearFilter;
      mat.uniforms.foto.value = foto; mat.uniforms.schermo.value.set(w, h);
    },
    // quanto: 0 dall'alto, 1 da dietro; spinta: 0-1; motori: [sinistro, destro], quanto scalda ognuno
    aggiorna(ufo, dt, quanto, spinta, motori) {
      velo.visible = ufo.visible;
      gruppo.position.copy(ufo.position); gruppo.rotation.copy(ufo.rotation);
      velo.position.set(0, 0.08, DA); velo.rotation.x = 0.3 * quanto;  // da dietro il pennacchio si piega verso chi guarda, se no si vede di taglio
      mat.uniforms.tempo.value = (mat.uniforms.tempo.value + dt) % 1000;
      mat.uniforms.forza.value = (0.3 + 0.16 * spinta) * (1 - 0.5 * quanto);
      mat.uniforms.motori.value.fromArray(motori);
    },
    disegna(camera) {
      if (!velo.visible || !foto) return;
      gruppo.updateMatrixWorld();
      centro.set(0, 0, LUNGO * 0.4).applyMatrix4(velo.matrixWorld).project(camera);
      origine.set(Math.round(Math.max(0, Math.min(w - misura.x, (centro.x + 1) / 2 * w - misura.x / 2))), Math.round(Math.max(0, Math.min(h - misura.y, (centro.y + 1) / 2 * h - misura.y / 2))));
      renderer.copyFramebufferToTexture(foto, origine);
      renderer.autoClear = false; renderer.render(scena, camera); renderer.autoClear = true;
    },
  };
}
