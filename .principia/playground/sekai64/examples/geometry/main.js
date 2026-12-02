function requireElement(name) {
  const element = document.getElementById(`sekai64-${name}`);

  if (!element) {
    throw new Error(`Missing Sekai64 element: #sekai64-${name}`);
  }

  return element;
}

export async function run({ module, imports }) {
  const {
    createEngine,
    Scene,
    PerspectiveCamera,
    Mesh,
    Node,
    BoxGeometry,
    SphereGeometry,
    CylinderGeometry,
    StandardMaterial,
    AmbientLight,
    DirectionalLight,
    PointLight,
    EnvironmentLight,
  } = module;
  const { OrbitControls } = imports.controls;

  const viewport = requireElement('viewport');
  const status = requireElement('status');
  const listeners = new AbortController();
  let canvas = requireElement('canvas');
  let engine;
  let scene;
  let orbit;
  let camera;
  let disposed = false;
  let rotating = false;
  let shadows = true;
  let lastStatsTime = -1;

  function setStatus(message) {
    status.textContent = message;
  }

  function listen(element, event, callback) {
    element.addEventListener(event, callback, { signal: listeners.signal });
  }

  function cleanup() {
    if (disposed) return;
    disposed = true;
    listeners.abort();
    engine?.stop();
    orbit?.dispose();
    camera?.dispose();
    scene?.dispose();
    if (engine) {
      void engine.disposeAsync().catch(error => console.error(error));
    }
  }

  async function initialize(backend) {
    return createEngine({
      canvas,
      renderer: backend,
      maxPixelRatio: 1.5,
      antialias: true,
      alpha: false,
      shadows: { enabled: true, mapSize: 1024, cascades: 1 },
      imageQuality: { msaaSamples: 1 },
      colorManagement: { toneMapping: 'aces', exposure: 1.1 },
      environmentLighting: {
        enabled: true,
        intensity: 0.65,
        specularIntensity: 0.55,
        skyColor: [0.72, 0.82, 1],
        groundColor: [0.28, 0.24, 0.2],
      },
    });
  }

  try {
    engine = await initialize('webgl2');
    engine.setClearColor('#151b24');
    scene = new Scene();
    camera = new PerspectiveCamera({ fieldOfView: 42, near: 0.1, far: 100 });
    const cameraHome = [3.3, 3.5, 8.5];
    const cameraTarget = [0, 0.85, 0];
    camera.position.set(...cameraHome);
    camera.lookAt(cameraTarget);
    orbit = new OrbitControls({
      camera,
      target: cameraTarget,
      eventTarget: canvas,
      minDistance: 3,
      maxDistance: 24,
      maxPolarAngle: Math.PI / 2 - 0.04,
    });

    // Each mesh owns its resources, so disposal releases the complete scene.
    function mesh(parent, geometry, materialOptions, position, rotation) {
      const object = new Mesh({
        geometry,
        material: new StandardMaterial(materialOptions),
        ownsResources: true,
      });
      object.position.set(...position);
      if (rotation) object.rotation.set(...rotation);
      parent.add(object);
      return object;
    }

    const stage = new Node({ name: 'Exhibition' });
    scene.add(stage);
    const floor = mesh(scene, new BoxGeometry({ width: 17, height: 0.2, depth: 17 }), {
      baseColor: '#303945', roughness: 0.84,
    }, [0, -0.12, 0]);
    floor.castShadow = false;

    const ambient = new AmbientLight({ color: '#c2d4e7', intensity: 0.25 });
    const key = new DirectionalLight({ color: '#fff2dc', intensity: 2.2, direction: [-0.7, -1, -0.45] });
    key.castShadow = true;
    const fill = new PointLight({ color: '#8ac8ff', intensity: 8, range: 12 });
    fill.position.set(3, 4, 2);
    const environment = new EnvironmentLight({ color: '#aabfd6', groundColor: '#414451', intensity: 0.4, specularIntensity: 0.5 });
    scene.add(ambient, key, fill, environment);

    const objects = [];
    objects.push(mesh(stage, new BoxGeometry({ width: 1.1, height: 1.1, depth: 1.1 }), {
      baseColor: '#abc4d8', roughness: 0.42, metallic: 0.25,
    }, [-1.7, 1, 0], [0.2, 0.4, 0.15]));
    const core = mesh(stage, new SphereGeometry({ radius: 0.66, widthSegments: 32, heightSegments: 16 }), {
      baseColor: '#d8af83', roughness: 0.33, metallic: 0.4,
    }, [0, 1, 0]);
    objects.push(core);
    objects.push(mesh(stage, new CylinderGeometry({ radiusTop: 0.33, radiusBottom: 0.66, height: 1.25, radialSegments: 48 }), {
      baseColor: '#81aba4', roughness: 0.5, metallic: 0.2,
    }, [1.7, 1, 0]));
    for (let index = 0; index < 3; index++) {
      mesh(stage, new CylinderGeometry({ radiusTop: 0.75, radiusBottom: 0.8, height: 0.22 }), {
        baseColor: '#73818a', roughness: 0.7,
      }, [(index - 1) * 1.7, 0.11, 0]);
    }

    function numericControl(name, update) {
      const input = requireElement(name);
      const output = requireElement(`${name}-value`);
      const apply = () => {
        const value = Number(input.value);
        output.textContent = String(value);
        update(value);
      };
      listen(input, 'input', apply);
      apply();
    }

    numericControl('segments', value => {
      core.setGeometry(new SphereGeometry({ radius: 0.66, widthSegments: value, heightSegments: value / 2 }));
    });
    numericControl('rotation', value => {
      objects.forEach(object => { object.rotation.y = value * Math.PI / 180; });
    });
    numericControl('scale', value => {
      objects.forEach(object => object.scale.set(value, value, value));
    });

    const spin = requireElement('spin');
    listen(spin, 'click', () => {
      rotating = !rotating;
      spin.setAttribute('aria-pressed', String(rotating));
      spin.textContent = rotating ? 'Pause rotation' : 'Auto rotate';
    });

    const shadowToggle = requireElement('shadow-toggle');
    listen(shadowToggle, 'click', () => {
      shadows = !shadows;
      key.castShadow = shadows;
      engine.setShadowOptions({ enabled: shadows });
      shadowToggle.setAttribute('aria-pressed', String(shadows));
      shadowToggle.textContent = shadows ? 'Shadows on' : 'Shadows off';
    });

    listen(requireElement('home-view'), 'click', () => {
      camera.position.set(...cameraHome);
      camera.lookAt(cameraTarget);
      orbit.syncFromCamera();
      stage.rotation.y = 0;
    });

    const backendLabel = requireElement('backend');
    backendLabel.textContent = engine.capabilities.backend.toUpperCase();
    const capabilities = engine.capabilities;
    setStatus(`Renderer active · ${capabilities.features.shadows ? 'Shadow maps supported' : 'Shadow maps unavailable'} · max texture ${capabilities.maxTextureSize}px`);

    function updateStats() {
      const stats = engine.stats;
      requireElement('fps').textContent = Math.round(stats.framesPerSecond).toString();
      requireElement('draws').textContent = stats.drawCalls.toLocaleString();
      requireElement('triangles').textContent = stats.triangles.toLocaleString();
      requireElement('frame').textContent = `${stats.frameTime.toFixed(1)} ms`;
    }

    // Render once before the loop so initialization errors are reported immediately.
    engine.render(scene, camera);
    updateStats();
    engine.start(frame => {
      if (disposed) return;
      try {
        orbit.update(frame.deltaTime);
        if (rotating) stage.rotation.y += frame.deltaTime * 0.25;
        engine.render(scene, camera);
        if (frame.elapsedTime - lastStatsTime > 0.25) {
          updateStats();
          lastStatsTime = frame.elapsedTime;
        }
      } catch (error) {
        setStatus(`Rendering stopped: ${error.message}`);
        // Stop outside the callback: Engine schedules its next frame after it returns.
        queueMicrotask(cleanup);
      }
    });

    return cleanup;
  } catch (error) {
    cleanup();
    setStatus(`Unable to initialize Sekai64: ${error.message}`);
    throw error;
  }
}
